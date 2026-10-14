import "reflect-metadata";
import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma.service";
import { tokenDigest } from "../src/auth/auth.service";

test("PostgreSQL: response validation, uniqueness, private results and close race", async (t) => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  const db = app.get(PrismaService);
  const server = app.getHttpServer();
  const users: string[] = [];
  let surveyId = "";
  async function account() {
    const token = randomBytes(32).toString("hex");
    const user = await db.user.create({
      data: {
        name: "Prueba de respuestas",
        email: `response-${randomBytes(6).toString("hex")}@example.invalid`,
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
    return { user, bearer: `Bearer ${token}` };
  }
  async function survey(
    ownerId: string,
    status: "DRAFT" | "PUBLISHED" = "PUBLISHED",
  ) {
    return db.survey.create({
      data: {
        ownerId,
        title: "Escuchemos a la comunidad",
        status,
        questions: {
          create: [
            {
              title: "Comparte una idea",
              type: "TEXT",
              required: true,
              position: 0,
            },
            {
              title: "Elige un horario",
              type: "SINGLE_CHOICE",
              required: true,
              position: 1,
              options: ["Mañana", "Tarde"],
            },
            {
              title: "Temas de interés",
              type: "MULTIPLE_CHOICE",
              required: false,
              position: 2,
              options: ["Cultura", "Deporte"],
            },
          ],
        },
      },
      include: { questions: { orderBy: { position: "asc" } } },
    });
  }
  try {
    const owner = await account();
    const first = await account();
    const second = await account();
    const study = await survey(owner.user.id);
    surveyId = study.id;
    const [text, single, multi] = study.questions;
    const answers = [
      { questionId: text.id, text: "Más espacios culturales" },
      { questionId: single.id, choices: ["Mañana"] },
      { questionId: multi.id, choices: ["Cultura", "Deporte"] },
    ];
    const send = (body: object, bearer = first.bearer, id = surveyId) =>
      request(server)
        .post(`/api/surveys/${id}/responses`)
        .set("Authorization", bearer)
        .send(body);
    await t.test(
      "visitors, draft submissions and owner self-participation are rejected",
      async () => {
        await request(server)
          .post(`/api/surveys/${surveyId}/responses`)
          .send({ answers })
          .expect(401);
        await send({ answers }, owner.bearer).expect(403);
        const draft = await survey(owner.user.id, "DRAFT");
        await send({ answers }, first.bearer, draft.id).expect(404);
      },
    );
    await t.test(
      "invalid question IDs, required fields and choices cannot create partial records",
      async () => {
        const bad = [
          { answers: [] },
          { answers: [{ questionId: randomUUID(), text: "Una idea" }] },
          { answers: [answers[0], answers[0], answers[1]] },
          {
            answers: [
              answers[0],
              { questionId: single.id, choices: ["Inventada"] },
            ],
          },
          {
            answers: [
              answers[0],
              { questionId: single.id, choices: ["Mañana", "Tarde"] },
            ],
          },
          {
            answers: [
              answers[0],
              answers[1],
              { questionId: multi.id, choices: ["Cultura", "Cultura"] },
            ],
          },
          {
            answers: [
              { questionId: text.id, choices: ["Cultura"] },
              answers[1],
            ],
          },
          { answers, respondentId: second.user.id },
        ];
        for (const body of bad) await send(body).expect(400);
        assert.equal(await db.response.count({ where: { surveyId } }), 0);
        assert.equal(
          await db.answer.count({ where: { response: { surveyId } } }),
          0,
        );
      },
    );
    await t.test(
      "two concurrent submissions produce exactly one stored response",
      async () => {
        const pair = await Promise.all([send({ answers }), send({ answers })]);
        assert.deepEqual(pair.map((r) => r.status).sort(), [201, 409]);
        assert.equal(
          await db.response.count({
            where: { surveyId, respondentId: first.user.id },
          }),
          1,
        );
        const participation = await request(server)
          .get(`/api/surveys/${surveyId}/participation`)
          .set("Authorization", first.bearer)
          .expect(200);
        assert.equal(participation.body.submitted, true);
      },
    );
    await t.test(
      "optional omissions are accepted and only the owner can read aggregates",
      async () => {
        await send(
          {
            answers: [
              { questionId: text.id, text: "Actividades deportivas" },
              { questionId: single.id, choices: ["Tarde"] },
            ],
          },
          second.bearer,
        ).expect(201);
        await request(server)
          .get(`/api/surveys/${surveyId}/results`)
          .expect(401);
        await request(server)
          .get(`/api/surveys/${surveyId}/results`)
          .set("Authorization", first.bearer)
          .expect(404);
        const r = await request(server)
          .get(`/api/surveys/${surveyId}/results`)
          .set("Authorization", owner.bearer)
          .expect(200);
        assert.equal(r.body.total, 2);
        assert.equal(r.body.questions[1].options[0].percentage, 50);
        assert.equal(r.body.questions[2].skipped, 1);
        assert.equal(r.body.questions[2].options[0].percentage, 100);
        const json = JSON.stringify(r.body);
        assert.ok(!json.includes(first.user.email));
        assert.ok(!json.includes(first.user.id));
        assert.ok(!json.includes("respondentId"));
      },
    );
    await t.test(
      "text pagination is bounded and does not change overall totals",
      async () => {
        for (let i = 0; i < 11; i++) {
          const participant = await account();
          await send(
            {
              answers: [
                { questionId: text.id, text: `Aporte temporal ${i}` },
                { questionId: single.id, choices: ["Mañana"] },
              ],
            },
            participant.bearer,
          ).expect(201);
        }
        const one = await request(server)
          .get(`/api/surveys/${surveyId}/results?page=1`)
          .set("Authorization", owner.bearer)
          .expect(200);
        const two = await request(server)
          .get(`/api/surveys/${surveyId}/results?page=2`)
          .set("Authorization", owner.bearer)
          .expect(200);
        assert.equal(one.body.total, 13);
        assert.equal(two.body.total, 13);
        assert.equal(one.body.questions[0].texts.length, 10);
        assert.equal(two.body.questions[0].texts.length, 3);
        assert.equal(one.body.pages, 2);
      },
    );
    await t.test(
      "closing and submitting are serialized; closed surveys refuse all later submissions",
      async () => {
        const race = await survey(owner.user.id);
        const participant = await account();
        const payload = {
          answers: [
            { questionId: race.questions[0].id, text: "Una idea" },
            { questionId: race.questions[1].id, choices: ["Mañana"] },
          ],
        };
        const [response, closed] = await Promise.all([
          send(payload, participant.bearer, race.id),
          request(server)
            .post(`/api/surveys/${race.id}/close`)
            .set("Authorization", owner.bearer)
            .send({ version: race.version }),
        ]);
        assert.equal(closed.status, 201);
        assert.ok([201, 409].includes(response.status));
        assert.equal(
          await db.response.count({ where: { surveyId: race.id } }),
          response.status === 201 ? 1 : 0,
        );
        await send(payload, second.bearer, race.id).expect(409);
      },
    );
  } finally {
    await db.survey.deleteMany({ where: { ownerId: { in: users } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await app.close();
  }
});
