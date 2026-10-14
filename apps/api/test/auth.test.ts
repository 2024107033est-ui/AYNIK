import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { AuthService } from "../src/auth/auth.service";
import { PrismaService } from "../src/prisma.service";
import { registerSchema } from "../src/auth/auth.schema";

test("registration normalizes email and rejects privilege fields or short passwords", () => {
  assert.equal(
    registerSchema.parse({
      name: "  Ana  ",
      email: "  ANA@Example.com  ",
      password: "long enough password",
    }).email,
    "ana@example.com",
  );
  assert.equal(
    registerSchema.safeParse({
      name: "Ana",
      email: "ana@example.com",
      password: "short",
    }).success,
    false,
  );
  assert.equal(
    registerSchema.safeParse({
      name: "Ana",
      email: "ana@example.com",
      password: "long enough password",
      role: "ADMIN",
    }).success,
    false,
  );
});

test("auth routes reject invalid bodies, protect accounts and rate-limit login attempts", async () => {
  let calls = 0;
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({})
    .overrideProvider(AuthService)
    .useValue({
      login: async () => {
        calls++;
        return { user: { name: "Ana" } };
      },
    })
    .compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  try {
    await request(app.getHttpServer()).get("/api/auth/me").expect(401);
    await request(app.getHttpServer()).post("/api/auth/logout").expect(401);
    await request(app.getHttpServer())
      .post("/api/auth/register")
      .send({ name: "Ana", email: "invalid", password: "short" })
      .expect(400);
    await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "ana@example.com", password: "value", role: "ADMIN" })
      .expect(400);
    for (let i = 0; i < 7; i++)
      await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ email: "ana@example.com", password: "value" })
        .expect(200);
    await request(app.getHttpServer())
      .post("/api/auth/login")
      .send({ email: "ana@example.com", password: "value" })
      .expect(429);
    assert.equal(calls, 7);
  } finally {
    await app.close();
  }
});
