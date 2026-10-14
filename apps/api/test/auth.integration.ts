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

test("PostgreSQL: registration, login, expiration, revocation and account isolation", async (t) => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  const prisma = app.get(PrismaService);
  const id = randomBytes(8).toString("hex");
  const email = `aynik-check-${id}@example.invalid`;
  const email2 = `aynik-check-${id}-2@example.invalid`;
  const password = randomBytes(24).toString("base64url");
  let token = "";
  let userId = "";
  try {
    await t.test(
      "register persists hashes and exposes only public account fields",
      async () => {
        const response = await request(app.getHttpServer())
          .post("/api/auth/register")
          .send({
            name: "Comunidad AYNIK",
            email: email.toUpperCase(),
            password,
          })
          .expect(201);
        userId = response.body.user.id;
        token = response.body.token;
        assert.equal(response.body.user.email, email);
        assert.equal(response.body.user.passwordHash, undefined);
        const user = await prisma.user.findUniqueOrThrow({
          where: { id: userId },
        });
        assert.notEqual(user.passwordHash, password);
        const session = await prisma.session.findUniqueOrThrow({
          where: { tokenHash: tokenDigest(token) },
        });
        assert.notEqual(session.tokenHash, token);
      },
    );
    await t.test(
      "duplicate email is rejected without creating a second account",
      async () => {
        await request(app.getHttpServer())
          .post("/api/auth/register")
          .send({ name: "Duplicado", email, password })
          .expect(409);
        assert.equal(await prisma.user.count({ where: { email } }), 1);
      },
    );
    await t.test(
      "invalid credentials and unknown accounts return the same error",
      async () => {
        const bad = await request(app.getHttpServer())
          .post("/api/auth/login")
          .send({ email, password: "incorrect password" })
          .expect(401);
        const absent = await request(app.getHttpServer())
          .post("/api/auth/login")
          .send({ email: `missing-${id}@example.invalid`, password })
          .expect(401);
        assert.equal(bad.body.message, absent.body.message);
      },
    );
    await t.test(
      "each session reads its own account, including after a new login",
      async () => {
        const second = await request(app.getHttpServer())
          .post("/api/auth/register")
          .send({ name: "Segunda cuenta", email: email2, password })
          .expect(201);
        const login = await request(app.getHttpServer())
          .post("/api/auth/login")
          .send({ email, password })
          .expect(200);
        assert.notEqual(login.body.token, token);
        const own = await request(app.getHttpServer())
          .get("/api/auth/me")
          .set("Authorization", `Bearer ${login.body.token}`)
          .expect(200);
        assert.equal(own.body.user.id, userId);
        const other = await request(app.getHttpServer())
          .get("/api/auth/me")
          .set("Authorization", `Bearer ${second.body.token}`)
          .expect(200);
        assert.equal(other.body.user.email, email2);
        assert.notEqual(other.body.user.id, own.body.user.id);
      },
    );
    await t.test("logout revokes the session in PostgreSQL", async () => {
      await request(app.getHttpServer())
        .post("/api/auth/logout")
        .set("Authorization", `Bearer ${token}`)
        .expect(204);
      await request(app.getHttpServer())
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`)
        .expect(401);
      assert.equal(
        await prisma.session.count({
          where: { tokenHash: tokenDigest(token) },
        }),
        0,
      );
    });
    await t.test(
      "expired and malformed sessions cannot authenticate",
      async () => {
        const login = await request(app.getHttpServer())
          .post("/api/auth/login")
          .send({ email, password })
          .expect(200);
        await prisma.session.update({
          where: { tokenHash: tokenDigest(login.body.token) },
          data: { expiresAt: new Date(Date.now() - 1000) },
        });
        await request(app.getHttpServer())
          .get("/api/auth/me")
          .set("Authorization", `Bearer ${login.body.token}`)
          .expect(401);
        await request(app.getHttpServer())
          .get("/api/auth/me")
          .set("Authorization", "Bearer invalid")
          .expect(401);
      },
    );
  } finally {
    await prisma.user.deleteMany({ where: { email: { in: [email, email2] } } });
    await app.close();
  }
});
