import "reflect-metadata";
import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma.service";
import { tokenDigest } from "../src/auth/auth.service";

test("PostgreSQL: survey ownership, question integrity, concurrency and lifecycle", async (t) => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  const prisma = app.get(PrismaService);
  const createdUsers: string[] = [];
  async function account() {
    const token = randomBytes(32).toString("hex");
    const user = await prisma.user.create({
      data: {
        name: "Prueba de encuestas",
        email: `survey-check-${randomBytes(8).toString("hex")}@example.invalid`,
        passwordHash: "not-a-login-fixture",
        sessions: {
          create: {
            tokenHash: tokenDigest(token),
            expiresAt: new Date(Date.now() + 600000),
          },
        },
      },
    });
    createdUsers.push(user.id);
    return { user, token };
  }
  let id = "";
  let version = 1;
  const title = "Encuesta de prueba AYNIK";
  const questions = [
    {
      title: "¿Qué te gustaría mejorar?",
      type: "TEXT",
      required: true,
      options: [],
    },
    {
      title: "¿En qué horario participas?",
      type: "SINGLE_CHOICE",
      required: true,
      options: ["Mañana", "Tarde"],
    },
    {
      title: "¿Qué actividades prefieres?",
      type: "MULTIPLE_CHOICE",
      required: false,
      options: ["Cultura", "Deporte"],
    },
  ];
  try {
    const owner = await account();
    const outsider = await account();
    const server = app.getHttpServer();
    const bearer = `Bearer ${owner.token}`;
    const other = `Bearer ${outsider.token}`;
    await t.test(
      "visitors cannot create surveys or list private drafts",
      async () => {
        await request(server).post("/api/surveys").send({ title }).expect(401);
        await request(server).get("/api/surveys/mine").expect(401);
      },
    );
    await t.test(
      "creation assigns the authenticated owner and keeps drafts private",
      async () => {
        const response = await request(server)
          .post("/api/surveys")
          .set("Authorization", bearer)
          .send({ title })
          .expect(201);
        id = response.body.survey.id;
        version = response.body.survey.version;
        assert.equal(response.body.survey.status, "DRAFT");
        assert.equal(
          (await prisma.survey.findUniqueOrThrow({ where: { id } })).ownerId,
          owner.user.id,
        );
        await request(server).get(`/api/surveys/public/${id}`).expect(404);
      },
    );
    await t.test(
      "publishing an empty draft is rejected; ownership cannot be injected",
      async () => {
        await request(server)
          .post(`/api/surveys/${id}/publish`)
          .set("Authorization", bearer)
          .send({ version })
          .expect(400);
        await request(server)
          .post("/api/surveys")
          .set("Authorization", bearer)
          .send({ title, ownerId: outsider.user.id })
          .expect(400);
        await request(server)
          .post("/api/surveys")
          .set("Authorization", bearer)
          .send({ title, status: "PUBLISHED" })
          .expect(400);
      },
    );
    await t.test(
      "saving questions preserves their order, options and required flag",
      async () => {
        const response = await request(server)
          .put(`/api/surveys/${id}`)
          .set("Authorization", bearer)
          .send({
            title,
            description: "Escuchemos a la comunidad.",
            questions,
            version,
          })
          .expect(200);
        version = response.body.survey.version;
        assert.deepEqual(
          response.body.survey.questions.map((q: { type: string }) => q.type),
          ["TEXT", "SINGLE_CHOICE", "MULTIPLE_CHOICE"],
        );
        assert.equal(response.body.survey.questions[2].required, false);
        assert.deepEqual(response.body.survey.questions[1].options, [
          "Mañana",
          "Tarde",
        ]);
      },
    );
    await t.test(
      "other accounts cannot read, edit, publish or close the survey",
      async () => {
        await request(server)
          .get(`/api/surveys/${id}`)
          .set("Authorization", other)
          .expect(404);
        await request(server)
          .put(`/api/surveys/${id}`)
          .set("Authorization", other)
          .send({ title, questions, version })
          .expect(404);
        for (const action of ["publish", "close"])
          await request(server)
            .post(`/api/surveys/${id}/${action}`)
            .set("Authorization", other)
            .send({ version })
            .expect(404);
        const list = await request(server)
          .get("/api/surveys/mine")
          .set("Authorization", other)
          .expect(200);
        assert.equal(list.body.total, 0);
      },
    );
    await t.test(
      "stale edits fail and roll back without replacing questions",
      async () => {
        const before = await prisma.question.findMany({
          where: { surveyId: id },
          orderBy: { position: "asc" },
        });
        await request(server)
          .put(`/api/surveys/${id}`)
          .set("Authorization", bearer)
          .send({
            title: "Título obsoleto",
            questions: [],
            version: version - 1,
          })
          .expect(409);
        const after = await prisma.question.findMany({
          where: { surveyId: id },
          orderBy: { position: "asc" },
        });
        assert.deepEqual(after, before);
      },
    );
    await t.test(
      "two simultaneous saves cannot silently overwrite each other",
      async () => {
        const responses = await Promise.all(
          ["Primera versión", "Segunda versión"].map((nextTitle) =>
            request(server)
              .put(`/api/surveys/${id}`)
              .set("Authorization", bearer)
              .send({ title: nextTitle, questions, version }),
          ),
        );
        assert.deepEqual(
          responses.map((response) => response.status).sort(),
          [200, 409],
        );
        const winner = responses.find((response) => response.status === 200)!;
        version = winner.body.survey.version;
      },
    );
    await t.test(
      "publishing makes the survey public without exposing account data",
      async () => {
        const response = await request(server)
          .post(`/api/surveys/${id}/publish`)
          .set("Authorization", bearer)
          .send({ version })
          .expect(201);
        version = response.body.survey.version;
        const publicResponse = await request(server)
          .get(`/api/surveys/public/${id}`)
          .expect(200);
        assert.equal(publicResponse.body.survey.status, "PUBLISHED");
        assert.equal(publicResponse.body.survey.ownerId, undefined);
        assert.ok(
          !JSON.stringify(publicResponse.body).includes(owner.user.email),
        );
        const list = await request(server)
          .get("/api/surveys/public")
          .expect(200);
        assert.ok(
          list.body.surveys.some((survey: { id: string }) => survey.id === id),
        );
      },
    );
    await t.test(
      "published content is immutable and cannot be published twice",
      async () => {
        await request(server)
          .put(`/api/surveys/${id}`)
          .set("Authorization", bearer)
          .send({ title, questions: [], version })
          .expect(409);
        await request(server)
          .post(`/api/surveys/${id}/publish`)
          .set("Authorization", bearer)
          .send({ version })
          .expect(409);
      },
    );
    await t.test(
      "closing removes the survey from discovery but retains its shared view",
      async () => {
        const response = await request(server)
          .post(`/api/surveys/${id}/close`)
          .set("Authorization", bearer)
          .send({ version })
          .expect(201);
        version = response.body.survey.version;
        assert.equal(response.body.survey.status, "CLOSED");
        const list = await request(server)
          .get("/api/surveys/public")
          .expect(200);
        assert.ok(
          !list.body.surveys.some((survey: { id: string }) => survey.id === id),
        );
        const detail = await request(server)
          .get(`/api/surveys/public/${id}`)
          .expect(200);
        assert.equal(detail.body.survey.status, "CLOSED");
        await request(server)
          .post(`/api/surveys/${id}/publish`)
          .set("Authorization", bearer)
          .send({ version })
          .expect(409);
      },
    );
    await t.test(
      "pagination bounds results and invalid identifiers/queries are rejected",
      async () => {
        for (let i = 0; i < 13; i++)
          await request(server)
            .post("/api/surveys")
            .set("Authorization", bearer)
            .send({ title: `Borrador temporal ${i}` })
            .expect(201);
        const first = await request(server)
          .get("/api/surveys/mine?page=1")
          .set("Authorization", bearer)
          .expect(200);
        const second = await request(server)
          .get("/api/surveys/mine?page=2")
          .set("Authorization", bearer)
          .expect(200);
        assert.equal(first.body.surveys.length, 12);
        assert.equal(second.body.surveys.length, 2);
        assert.equal(first.body.total, 14);
        const ids = new Set(
          [...first.body.surveys, ...second.body.surveys].map(
            (s: { id: string }) => s.id,
          ),
        );
        assert.equal(ids.size, 14);
        await request(server)
          .get("/api/surveys/not-an-id")
          .set("Authorization", bearer)
          .expect(400);
        await request(server).get("/api/surveys/public?page=-1").expect(400);
      },
    );
  } finally {
    await prisma.survey.deleteMany({
      where: { ownerId: { in: createdUsers } },
    });
    await prisma.user.deleteMany({ where: { id: { in: createdUsers } } });
    await app.close();
  }
});
