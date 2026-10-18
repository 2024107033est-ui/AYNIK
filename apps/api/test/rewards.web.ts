import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tokenDigest } from "../src/auth/auth.service";
const WEB = process.env.WEB_TEST_URL ?? "http://localhost:3000";
test("web rewards: same-origin configuration, consent, delivery, claims and public sample isolation", async () => {
  const db = new PrismaClient();
  const users = [];
  const tokens = [
    randomBytes(32).toString("hex"),
    randomBytes(32).toString("hex"),
  ];
  for (const [i, token] of tokens.entries())
    users.push(
      await db.user.create({
        data: {
          name: `Recompensas web ${i}`,
          email: `reward-web-${token.slice(0, 12)}@example.invalid`,
          passwordHash: "not-login",
          emailVerifiedAt: new Date(),
          sessions: {
            create: {
              tokenHash: tokenDigest(token),
              expiresAt: new Date(Date.now() + 600000),
            },
          },
        },
      }),
    );
  const cookie = (index: number) => `aynik_session=${tokens[index]}`;
  const post = (path: string, body: object, index = 0, origin = WEB) =>
    fetch(`${WEB}/api/${path}`, {
      method: "POST",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        Cookie: cookie(index),
      },
      body: JSON.stringify(body),
    });
  try {
    const created = await post("surveys", {
      title: "Encuesta temporal de incentivos",
      participationMode: "ACCOUNT",
      closesAt: new Date(Date.now() + 3600000).toISOString(),
      maxResponses: 1,
      questions: [
        {
          title: "¿Cómo fue la experiencia?",
          type: "RATING",
          options: ["1", "2", "3", "4", "5"],
        },
      ],
    });
    assert.equal(created.status, 201);
    let survey = (await created.json()).survey;
    const config = {
      version: survey.version,
      kind: "FIXED",
      title: "Pago ficticio de prueba",
      terms: "Simulación sin dinero real; entrega manual.",
      slots: 1,
      amountMinor: 200,
      currency: "PEN",
      drawAt: null,
      deliveryAt: new Date(Date.now() + 86400000).toISOString(),
    };
    const path = `rewards/surveys/${survey.id}`;
    assert.equal(
      (await post(path, config, 0, "https://foreign.invalid")).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${WEB}/api/${path}`, {
          method: "POST",
          headers: { Origin: WEB, "Content-Type": "application/json" },
          body: JSON.stringify(config),
        })
      ).status,
      401,
    );
    assert.equal((await post(path, config, 1)).status, 404);
    assert.equal((await post(path, config)).status, 201);
    survey = await db.survey.findUniqueOrThrow({
      where: { id: survey.id },
      include: { questions: true },
    });
    assert.equal(
      (await post(`surveys/${survey.id}/publish`, { version: survey.version }))
        .status,
      201,
    );
    const page = await fetch(`${WEB}/encuestas/${survey.id}`, {
      headers: { Cookie: cookie(1) },
    });
    assert.match(await page.text(), /Quiero inscribirme voluntariamente/);
    assert.equal(
      (
        await post(
          `surveys/${survey.id}/responses`,
          {
            rewardConsent: true,
            answers: [{ questionId: survey.questions[0].id, choices: ["1"] }],
          },
          1,
        )
      ).status,
      201,
    );
    const entry = await db.rewardEntry.findFirstOrThrow({
      where: { campaign: { surveyId: survey.id } },
    });
    assert.equal(entry.state, "SELECTED");
    assert.equal(
      (
        await post(`rewards/entries/${entry.id}`, {
          action: "CONFIRM",
          note: "Intento del creador",
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await post(`rewards/entries/${entry.id}`, {
          action: "DELIVER",
          note: "Entrega ficticia 001",
        })
      ).status,
      201,
    );
    assert.equal(
      (
        await post(
          `rewards/entries/${entry.id}`,
          { action: "DISPUTE", note: "No recibí la entrega ficticia" },
          1,
        )
      ).status,
      201,
    );
    assert.equal(
      (
        await post(
          `rewards/entries/${entry.id}`,
          { action: "CONFIRM", note: "Recepción ficticia confirmada" },
          1,
        )
      ).status,
      201,
    );
    const tracking = await fetch(`${WEB}/panel/recompensas`, {
      headers: { Cookie: cookie(1) },
    });
    assert.match(await tracking.text(), /Recepción confirmada/);
    for (const format of ["csv", "xlsx", "pdf"])
      assert.equal(
        (
          await fetch(
            `${WEB}/api/examples/${survey.id}/export?format=${format}`,
          )
        ).status,
        404,
      );
    await db.survey.update({
      where: { id: survey.id },
      data: { isDemo: true },
    });
    assert.equal((await fetch(`${WEB}/ejemplos/${survey.id}`)).status, 200);
    for (const format of ["csv", "xlsx", "pdf"]) {
      const download = await fetch(
        `${WEB}/api/examples/${survey.id}/export?format=${format}`,
      );
      assert.equal(download.status, 200);
      assert.match(download.headers.get("content-disposition")!, /attachment/);
      assert.ok((await download.arrayBuffer()).byteLength > 50);
    }
    assert.equal(
      (
        await post(
          `surveys/${survey.id}/example-copy`,
          {},
          1,
          "https://foreign.invalid",
        )
      ).status,
      403,
    );
    const copy = await post(`surveys/${survey.id}/example-copy`, {}, 1);
    assert.equal(copy.status, 201);
    const body = await copy.json();
    assert.equal(body.survey.reward, null);
    assert.equal(body.survey.status, "DRAFT");
  } finally {
    await db.survey.deleteMany({
      where: { ownerId: { in: users.map((u) => u.id) } },
    });
    await db.user.deleteMany({ where: { id: { in: users.map((u) => u.id) } } });
    await db.$disconnect();
  }
});
