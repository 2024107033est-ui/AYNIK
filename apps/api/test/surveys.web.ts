import "dotenv/config";
import { questionTemplates } from "../../web/lib/question-templates";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tokenDigest } from "../src/auth/auth.service";

const WEB = process.env.WEB_TEST_URL ?? "http://localhost:3000";
const prisma = new PrismaClient();
test("frontend HTTP: private draft, editor, publication and closed shared page", async (t) => {
  const userIds: string[] = [];
  let id = "";
  let version = 1;
  const title = `Preguntas de comunidad ${randomBytes(4).toString("hex")}`;
  async function account() {
    const token = randomBytes(32).toString("hex");
    const user = await prisma.user.create({
      data: {
        name: "Prueba de editor",
        email: `survey-web-${randomBytes(8).toString("hex")}@example.invalid`,
        passwordHash: "not-a-login-fixture",
        sessions: {
          create: {
            tokenHash: tokenDigest(token),
            expiresAt: new Date(Date.now() + 600000),
          },
        },
      },
    });
    userIds.push(user.id);
    return { cookie: `aynik_session=${token}`, user };
  }
  async function page(path: string, cookie?: string) {
    return fetch(`${WEB}${path}`, {
      headers: cookie ? { Cookie: cookie } : {},
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
  }
  async function change(
    path: string,
    method: string,
    body: object,
    cookie?: string,
    origin = WEB,
  ) {
    return fetch(`${WEB}/api/surveys${path}`, {
      method,
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  }
  try {
    let ready = false;
    for (let i = 0; i < 30; i++) {
      try {
        if ((await page("/ingresar")).ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    assert.equal(ready, true, "Frontend did not become ready");
    const owner = await account();
    const outsider = await account();
    await t.test(
      "new survey route requires a session and mutations reject foreign origins",
      async () => {
        assert.equal((await page("/panel/encuestas/nueva")).status, 307);
        assert.equal(
          (await change("", "POST", { title }, undefined)).status,
          401,
        );
        assert.equal(
          (
            await change(
              "",
              "POST",
              { title },
              owner.cookie,
              "https://foreign.example",
            )
          ).status,
          403,
        );
        const editor = await page("/panel/encuestas/nueva", owner.cookie);
        assert.equal(editor.status, 200);
        const editorHtml = await editor.text();
        assert.ok(editorHtml.includes("Guardar borrador"));
        for (const template of questionTemplates)
          assert.ok(editorHtml.includes(template.label));
      },
    );
    await t.test(
      "draft creation and saved questions render in the owner space",
      async () => {
        const created = await change("", "POST", { title }, owner.cookie);
        assert.equal(created.status, 201);
        const draft = (await created.json()).survey;
        id = draft.id;
        version = draft.version;
        const edit = await page(`/panel/encuestas/${id}/editar`, owner.cookie);
        assert.equal(edit.status, 200);
        assert.ok((await edit.text()).includes(title));
        const saved = await change(
          `/${id}`,
          "PUT",
          {
            title,
            description: "Una conversación para nuestra comunidad.",
            version,
            questions: [
              ...questionTemplates.map((template) => ({
                title: template.example,
                type: template.type,
                required: true,
                options: template.options,
              })),
              {
                title: "¿Cómo podemos mejorar?",
                type: "TEXT",
                required: true,
                options: [],
              },
              {
                title: "¿Qué prefieres?",
                type: "SINGLE_CHOICE",
                required: true,
                options: ["Escuchar", "Compartir"],
              },
            ],
          },
          owner.cookie,
        );
        assert.equal(saved.status, 200);
        version = (await saved.json()).survey.version;
        const panel = await page("/panel", owner.cookie);
        assert.ok((await panel.text()).includes(title));
        const detail = await page(`/panel/encuestas/${id}`, owner.cookie);
        const detailHtml = await detail.text();
        assert.ok(detailHtml.includes("Escuchar"));
        assert.ok(detailHtml.includes("Escala de satisfacción"));
        assert.ok(detailHtml.includes("5 · Muy satisfecho/a"));
      },
    );
    await t.test(
      "drafts and owner routes remain hidden from visitors and other accounts",
      async () => {
        assert.equal((await page(`/encuestas/${id}`)).status, 404);
        assert.equal(
          (await page(`/panel/encuestas/${id}`, outsider.cookie)).status,
          404,
        );
        assert.equal(
          (
            await change(
              `/${id}`,
              "PUT",
              { title, version, questions: [] },
              outsider.cookie,
            )
          ).status,
          404,
        );
      },
    );
    await t.test(
      "publishing exposes the shared view and permits edits before responses",
      async () => {
        const response = await change(
          `/${id}/publish`,
          "POST",
          { version },
          owner.cookie,
        );
        assert.equal(response.status, 201);
        version = (await response.json()).survey.version;
        const shared = await page(`/encuestas/${id}`);
        assert.equal(shared.status, 200);
        const html = await shared.text();
        assert.ok(html.includes(title));
        assert.ok(html.includes("Escuchar"));
        assert.ok(!html.includes(owner.user.email));
        const catalog = await page("/encuestas");
        assert.ok((await catalog.text()).includes(title));
        assert.equal(
          (await page(`/panel/encuestas/${id}/editar`, owner.cookie)).status,
          200,
        );
        assert.equal(
          (
            await change(
              `/${id}`,
              "PUT",
              { title, version, questions: [] },
              owner.cookie,
            )
          ).status,
          400,
        );
      },
    );
    await t.test(
      "closing removes discovery while clearly labelling the shared page",
      async () => {
        const response = await change(
          `/${id}/close`,
          "POST",
          { version },
          owner.cookie,
        );
        assert.equal(response.status, 201);
        const catalog = await page("/encuestas");
        assert.ok(!(await catalog.text()).includes(title));
        const shared = await page(`/encuestas/${id}`);
        assert.equal(shared.status, 200);
        assert.ok((await shared.text()).includes("Esta encuesta está cerrada"));
      },
    );
  } finally {
    await prisma.survey.deleteMany({ where: { ownerId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  }
});
