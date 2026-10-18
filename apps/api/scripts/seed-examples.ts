import "reflect-metadata";
import "dotenv/config";
import assert from "node:assert/strict";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma.service";
import { SurveyService } from "../src/surveys/survey.service";
import { ResponseService } from "../src/responses/response.service";
import { RewardService } from "../src/rewards/reward.service";
import { rewardSchema } from "../src/rewards/reward.schema";
import {
  examples,
  exampleInput,
  exampleAnswers,
} from "../test/fixtures/examples";

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["error"],
  });
  const db = app.get(PrismaService),
    surveys = app.get(SurveyService),
    responses = app.get(ResponseService),
    rewards = app.get(RewardService);
  try {
    const ownerId = "a821b521-d876-4e55-b0c3-821e406e71a0";
    const owner = await db.user.upsert({
      where: { id: ownerId },
      update: {},
      create: {
        id: ownerId,
        name: "AYNIK · Muestras ficticias",
        email: "aynik-samples-owner@example.invalid",
        passwordHash: "disabled-demo-account",
        emailVerifiedAt: new Date(),
      },
    });
    const participants = [];
    for (let i = 1; i <= 5; i++)
      participants.push(
        await db.user.upsert({
          where: { email: `aynik-sample-person-${i}@example.invalid` },
          update: {},
          create: {
            name: `Participante ficticio ${i}`,
            email: `aynik-sample-person-${i}@example.invalid`,
            passwordHash: "disabled-demo-account",
            emailVerifiedAt: new Date(),
          },
        }),
      );
    for (const example of examples) {
      const prior = await db.survey.findFirst({
        where: { ownerId, title: `[MUESTRA] ${example.title}` },
      });
      if (prior) {
        if (!prior.isDemo)
          throw new Error(
            `Muestra incompleta ${prior.id}: revisar antes de reanudar.`,
          );
        console.log(`Conservada: ${example.key} ${prior.id}`);
        continue;
      }
      const now = Date.now();
      let survey = (
        await surveys.create(
          owner.id,
          exampleInput(example, new Date(now + 3600000).toISOString()),
        )
      ).survey;
      if (example.incentive) {
        await rewards.configure(
          survey.id,
          owner.id,
          rewardSchema.parse({
            version: survey.version,
            kind: example.incentive,
            title:
              example.incentive === "DRAW"
                ? "SIMULACIÓN · Dos cuadernos"
                : "SIMULACIÓN · PEN 2 por participación",
            terms:
              "Ejemplo educativo sin premios ni pagos reales. Participación voluntaria, una inscripción por cuenta verificada. La entrega se registra y el participante confirma su recepción.",
            slots: example.incentive === "DRAW" ? 2 : 5,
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
      for (let i = 0; i < 5; i++)
        await responses.submit(survey.id, participants[i].id, {
          ...exampleAnswers(survey.questions, example.rows[i]),
          rewardConsent: !!example.incentive,
        });
      if (example.incentive === "DRAW") {
        // Only this synthetic campaign advances its clock; no real campaign or user is changed.
        await db.survey.update({
          where: { id: survey.id },
          data: { closesAt: new Date(now - 2000) },
        });
        await db.rewardCampaign.update({
          where: { surveyId: survey.id },
          data: { drawAt: new Date(now - 1000) },
        });
        await rewards.draw(survey.id, owner.id);
      }
      const entries = await db.rewardEntry.findMany({
        where: { campaign: { surveyId: survey.id }, state: "SELECTED" },
      });
      for (const e of entries) {
        await rewards.action(
          e.id,
          owner.id,
          "DELIVER",
          "Entrega simulada registrada para la muestra.",
        );
        await rewards.action(
          e.id,
          e.userId,
          "CONFIRM",
          "Recepción simulada confirmada para la muestra.",
        );
      }
      const result = await responses.results(survey.id, owner.id, 1);
      assert.equal(result.total, 5);
      assert.equal(
        result.questions[example.scaleIndex].average,
        example.average,
      );
      await db.survey.update({
        where: { id: survey.id },
        data: { isDemo: true },
      });
      console.log(
        `Creada y comprobada: ${example.key} ${survey.id} · 5 respuestas simuladas`,
      );
    }
  } finally {
    await app.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
