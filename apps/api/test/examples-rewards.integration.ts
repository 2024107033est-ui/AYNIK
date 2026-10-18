import "reflect-metadata";
import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma.service";
import { SurveyService } from "../src/surveys/survey.service";
import { ResponseService } from "../src/responses/response.service";
import { RewardService } from "../src/rewards/reward.service";
import { rewardSchema } from "../src/rewards/reward.schema";
import { summaryCsv } from "../src/responses/results-csv";
import { summaryExcel, summaryPdf } from "../src/responses/results-export";
import { examples, exampleInput, exampleAnswers } from "./fixtures/examples";
import { tokenDigest } from "../src/auth/auth.service";

test("five complete examples and mediated rewards", async (t) => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  const db = app.get(PrismaService),
    surveys = app.get(SurveyService),
    responses = app.get(ResponseService),
    rewards = app.get(RewardService);
  const prefix = `reward-qa-${randomBytes(8).toString("hex")}`;
  const users = [];
  for (let i = 0; i < 7; i++)
    users.push(
      await db.user.create({
        data: {
          name: `Persona simulada ${i}`,
          email: `${prefix}-${i}@example.invalid`,
          passwordHash: "not-login",
          emailVerifiedAt: i === 6 ? null : new Date(),
        },
      }),
    );
  const owner = users[0],
    now = Date.now(),
    close = new Date(now + 3600000).toISOString();
  const token = randomBytes(32).toString("hex");
  await db.session.create({
    data: {
      userId: owner.id,
      tokenHash: tokenDigest(token),
      expiresAt: new Date(now + 600000),
    },
  });
  try {
    for (const example of examples)
      await t.test(example.title, async () => {
        let survey = (
          await surveys.create(owner.id, exampleInput(example, close))
        ).survey;
        if (example.incentive) {
          await rewards.configure(
            survey.id,
            owner.id,
            rewardSchema.parse({
              version: survey.version,
              kind: example.incentive,
              title: "Incentivo simulado",
              terms:
                "Entrega ficticia para pruebas, sin dinero ni premios reales.",
              slots: example.incentive === "FIXED" ? 5 : 2,
              amountMinor: example.incentive === "FIXED" ? 200 : null,
              drawAt:
                example.incentive === "DRAW"
                  ? new Date(now + 7200000).toISOString()
                  : null,
              deliveryAt: new Date(now + 86400000).toISOString(),
            }),
          );
          survey = await surveys.owned(survey.id, owner.id);
        }
        survey = (
          await surveys.transition(
            survey.id,
            owner.id,
            survey.version,
            "PUBLISHED",
          )
        ).survey;
        if (example.incentive) {
          await assert.rejects(() =>
            rewards.remove(survey.id, owner.id, survey.version),
          );
          await assert.rejects(() =>
            responses.submit(survey.id, users[6].id, {
              ...exampleAnswers(survey.questions, example.rows[0]),
              rewardConsent: true,
            }),
          );
          assert.equal(
            await db.response.count({ where: { surveyId: survey.id } }),
            0,
          );
        }
        for (let i = 0; i < 5; i++)
          await responses.submit(survey.id, users[i + 1].id, {
            ...exampleAnswers(survey.questions, example.rows[i]),
            rewardConsent: !!example.incentive,
          });
        await assert.rejects(() =>
          responses.submit(
            survey.id,
            users[1].id,
            exampleAnswers(survey.questions, example.rows[0]),
          ),
        );
        const result = await responses.results(survey.id, owner.id, 1);
        assert.equal(result.total, 5);
        assert.equal(result.survey.status, "CLOSED");
        assert.equal(
          result.questions[example.scaleIndex].average,
          example.average,
        );
        if (example.key === "restaurante")
          assert.equal(result.questions[2].nps, 40);
        if (example.key === "servicios")
          assert.equal(result.questions[3].nps, 20);
        assert.ok(summaryCsv(result).length > 100);
        assert.ok((await summaryExcel(result)).byteLength > 100);
        assert.equal(
          (await summaryPdf(result)).subarray(0, 5).toString(),
          "%PDF-",
        );
        await request(app.getHttpServer())
          .get(`/api/surveys/examples/${survey.id}/results`)
          .expect(404);
        await request(app.getHttpServer())
          .get(`/api/surveys/examples/${survey.id}/export?format=csv`)
          .expect(404);
        await db.survey.update({
          where: { id: survey.id },
          data: { isDemo: true },
        });
        await request(app.getHttpServer())
          .get(`/api/surveys/examples/${survey.id}/results`)
          .expect(200);
        await request(app.getHttpServer())
          .get(`/api/surveys/examples/${survey.id}/export?format=csv`)
          .expect(200);
        const copy = (await surveys.copyExample(survey.id, users[1].id)).survey;
        assert.equal(copy.status, "DRAFT");
        assert.equal(copy.reward, null);
        assert.equal(copy.isDemo, false);
        assert.equal(
          await db.response.count({ where: { surveyId: copy.id } }),
          0,
        );
        await db.survey.delete({ where: { id: copy.id } });
        if (example.incentive === "DRAW") {
          await assert.rejects(() => rewards.draw(survey.id, owner.id));
          await db.rewardCampaign.update({
            where: { surveyId: survey.id },
            data: { drawAt: new Date(now - 1000) },
          });
          const concurrent = await Promise.allSettled([
            rewards.draw(survey.id, owner.id),
            rewards.draw(survey.id, owner.id),
          ]);
          assert.equal(
            concurrent.filter((r) => r.status === "fulfilled").length,
            1,
          );
          assert.equal(
            await db.rewardEntry.count({
              where: { campaign: { surveyId: survey.id }, state: "SELECTED" },
            }),
            2,
          );
        }
        if (example.incentive) {
          const entry = await db.rewardEntry.findFirstOrThrow({
            where: { campaign: { surveyId: survey.id }, state: "SELECTED" },
          });
          const stranger = users.find(
            (u) => u.id !== entry.userId && u.id !== owner.id,
          )!;
          await assert.rejects(() =>
            rewards.action(entry.id, stranger.id, "CONFIRM", "No autorizado"),
          );
          await assert.rejects(() =>
            rewards.action(entry.id, owner.id, "CONFIRM", "No autorizado"),
          );
          await rewards.action(
            entry.id,
            owner.id,
            "DELIVER",
            "Comprobante ficticio 001",
          );
          await rewards.action(
            entry.id,
            entry.userId,
            "DISPUTE",
            "No coincide con lo acordado",
          );
          await rewards.action(
            entry.id,
            owner.id,
            "DELIVER",
            "Entrega corregida ficticia",
          );
          assert.equal(
            (
              await db.rewardEntry.findUniqueOrThrow({
                where: { id: entry.id },
              })
            ).state,
            "DISPUTED",
          );
          await rewards.action(
            entry.id,
            entry.userId,
            "CONFIRM",
            "Recepción confirmada de prueba",
          );
          assert.equal(
            (
              await db.rewardEntry.findUniqueOrThrow({
                where: { id: entry.id },
              })
            ).state,
            "CONFIRMED",
          );
          const overview = await rewards.overview(owner.id);
          assert.ok(!JSON.stringify(overview).includes("@example.invalid"));
          assert.ok(!JSON.stringify(overview).includes('"userId"'));
        }
      });
    await t.test(
      "opt-out, deadlines, capacity and overdue campaign restrictions",
      async () => {
        let s = (
          await surveys.create(owner.id, exampleInput(examples[0], close))
        ).survey;
        const config = rewardSchema.parse({
          version: s.version,
          kind: "FIXED",
          title: "Pago de prueba",
          terms: "Entrega manual simulada sin condicionarla a una opinión.",
          slots: 5,
          amountMinor: 100,
          deliveryAt: new Date(now + 86400000).toISOString(),
        });
        await assert.rejects(() =>
          rewards.configure(s.id, owner.id, { ...config, slots: 1 }),
        );
        await assert.rejects(() =>
          rewards.configure(s.id, owner.id, {
            ...config,
            deliveryAt: new Date(now - 1000).toISOString(),
          }),
        );
        await rewards.configure(s.id, owner.id, config);
        s = await surveys.owned(s.id, owner.id);
        s = (await surveys.transition(s.id, owner.id, s.version, "PUBLISHED"))
          .survey;
        await assert.rejects(() =>
          surveys.transition(s.id, owner.id, s.version, "CLOSED"),
        );
        await responses.submit(
          s.id,
          users[6].id,
          exampleAnswers(s.questions, examples[0].rows[0]),
        );
        assert.equal(
          await db.rewardEntry.count({
            where: { campaign: { surveyId: s.id } },
          }),
          0,
        );
        await responses.submit(s.id, users[1].id, {
          ...exampleAnswers(s.questions, examples[0].rows[1]),
          rewardConsent: true,
        });
        await db.rewardCampaign.update({
          where: { surveyId: s.id },
          data: { deliveryAt: new Date(now - 1000) },
        });
        const outstanding = (await rewards.overview(users[1].id)).entries.find(
          (e) => e.campaign.survey.id === s.id,
        );
        assert.equal(outstanding?.overdue, true);
        let next = (
          await surveys.create(owner.id, exampleInput(examples[0], close))
        ).survey;
        await rewards.configure(next.id, owner.id, {
          ...config,
          version: next.version,
        });
        next = await surveys.owned(next.id, owner.id);
        await assert.rejects(() =>
          surveys.transition(next.id, owner.id, next.version, "PUBLISHED"),
        );
        await rewards.action(
          outstanding!.id,
          users[1].id,
          "CONFIRM",
          "Recepción simulada confirmada",
        );
        await surveys.transition(next.id, owner.id, next.version, "PUBLISHED");
      },
    );
    await t.test(
      "reward routes reject unauthenticated requests and invalid definitions",
      async () => {
        await request(app.getHttpServer()).get("/api/rewards").expect(401);
        await request(app.getHttpServer())
          .get("/api/rewards")
          .set("Authorization", `Bearer ${token}`)
          .expect(200);
        assert.equal(
          rewardSchema.safeParse({ kind: "FIXED", slots: 0 }).success,
          false,
        );
      },
    );
  } finally {
    await db.survey.deleteMany({
      where: { ownerId: { in: users.map((u) => u.id) } },
    });
    await db.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
    await app.close();
  }
});
