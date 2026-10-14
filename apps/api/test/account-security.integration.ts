import "reflect-metadata";
import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma.service";
import { MailService } from "../src/auth/mail.service";
import { AccountSecurityService } from "../src/auth/account-security.service";
import { tokenDigest } from "../src/auth/auth.service";
import { hashPassword, verifyPassword } from "../src/auth/password";
test("PostgreSQL: account links, expiration, replay and session revocation", async (t) => {
  const messages: Array<{ email: string; kind: string; token: string }> = [];
  let fail = false;
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailService)
    .useValue({
      account: async (email: string, kind: string, token: string) => {
        if (fail) throw new Error("SMTP fixture failure");
        messages.push({ email, kind, token });
      },
    })
    .compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  const db = app.get(PrismaService);
  const security = app.get(AccountSecurityService);
  let userId = "";
  try {
    const password = "original password fixture";
    const session = randomBytes(32).toString("hex");
    const email = `security-${randomBytes(8).toString("hex")}@example.invalid`;
    const user = await db.user.create({
      data: {
        name: "Seguridad temporal",
        email,
        passwordHash: await hashPassword(password),
        sessions: {
          create: {
            tokenHash: tokenDigest(session),
            expiresAt: new Date(Date.now() + 600000),
          },
        },
      },
    });
    userId = user.id;
    const server = app.getHttpServer();
    const post = (action: string, body: object) =>
      request(server).post(`/api/account/${action}`).send(body);
    await t.test(
      "verification requires session and stores only a digest with bounded resend",
      async () => {
        await post("request-verification", {}).expect(401);
        await request(server)
          .post("/api/account/request-verification")
          .set("Authorization", `Bearer ${session}`)
          .send({})
          .expect(200);
        assert.equal(messages.length, 1);
        const row = await db.accountToken.findUniqueOrThrow({
          where: { userId_kind: { userId, kind: "VERIFY" } },
        });
        assert.notEqual(row.tokenHash, messages[0].token);
        assert.equal(row.tokenHash, tokenDigest(messages[0].token));
        await security.requestVerification(userId);
        assert.equal(messages.length, 1);
        await post("reset", {
          token: messages[0].token,
          password: "new password fixture",
        }).expect(400);
        const attempts = await Promise.all([
          post("verify", { token: messages[0].token }),
          post("verify", { token: messages[0].token }),
        ]);
        assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 400]);
        assert.ok(
          (await db.user.findUniqueOrThrow({ where: { id: userId } }))
            .emailVerifiedAt,
        );
      },
    );
    await t.test(
      "recovery does not disclose registered accounts and expired links cannot change passwords",
      async () => {
        const known = await post("request-reset", { email }).expect(200);
        const unknown = await post("request-reset", {
          email: "absent-security@example.invalid",
        }).expect(200);
        assert.deepEqual(known.body, unknown.body);
        assert.ok(!JSON.stringify(known.body).includes("token"));
        const token = messages.find((m) => m.kind === "RESET")!.token;
        await db.accountToken.updateMany({
          where: { userId, kind: "RESET" },
          data: { expiresAt: new Date(0) },
        });
        await post("reset", { token, password: "new password fixture" }).expect(
          400,
        );
        assert.ok(
          await verifyPassword(
            password,
            (await db.user.findUniqueOrThrow({ where: { id: userId } }))
              .passwordHash,
          ),
        );
      },
    );
    await t.test(
      "reset consumes once, revokes every session and rejects old credentials",
      async () => {
        await db.accountToken.deleteMany({ where: { userId, kind: "RESET" } });
        await security.requestReset(email);
        const token = messages.at(-1)!.token;
        await post("reset", { token, password: "short" }).expect(400);
        await post("reset", {
          token,
          password: "new secure password fixture",
        }).expect(200);
        await post("reset", {
          token,
          password: "another secure password",
        }).expect(400);
        assert.equal(await db.session.count({ where: { userId } }), 0);
        await request(server)
          .get("/api/auth/me")
          .set("Authorization", `Bearer ${session}`)
          .expect(401);
        await request(server)
          .post("/api/auth/login")
          .send({ email, password })
          .expect(401);
        await request(server)
          .post("/api/auth/login")
          .send({ email, password: "new secure password fixture" })
          .expect(200);
      },
    );
    await t.test(
      "delivery failure removes unusable token and permits a later resend",
      async () => {
        await db.accountToken.deleteMany({ where: { userId, kind: "RESET" } });
        fail = true;
        const result = await security.requestReset(email);
        assert.match(result.message, /Si existe/);
        assert.equal(
          await db.accountToken.count({ where: { userId, kind: "RESET" } }),
          0,
        );
        fail = false;
        await security.requestReset(email);
        assert.equal(
          await db.accountToken.count({ where: { userId, kind: "RESET" } }),
          1,
        );
      },
    );
  } finally {
    if (userId) await db.user.deleteMany({ where: { id: userId } });
    await app.close();
  }
});
