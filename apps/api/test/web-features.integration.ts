import "reflect-metadata";
import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Test } from "@nestjs/testing";
import request from "supertest";
import ExcelJS from "exceljs";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma.service";
import { tokenDigest } from "../src/auth/auth.service";

test("web expansion: public participation, typed answers, immutable results, limits and exports", async (t) => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  const db = app.get(PrismaService);
  const server = app.getHttpServer();
  const token = randomBytes(32).toString("hex");
  const owner = await db.user.create({
    data: {
      name: "Pruebas nuevas",
      email: `features-${token.slice(0, 12)}@example.invalid`,
      passwordHash: "not-a-login-fixture",
      sessions: {
        create: {
          tokenHash: tokenDigest(token),
          expiresAt: new Date(Date.now() + 600000),
        },
      },
    },
  });
  const bearer = `Bearer ${token}`;
  const definitions = [
    { title: "Texto breve", type: "SHORT_TEXT" },
    { title: "Cantidad decimal", type: "NUMBER" },
    { title: "Fecha válida", type: "DATE" },
    {
      title: "Valoración estrellas",
      type: "RATING",
      options: ["1", "2", "3", "4", "5"],
    },
    {
      title: "Recomendación",
      type: "NPS",
      options: Array.from({ length: 11 }, (_, i) => String(i)),
    },
    {
      title: "Satisfacción",
      type: "SATISFACTION",
      options: ["1", "2", "3", "4", "5"],
    },
    {
      title: "Selección limitada",
      type: "MULTIPLE_CHOICE",
      options: ["Uno", "Dos", "Tres"],
      minSelections: 2,
      maxSelections: 2,
    },
  ];
  const create = async (extra: object = {}) =>
    (
      await request(server)
        .post("/api/surveys")
        .set("Authorization", bearer)
        .send({
          title: "Encuesta de prueba avanzada",
          participationMode: "PUBLIC",
          questions: definitions,
          ...extra,
        })
        .expect(201)
    ).body.survey;
  const publish = async (s: { id: string; version: number }) =>
    (
      await request(server)
        .post(`/api/surveys/${s.id}/publish`)
        .set("Authorization", bearer)
        .send({ version: s.version })
        .expect(201)
    ).body.survey;
  const payload = (s: { questions: Array<{ id: string }> }) => ({
    answers: s.questions.map((q, i) => ({
      questionId: q.id,
      ...(i < 3
        ? { text: ["Una idea", "12.5", "2026-10-17"][i] }
        : { choices: i === 6 ? ["Uno", "Dos"] : [i === 4 ? "10" : "5"] }),
    })),
  });
  const guest = (
    id: string,
    body: object,
    visitor = randomBytes(32).toString("hex"),
  ) =>
    request(server)
      .post(`/api/surveys/public/${id}/responses`)
      .set("x-guest-token", visitor)
      .send(body);
  try {
    let study = await publish(await create());
    await t.test(
      "published survey without responses can be edited, stale version cannot",
      async () => {
        const r = await request(server)
          .put(`/api/surveys/${study.id}`)
          .set("Authorization", bearer)
          .send({
            title: study.title,
            participationMode: "PUBLIC",
            questions: definitions,
            version: study.version,
          })
          .expect(200);
        await request(server)
          .put(`/api/surveys/${study.id}`)
          .set("Authorization", bearer)
          .send({
            title: study.title,
            questions: definitions,
            version: study.version,
          })
          .expect(409);
        study = r.body.survey;
      },
    );
    await t.test(
      "invalid short text, number, date, scale and selection limits are rejected atomically",
      async () => {
        for (const [index, value] of [
          [0, "x".repeat(301)],
          [1, "Infinity"],
          [2, "2026-02-30"],
        ] as const) {
          const body = payload(study);
          body.answers[index].text = value;
          await guest(study.id, body).expect(400);
        }
        for (const [index, values] of [
          [3, ["6"]],
          [4, ["11"]],
          [6, ["Uno"]],
          [6, ["Uno", "Dos", "Tres"]],
        ] as const) {
          const body = payload(study);
          body.answers[index].choices = [...values];
          await guest(study.id, body).expect(400);
        }
        assert.equal(
          await db.response.count({ where: { surveyId: study.id } }),
          0,
        );
      },
    );
    await t.test(
      "anonymous retries are deduplicated and answers lock editing",
      async () => {
        const visitor = randomBytes(32).toString("hex");
        const pair = await Promise.all([
          guest(study.id, payload(study), visitor),
          guest(study.id, payload(study), visitor),
        ]);
        assert.deepEqual(pair.map((r) => r.status).sort(), [201, 409]);
        await request(server)
          .put(`/api/surveys/${study.id}`)
          .set("Authorization", bearer)
          .send({
            title: study.title,
            questions: definitions,
            version: study.version,
          })
          .expect(409);
        const saved = await db.response.findFirstOrThrow({
          where: { surveyId: study.id },
        });
        assert.equal(saved.respondentId, null);
        assert.notEqual(saved.guestHash, visitor);
      },
    );
    await t.test(
      "private aggregates calculate averages/NPS and all exports enforce access",
      async () => {
        const result = await request(server)
          .get(`/api/surveys/${study.id}/results`)
          .set("Authorization", bearer)
          .expect(200);
        assert.equal(result.body.questions[3].average, 5);
        assert.equal(result.body.questions[4].nps, 100);
        assert.ok(!JSON.stringify(result.body).includes("guestHash"));
        for (const format of ["csv", "xlsx", "pdf"]) {
          await request(server)
            .get(`/api/surveys/${study.id}/results.${format}`)
            .expect(401);
          const file = await request(server)
            .get(`/api/surveys/${study.id}/results.${format}`)
            .set("Authorization", bearer)
            .buffer(true)
            .parse((res, cb) => {
              const chunks: Buffer[] = [];
              res.on("data", (c) => chunks.push(Buffer.from(c)));
              res.on("end", () => cb(null, Buffer.concat(chunks)));
            })
            .expect(200);
          assert.ok(file.body.length > 100);
          if (format === "pdf")
            assert.equal(file.body.subarray(0, 5).toString(), "%PDF-");
          if (format === "xlsx") {
            const book = new ExcelJS.Workbook();
            await book.xlsx.load(file.body);
            assert.equal(book.worksheets.length, 3);
            assert.ok(book.getWorksheet("Estadística descriptiva"));
            assert.equal(book.getWorksheet("Resumen")!.getCell("B2").value, 1);
          }
        }
      },
    );
    await t.test(
      "one remaining place cannot be exceeded by concurrent visitors",
      async () => {
        const limited = await publish(await create({ maxResponses: 1 }));
        const pair = await Promise.all([
          guest(limited.id, payload(limited)),
          guest(limited.id, payload(limited)),
        ]);
        assert.deepEqual(pair.map((r) => r.status).sort(), [201, 409]);
        assert.equal(
          (await db.survey.findUniqueOrThrow({ where: { id: limited.id } }))
            .status,
          "CLOSED",
        );
      },
    );
    await t.test(
      "deadline and account-only access are enforced on API",
      async () => {
        const restricted = await publish(
          await create({ participationMode: "ACCOUNT" }),
        );
        await guest(restricted.id, payload(restricted)).expect(401);
        const expired = await publish(await create());
        await db.survey.update({
          where: { id: expired.id },
          data: { closesAt: new Date(Date.now() - 1000) },
        });
        await guest(expired.id, payload(expired)).expect(409);
        const page = await request(server)
          .get(`/api/surveys/public/${expired.id}`)
          .expect(200);
        assert.equal(page.body.survey.acceptingResponses, false);
        assert.equal(page.body.survey.status, "CLOSED");
      },
    );
  } finally {
    await db.survey.deleteMany({ where: { ownerId: owner.id } });
    await db.user.delete({ where: { id: owner.id } });
    await app.close();
  }
});
