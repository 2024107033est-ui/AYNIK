import "dotenv/config";
import { questionTemplates } from "../../web/lib/question-templates";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tokenDigest } from "../src/auth/auth.service";
const WEB = process.env.WEB_TEST_URL ?? "http://localhost:3000";
const db = new PrismaClient();
test("frontend HTTP: answering, duplicate protection and private results", async (t) => {
  const users: string[] = [];
  async function account() {
    const token = randomBytes(32).toString("hex");
    const user = await db.user.create({
      data: {
        name: "Participante temporal",
        email: `response-web-${randomBytes(6).toString("hex")}@example.invalid`,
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
    return { user, cookie: `aynik_session=${token}` };
  }
  const page = (path: string, cookie?: string) =>
    fetch(`${WEB}${path}`, {
      headers: cookie ? { Cookie: cookie } : {},
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
  const send = (id: string, body: object, cookie?: string, origin = WEB) =>
    fetch(`${WEB}/api/surveys/${id}/responses`, {
      method: "POST",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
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
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    assert.equal(ready, true);
    const owner = await account();
    const participant = await account();
    const satisfaction = questionTemplates.find(
      (template) => template.id === "satisfaction",
    )!;
    const survey = await db.survey.create({
      data: {
        ownerId: owner.user.id,
        title: "Ideas para nuestra comunidad",
        status: "PUBLISHED",
        questions: {
          create: [
            {
              title: satisfaction.example,
              type: satisfaction.type,
              position: 2,
              required: true,
              options: satisfaction.options,
            },
            {
              title: "Comparte una idea",
              type: "TEXT",
              position: 0,
              required: true,
            },
            {
              title: "Elige un tema",
              type: "SINGLE_CHOICE",
              position: 1,
              required: true,
              options: ["Cultura", "Deporte"],
            },
          ],
        },
      },
      include: { questions: { orderBy: { position: "asc" } } },
    });
    const body = {
      answers: [
        {
          questionId: survey.questions[2].id,
          choices: [satisfaction.options[4]],
        },
        {
          questionId: survey.questions[0].id,
          text: "Más encuentros culturales",
        },
        { questionId: survey.questions[1].id, choices: ["Cultura"] },
      ],
    };
    await t.test(
      "visitors are invited to sign in and signed-in participants see a form",
      async () => {
        const visitor = await page(`/encuestas/${survey.id}`);
        assert.ok((await visitor.text()).includes("para responder"));
        const form = await page(`/encuestas/${survey.id}`, participant.cookie);
        const formHtml = await form.text();
        assert.ok(formHtml.includes("Enviar mis respuestas"));
        assert.ok(formHtml.includes(satisfaction.options[4]));
        const own = await page(`/encuestas/${survey.id}`, owner.cookie);
        assert.ok((await own.text()).includes("el creador no participa"));
      },
    );
    await t.test(
      "session, origin and required answers are checked before accepting data",
      async () => {
        assert.equal((await send(survey.id, body)).status, 401);
        assert.equal(
          (
            await send(
              survey.id,
              body,
              participant.cookie,
              "https://foreign.example",
            )
          ).status,
          403,
        );
        assert.equal(
          (await send(survey.id, { answers: [] }, participant.cookie)).status,
          400,
        );
        const invalidScale = {
          answers: body.answers.map((answer) =>
            answer.questionId === survey.questions[2].id
              ? { ...answer, choices: satisfaction.options.slice(0, 2) }
              : answer,
          ),
        };
        assert.equal(
          (await send(survey.id, invalidScale, participant.cookie)).status,
          400,
        );
        assert.equal(
          await db.response.count({ where: { surveyId: survey.id } }),
          0,
        );
      },
    );
    await t.test(
      "accepted answers show confirmation on reload and cannot be sent twice",
      async () => {
        assert.equal(
          (await send(survey.id, body, participant.cookie)).status,
          201,
        );
        assert.equal(
          (await send(survey.id, body, participant.cookie)).status,
          409,
        );
        const confirmed = await page(
          `/encuestas/${survey.id}`,
          participant.cookie,
        );
        assert.ok(
          (await confirmed.text()).includes("Gracias por compartir tu voz"),
        );
      },
    );
    await t.test(
      "results render counts and texts only for the owner",
      async () => {
        const route = `/panel/encuestas/${survey.id}/resultados`;
        assert.equal((await page(route)).status, 307);
        assert.equal((await page(route, participant.cookie)).status, 404);
        const response = await page(route, owner.cookie);
        assert.equal(response.status, 200);
        const html = await response.text();
        assert.ok(html.includes("Más encuentros culturales"));
        assert.ok(html.includes("100%"));
        assert.ok(html.includes(satisfaction.options[4]));
        const exported = await page(
          `/api/surveys/${survey.id}/export`,
          owner.cookie,
        );
        assert.equal(exported.status, 200);
        assert.ok((await exported.text()).includes(satisfaction.options[4]));
        assert.ok(!html.includes(participant.user.email));
        assert.ok(!html.includes(participant.user.id));
      },
    );
    await t.test(
      "closing removes the form and refuses subsequent submissions",
      async () => {
        await db.survey.update({
          where: { id: survey.id },
          data: { status: "CLOSED", version: { increment: 1 } },
        });
        const closed = await page(
          `/encuestas/${survey.id}`,
          participant.cookie,
        );
        const html = await closed.text();
        assert.ok(html.includes("Esta encuesta está cerrada"));
        assert.ok(!html.includes("Enviar mis respuestas"));
        assert.equal(
          (await send(survey.id, body, participant.cookie)).status,
          409,
        );
      },
    );
  } finally {
    await db.survey.deleteMany({ where: { ownerId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await db.$disconnect();
  }
});
