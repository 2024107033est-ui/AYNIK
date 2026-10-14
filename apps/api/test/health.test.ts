import "reflect-metadata";
import { test } from "node:test";
import assert from "node:assert/strict";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { readConfig } from "../src/config";
import { PrismaService } from "../src/prisma.service";
test("readiness returns 503 when PostgreSQL is unavailable", async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({
      $queryRaw: async () => {
        throw new Error("offline");
      },
    })
    .compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  try {
    await request(app.getHttpServer()).get("/api/ready").expect(503);
  } finally {
    await app.close();
  }
});
test("GET /api/health serves liveness and distinguishes DB status", async () => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  try {
    const res = await request(app.getHttpServer())
      .get("/api/health")
      .expect(200);
    assert.equal(res.body.status, "ok");
    assert.equal(res.body.database, "not_checked");
    await request(app.getHttpServer()).get("/health").expect(404);
  } finally {
    await app.close();
  }
});
test("configuration rejects missing DB URL and invalid ports", () => {
  assert.throws(() => readConfig({}));
  assert.throws(() =>
    readConfig({ DATABASE_URL: "postgresql://localhost/aynik", PORT: "0" }),
  );
  assert.equal(
    readConfig({ DATABASE_URL: "postgresql://localhost/aynik" }).PORT,
    3001,
  );
});
