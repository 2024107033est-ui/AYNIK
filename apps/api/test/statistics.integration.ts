import "reflect-metadata";
import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import { Test } from "@nestjs/testing";
import ExcelJS from "exceljs";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma.service";
import { ResponseService } from "../src/responses/response.service";
import { summaryCsv } from "../src/responses/results-csv";
import { summaryExcel, summaryPdf } from "../src/responses/results-export";

test("descriptive statistics use every response and exports preserve aggregates", async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  await app.init();
  const db = app.get(PrismaService);
  const service = app.get(ResponseService);
  const owner = await db.user.create({
    data: {
      name: "Statistics test",
      email: `stats-${randomUUID()}@example.invalid`,
      passwordHash: "not-login",
    },
  });
  try {
    const survey = await db.survey.create({
      data: {
        ownerId: owner.id,
        title: "Statistics temporary test",
        questions: {
          create: [
            { title: "Numeric values", type: "NUMBER", position: 0 },
            { title: "Empty values", type: "NUMBER", position: 1 },
            { title: "One value", type: "NUMBER", position: 2 },
            {
              title: "Rating",
              type: "RATING",
              options: ["1", "2", "3", "4", "5"],
              position: 3,
            },
          ],
        },
      },
      include: { questions: { orderBy: { position: "asc" } } },
    });
    const [numeric, empty, single, rating] = survey.questions;
    for (let i = 1; i <= 12; i++)
      await db.response.create({
        data: {
          surveyId: survey.id,
          guestHash: randomBytes(32).toString("hex"),
          answers: {
            create: [
              { questionId: numeric.id, text: String(i) },
              { questionId: rating.id, choices: ["4"] },
              ...(i === 1 ? [{ questionId: single.id, text: "-2.5" }] : []),
            ],
          },
        },
      });
    const result = await service.results(survey.id, owner.id, 1);
    const second = await service.results(survey.id, owner.id, 2);
    const q = result.questions[0];
    assert.equal(q.texts.length, 10);
    assert.equal(second.questions[0].texts.length, 2);
    assert.deepEqual(q.statistics, second.questions[0].statistics);
    assert.equal(q.statistics?.count, 12);
    assert.equal(q.statistics?.mean, 6.5);
    assert.equal(q.statistics?.median, 6.5);
    assert.equal(q.statistics?.min, 1);
    assert.equal(q.statistics?.max, 12);
    assert.ok(
      Math.abs(q.statistics!.standardDeviation! - Math.sqrt(13)) < 1e-10,
    );
    assert.equal(result.questions[1].statistics?.count, 0);
    assert.equal(result.questions[1].statistics?.mean, null);
    assert.equal(result.questions[2].statistics?.median, -2.5);
    assert.equal(result.questions[2].statistics?.standardDeviation, null);
    assert.equal(result.questions[3].statistics?.mean, 4);
    assert.equal(result.questions[3].statistics?.standardDeviation, 0);
    assert.match(summaryCsv(result), /Mediana/);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load((await summaryExcel(result)) as any);
    const sheet = workbook.getWorksheet("Estadística descriptiva")!;
    assert.equal(sheet.getCell("B2").value, 12);
    assert.equal(sheet.getCell("D2").value, 6.5);
    assert.equal((await summaryPdf(result)).subarray(0, 4).toString(), "%PDF");
  } finally {
    await db.survey.deleteMany({ where: { ownerId: owner.id } });
    await db.user.delete({ where: { id: owner.id } });
    await app.close();
  }
});
