import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tokenDigest } from "../src/auth/auth.service";
const WEB = process.env.WEB_TEST_URL ?? "http://localhost:3000";
test("web proxy: guest cookies, cross-origin rejection, repeat submissions and binary exports", async () => {
  const db = new PrismaClient();
  const token = randomBytes(32).toString("hex");
  const owner = await db.user.create({
    data: {
      name: "Pruebas de web pública",
      email: `web-public-${token.slice(0, 12)}@example.invalid`,
      passwordHash: "not-a-login-fixture",
      sessions: {
        create: {
          tokenHash: tokenDigest(token),
          expiresAt: new Date(Date.now() + 600000),
        },
      },
    },
  });
  try {
    const survey = await db.survey.create({
      data: {
        ownerId: owner.id,
        title: "Prueba de participación pública",
        status: "PUBLISHED",
        participationMode: "PUBLIC",
        questions: {
          create: {
            title: "¿Cómo fue la experiencia?",
            type: "RATING",
            options: ["1", "2", "3", "4", "5"],
            position: 0,
          },
        },
      },
      include: { questions: true },
    });
    const url = `${WEB}/api/surveys/${survey.id}/responses`;
    const submit = (cookie = "", origin = WEB) =>
      fetch(url, {
        method: "POST",
        headers: {
          Origin: origin,
          "Content-Type": "application/json",
          Cookie: cookie,
        },
        body: JSON.stringify({
          answers: [{ questionId: survey.questions[0].id, choices: ["5"] }],
        }),
      });
    const foreign = await submit("", "https://foreign.invalid");
    assert.equal(foreign.status, 403);
    assert.equal(foreign.headers.get("set-cookie"), null);
    const publicPage = await fetch(`${WEB}/encuestas/${survey.id}`);
    assert.ok((await publicPage.text()).includes("Enviar mis respuestas"));
    const first = await submit();
    assert.equal(first.status, 201);
    const setCookie = first.headers.get("set-cookie")!;
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=lax/i);
    const cookie = setCookie.split(";")[0];
    assert.equal((await submit(cookie)).status, 409);
    assert.equal(
      await db.response.count({ where: { surveyId: survey.id } }),
      1,
    );
    for (const format of ["csv", "xlsx", "pdf"]) {
      const path = `${WEB}/api/surveys/${survey.id}/export?format=${format}`;
      assert.equal((await fetch(path)).status, 401);
      const file = await fetch(path, {
        headers: { Cookie: `aynik_session=${token}` },
      });
      assert.equal(file.status, 200);
      assert.match(
        file.headers.get("content-disposition")!,
        new RegExp(`\\.${format}`),
      );
      assert.ok((await file.arrayBuffer()).byteLength > 50);
    }
    const results = await fetch(
      `${WEB}/panel/encuestas/${survey.id}/resultados`,
      { headers: { Cookie: `aynik_session=${token}` } },
    );
    const html = await results.text();
    assert.ok(html.includes("Promedio"));
    assert.ok(html.includes("Descargar Excel"));
    assert.ok(html.includes("Descargar informe PDF"));
  } finally {
    await db.survey.deleteMany({ where: { ownerId: owner.id } });
    await db.user.delete({ where: { id: owner.id } });
    await db.$disconnect();
  }
});
