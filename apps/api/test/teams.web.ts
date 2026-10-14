import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tokenDigest } from "../src/auth/auth.service";
const WEB = process.env.WEB_TEST_URL ?? "http://localhost:3000";
const db = new PrismaClient();
test("frontend HTTP: team creation, invitation, sharing and role-aware pages", async (t) => {
  const users: string[] = [];
  let teamId = "";
  let surveyId = "";
  async function account() {
    const token = randomBytes(32).toString("hex");
    const user = await db.user.create({
      data: {
        name: "Equipo temporal",
        email: `team-web-${randomBytes(8).toString("hex")}@example.invalid`,
        passwordHash: "not-a-login-fixture",
        sessions: {
          create: {
            tokenHash: tokenDigest(token),
            expiresAt: new Date(Date.now() + 600000),
          },
        },
      },
    });
    users.push(user.id);
    return { id: user.id, cookie: `aynik_session=${token}` };
  }
  const page = (path: string, cookie = "") =>
    fetch(WEB + path, {
      headers: { Cookie: cookie },
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
  const send = (
    path: string,
    cookie: string,
    body: object = {},
    method = "POST",
    origin = WEB,
  ) =>
    fetch(WEB + path, {
      method,
      headers: {
        Cookie: cookie,
        Origin: origin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  try {
    let ready = false;
    for (let i = 0; i < 30; i++) {
      try {
        if ((await page("/ingresar")).ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 1000));
    }
    assert.ok(ready);
    const owner = await account(),
      member = await account(),
      outside = await account();
    let code = "";
    await t.test(
      "private teams page and mutation origin/session checks",
      async () => {
        assert.equal((await page("/panel/equipos")).status, 307);
        const html = await (await page("/panel/equipos", owner.cookie)).text();
        assert.match(html, /Crear un equipo/);
        assert.match(html, /Aceptar y unirme/);
        assert.equal(
          (await send("/api/teams", "", { name: "Equipo web" })).status,
          401,
        );
        assert.equal(
          (
            await send(
              "/api/teams",
              owner.cookie,
              { name: "Equipo web" },
              "POST",
              "https://foreign.invalid",
            )
          ).status,
          403,
        );
        const response = await send("/api/teams", owner.cookie, {
          name: "Equipo web",
        });
        assert.equal(response.status, 201);
        teamId = (await response.json()).team.id;
        const invitation = await send(
          `/api/teams/${teamId}/invite`,
          owner.cookie,
          { role: "VIEWER" },
        );
        assert.equal(invitation.status, 201);
        code = (await invitation.json()).code;
        assert.equal(
          (await send("/api/teams/join", member.cookie, { code })).status,
          201,
        );
      },
    );
    await t.test(
      "members see team pages without invite administration or private credentials",
      async () => {
        const html = await (
          await page(`/panel/equipos/${teamId}`, member.cookie)
        ).text();
        assert.match(html, /Equipo web/);
        assert.match(html, /Salir del equipo/);
        assert.ok(!html.includes("Generar nuevo código"));
        assert.ok(!html.includes(code));
        assert.ok(!html.includes("example.invalid"));
        assert.equal(
          (await page(`/panel/equipos/${teamId}`, outside.cookie)).status,
          404,
        );
        assert.equal(
          (
            await send(`/api/teams/${teamId}/invite`, member.cookie, {
              role: "EDITOR",
            })
          ).status,
          404,
        );
      },
    );
    await t.test(
      "readers can see shared results but only editors see the draft editor",
      async () => {
        const created = await send("/api/surveys", owner.cookie, {
          title: "Encuesta compartida web",
          questions: [
            {
              title: "Comparte una idea",
              type: "TEXT",
              required: true,
              options: [],
            },
          ],
        });
        assert.equal(created.status, 201);
        const survey = (await created.json()).survey;
        surveyId = survey.id;
        assert.equal(
          (
            await send(`/api/surveys/${surveyId}/team`, owner.cookie, {
              teamId,
              version: survey.version,
            })
          ).status,
          201,
        );
        const html = await (
          await page(`/panel/encuestas/${surveyId}`, member.cookie)
        ).text();
        assert.match(html, /Ver resultados/);
        assert.ok(!html.includes("Editar borrador"));
        assert.ok(!html.includes("Publicar encuesta"));
        assert.ok(!html.includes("Guardar acceso"));
        assert.equal(
          (await page(`/panel/encuestas/${surveyId}/editar`, member.cookie))
            .status,
          307,
        );
        assert.equal(
          (await page(`/panel/encuestas/${surveyId}/resultados`, member.cookie))
            .status,
          200,
        );
        assert.equal(
          (
            await send(
              `/api/teams/${teamId}/members/${member.id}`,
              owner.cookie,
              { role: "EDITOR" },
              "PUT",
            )
          ).status,
          200,
        );
        assert.match(
          await (
            await page(`/panel/encuestas/${surveyId}`, member.cookie)
          ).text(),
          /Editar borrador/,
        );
        assert.equal(
          (await page(`/panel/encuestas/${surveyId}/editar`, member.cookie))
            .status,
          200,
        );
      },
    );
    await t.test(
      "search UI and CSV download preserve authorized data and UTF-8",
      async () => {
        const listing = await (
          await page("/panel?q=compartida&status=DRAFT", member.cookie)
        ).text();
        assert.match(listing, /Encuesta compartida web/);
        assert.match(listing, /Limpiar filtros/);
        assert.equal(
          (await page(`/api/surveys/${surveyId}/export`)).status,
          401,
        );
        assert.equal(
          (await page(`/api/surveys/${surveyId}/export`, outside.cookie))
            .status,
          404,
        );
        const response = await page(
          `/api/surveys/${surveyId}/export`,
          member.cookie,
        );
        assert.equal(response.status, 200);
        assert.match(
          response.headers.get("content-disposition") ?? "",
          /attachment/,
        );
        const bytes = new Uint8Array(await response.arrayBuffer());
        assert.deepEqual(Array.from(bytes.slice(0, 3)), [239, 187, 191]);
        assert.match(new TextDecoder().decode(bytes), /Resumen sin textos/);
      },
    );
    await t.test(
      "duplicate route protects origin and role; owner gets an editable private copy",
      async () => {
        const route = `/api/surveys/${surveyId}/duplicate`;
        const source = await db.survey.findUniqueOrThrow({
          where: { id: surveyId },
        });
        const body = { version: source.version };
        assert.equal((await send(route, "", body)).status, 401);
        assert.equal(
          (
            await send(
              route,
              owner.cookie,
              body,
              "POST",
              "https://foreign.invalid",
            )
          ).status,
          403,
        );
        assert.equal((await send(route, member.cookie, body)).status, 403);
        assert.ok(
          !(
            await (
              await page(`/panel/encuestas/${surveyId}`, member.cookie)
            ).text()
          ).includes("Duplicar como borrador"),
        );
        assert.match(
          await (
            await page(`/panel/encuestas/${surveyId}`, owner.cookie)
          ).text(),
          /Duplicar como borrador/,
        );
        const response = await send(route, owner.cookie, body);
        assert.equal(response.status, 201);
        const copy = (await response.json()).survey;
        try {
          assert.equal(copy.status, "DRAFT");
          assert.equal(
            (await page(`/panel/encuestas/${copy.id}/editar`, owner.cookie))
              .status,
            200,
          );
          assert.equal(
            (await page(`/panel/encuestas/${copy.id}`, member.cookie)).status,
            404,
          );
        } finally {
          await db.survey.delete({ where: { id: copy.id } });
        }
        const empty = await (
          await page("/panel?q=nonexistent-fixture-xyz", owner.cookie)
        ).text();
        assert.match(empty, /Ver todas mis encuestas/);
        assert.ok(!empty.includes("Crear mi primera encuesta"));
      },
    );
    await t.test(
      "leaving removes all shared private access and invalidates the old invitation",
      async () => {
        assert.equal(
          (
            await send(
              `/api/teams/${teamId}/members/${member.id}`,
              member.cookie,
              {},
              "DELETE",
            )
          ).status,
          200,
        );
        assert.equal(
          (await page(`/panel/equipos/${teamId}`, member.cookie)).status,
          404,
        );
        assert.equal(
          (await page(`/panel/encuestas/${surveyId}/resultados`, member.cookie))
            .status,
          404,
        );
        assert.equal(
          (await send("/api/teams/join", member.cookie, { code })).status,
          404,
        );
        assert.equal(
          (await page(`/panel/encuestas/${surveyId}`, owner.cookie)).status,
          200,
        );
      },
    );
  } finally {
    if (surveyId) await db.survey.deleteMany({ where: { id: surveyId } });
    if (teamId) await db.team.deleteMany({ where: { id: teamId } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  }
});
