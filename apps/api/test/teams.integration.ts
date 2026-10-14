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

test("PostgreSQL: teams, invitations, shared access and revocation", async (t) => {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication();
  app.setGlobalPrefix("api");
  await app.init();
  const db = app.get(PrismaService);
  const server = app.getHttpServer();
  const users: string[] = [];
  let teamId = "";
  let surveyId = "";
  async function account() {
    const token = randomBytes(32).toString("hex");
    const user = await db.user.create({
      data: {
        name: "Prueba de equipo",
        email: `team-${randomBytes(8).toString("hex")}@example.invalid`,
        passwordHash: "not-a-login-fixture",
        sessions: {
          create: {
            tokenHash: tokenDigest(token),
            expiresAt: new Date(Date.now() + 600000),
          },
        },
      },
    });
    users.push(user.id);
    return { id: user.id, bearer: `Bearer ${token}` };
  }
  try {
    const owner = await account(),
      editor = await account(),
      viewer = await account(),
      outside = await account();
    const call = (
      method: "get" | "post" | "put" | "delete",
      path: string,
      who = owner,
      body: object = {},
    ) =>
      request(server)
        [method](`/api${path}`)
        .set("Authorization", who.bearer)
        .send(body);
    const draft = {
      title: "Encuesta de equipo",
      description: "",
      questions: [
        {
          title: "Comparte una idea",
          type: "TEXT",
          required: true,
          options: [],
        },
      ],
    };
    let version = 1;
    let editorCode = "";
    await t.test(
      "strict inputs, authenticated creation and private team lists",
      async () => {
        await request(server).get("/api/teams").expect(401);
        await call("post", "/teams", owner, {
          name: "Equipo",
          ownerId: outside.id,
        }).expect(400);
        await call("post", "/teams", owner, { name: "\u0000equipo" }).expect(
          400,
        );
        const created = await call("post", "/teams", owner, {
          name: "Comunidad AYNIK",
        }).expect(201);
        teamId = created.body.team.id;
        assert.equal(
          (await call("get", "/teams", outside)).body.teams.length,
          0,
        );
        await call("get", `/teams/${teamId}`, outside).expect(404);
      },
    );
    await t.test(
      "hashed expiring invitations, rotation and concurrent idempotent acceptance",
      async () => {
        await call("post", `/teams/${teamId}/invite`, outside, {
          role: "EDITOR",
        }).expect(404);
        await call("post", `/teams/${teamId}/invite`, owner, {
          role: "OWNER",
        }).expect(400);
        const first = await call("post", `/teams/${teamId}/invite`, owner, {
          role: "VIEWER",
        }).expect(201);
        assert.match(first.body.code, /^[a-f0-9]{64}$/);
        assert.notEqual(
          (await db.team.findUniqueOrThrow({ where: { id: teamId } }))
            .inviteHash,
          first.body.code,
        );
        const joins = await Promise.all([
          call("post", "/teams/join", viewer, { code: first.body.code }),
          call("post", "/teams/join", viewer, { code: first.body.code }),
        ]);
        assert.deepEqual(
          joins.map((r) => r.status),
          [201, 201],
        );
        assert.equal(await db.teamMember.count({ where: { teamId } }), 1);
        const second = await call("post", `/teams/${teamId}/invite`, owner, {
          role: "EDITOR",
        }).expect(201);
        editorCode = second.body.code;
        await call("post", "/teams/join", editor, {
          code: first.body.code,
        }).expect(404);
        await call("post", "/teams/join", editor, { code: editorCode }).expect(
          201,
        );
        await call("post", "/teams/join", viewer, { code: editorCode }).expect(
          201,
        );
        assert.equal(
          (
            await db.teamMember.findUniqueOrThrow({
              where: { teamId_userId: { teamId, userId: viewer.id } },
            })
          ).role,
          "VIEWER",
        );
        const detail = (await call("get", `/teams/${teamId}`, viewer)).body;
        assert.ok(!JSON.stringify(detail).includes("inviteHash"));
        assert.ok(!JSON.stringify(detail).includes("example.invalid"));
      },
    );
    await t.test(
      "sharing is creator-only and gives reader/editor capabilities without publishing rights",
      async () => {
        const created = await call("post", "/surveys", owner, draft).expect(
          201,
        );
        surveyId = created.body.survey.id;
        await call("post", `/surveys/${surveyId}/team`, outside, {
          teamId,
          version,
        }).expect(404);
        const shared = await call("post", `/surveys/${surveyId}/team`, owner, {
          teamId,
          version,
        }).expect(201);
        version = shared.body.survey.version;
        const reader = (
          await call("get", `/surveys/${surveyId}`, viewer).expect(200)
        ).body.survey;
        assert.deepEqual(reader.access, { canManage: false, canEdit: false });
        assert.ok(
          (await call("get", "/surveys/mine", editor)).body.surveys.some(
            (s: { id: string }) => s.id === surveyId,
          ),
        );
        await call("get", `/surveys/${surveyId}`, outside).expect(404);
        await call("put", `/surveys/${surveyId}`, viewer, {
          ...draft,
          version,
        }).expect(403);
        await call("post", `/surveys/${surveyId}/team`, editor, {
          teamId: null,
          version,
        }).expect(403);
        await call("post", `/surveys/${surveyId}/publish`, editor, {
          version,
        }).expect(403);
        const edited = await call("put", `/surveys/${surveyId}`, editor, {
          ...draft,
          title: "Editada en equipo",
          version,
        }).expect(200);
        await call("put", `/surveys/${surveyId}`, owner, {
          ...draft,
          version,
        }).expect(409);
        version = edited.body.survey.version;
        await call("get", `/surveys/${surveyId}/results`, viewer).expect(200);
        await call("get", `/surveys/${surveyId}/results`, outside).expect(404);
      },
    );
    await t.test(
      "search and CSV exports obey shared access and strict query validation",
      async () => {
        const found = await call(
          "get",
          "/surveys/mine?q=equipo&status=DRAFT",
          viewer,
        ).expect(200);
        assert.ok(
          found.body.surveys.some((s: { id: string }) => s.id === surveyId),
        );
        assert.equal(
          (await call("get", "/surveys/mine?q=equipo", outside)).body.total,
          0,
        );
        assert.ok(
          !(
            await call("get", "/surveys/public?q=equipo", outside)
          ).body.surveys.some((s: { id: string }) => s.id === surveyId),
        );
        await call("get", "/surveys/mine?status=ADMIN", viewer).expect(400);
        await call("get", `/surveys/mine?q=${"x".repeat(101)}`, viewer).expect(
          400,
        );
        const csv = await call(
          "get",
          `/surveys/${surveyId}/results.csv`,
          viewer,
        ).expect(200);
        assert.match(csv.headers["content-type"], /text\/csv/);
        assert.match(csv.text, /Resumen sin textos/);
        assert.ok(!csv.text.includes("example.invalid"));
        await call("get", `/surveys/${surveyId}/results.csv`, outside).expect(
          404,
        );
        await request(server)
          .get(`/api/surveys/${surveyId}/results.csv`)
          .expect(401);
      },
    );
    await t.test(
      "duplication requires creator, current version and strict input; creates an independent private draft",
      async () => {
        const path = `/surveys/${surveyId}/duplicate`;
        await request(server).post(`/api${path}`).send({ version }).expect(401);
        await call("post", path, outside, { version }).expect(404);
        await call("post", path, editor, { version }).expect(403);
        await call("post", path, viewer, { version }).expect(403);
        await call("post", path, owner, { version, teamId }).expect(400);
        await call("post", path, owner, { version: version - 1 }).expect(409);
        const source = (await call("get", `/surveys/${surveyId}`)).body.survey;
        const copy = (await call("post", path, owner, { version }).expect(201))
          .body.survey;
        try {
          assert.notEqual(copy.id, source.id);
          assert.equal(copy.title, `Copia de ${source.title}`);
          assert.equal(copy.status, "DRAFT");
          assert.equal(copy.version, 1);
          const record = await db.survey.findUniqueOrThrow({
            where: { id: copy.id },
            include: { responses: true },
          });
          assert.equal(record.ownerId, owner.id);
          assert.equal(record.teamId, null);
          assert.equal(record.responses.length, 0);
          assert.equal(copy.questions.length, source.questions.length);
          for (let i = 0; i < copy.questions.length; i++) {
            const { id: originalId, ...original } = source.questions[i];
            const { id: copyId, ...copied } = copy.questions[i];
            assert.notEqual(copyId, originalId);
            assert.deepEqual(copied, original);
          }
          await call("get", `/surveys/${copy.id}`, editor).expect(404);
          await call("get", `/surveys/public/${copy.id}`, outside).expect(404);
          assert.deepEqual(
            (await call("get", `/surveys/${surveyId}`)).body.survey,
            source,
          );
        } finally {
          await db.survey.delete({ where: { id: copy.id } });
        }
      },
    );
    await t.test(
      "role changes and removal cannot be escalated and revoke access against concurrent edits",
      async () => {
        await call("put", `/teams/${teamId}/members/${viewer.id}`, viewer, {
          role: "EDITOR",
        }).expect(403);
        await call("delete", `/teams/${teamId}/members/${owner.id}`).expect(
          403,
        );
        await call("put", `/teams/${teamId}/members/${editor.id}`, owner, {
          role: "VIEWER",
        }).expect(200);
        await call("put", `/surveys/${surveyId}`, editor, {
          ...draft,
          version,
        }).expect(403);
        await call("put", `/teams/${teamId}/members/${editor.id}`, owner, {
          role: "EDITOR",
        }).expect(200);
        const [edit, remove] = await Promise.all([
          call("put", `/surveys/${surveyId}`, editor, { ...draft, version }),
          call("delete", `/teams/${teamId}/members/${editor.id}`),
        ]);
        assert.equal(remove.status, 200);
        assert.ok([200, 404].includes(edit.status));
        await call("get", `/surveys/${surveyId}`, editor).expect(404);
        await call("get", `/surveys/${surveyId}/results`, editor).expect(404);
        await call("post", "/teams/join", editor, { code: editorCode }).expect(
          404,
        );
        version = (await call("get", `/surveys/${surveyId}`)).body.survey
          .version;
      },
    );
    await t.test(
      "unsharing removes team access; owner retains lifecycle and results",
      async () => {
        await call("post", `/surveys/${surveyId}/team`, owner, {
          teamId: null,
          version,
        }).expect(201);
        await call("get", `/surveys/${surveyId}`, viewer).expect(404);
        version = (await call("get", `/surveys/${surveyId}`)).body.survey
          .version;
        await call("post", `/surveys/${surveyId}/publish`, owner, {
          version,
        }).expect(201);
        await call("get", `/surveys/${surveyId}/results`).expect(200);
        const invite = await call("post", `/teams/${teamId}/invite`, owner, {
          role: "VIEWER",
        });
        await db.team.update({
          where: { id: teamId },
          data: { inviteExpiresAt: new Date(0) },
        });
        await call("post", "/teams/join", outside, {
          code: invite.body.code,
        }).expect(404);
        await call(
          "delete",
          `/teams/${teamId}/members/${viewer.id}`,
          viewer,
        ).expect(200);
        await call("get", `/teams/${teamId}`, viewer).expect(404);
      },
    );
    await t.test(
      "published and closed surveys copy without submissions or source mutations",
      async () => {
        const original = await db.survey.findUniqueOrThrow({
          where: { id: surveyId },
          include: { questions: true },
        });
        await db.response.create({
          data: {
            surveyId,
            respondentId: outside.id,
            answers: {
              create: {
                questionId: original.questions[0].id,
                text: "Respuesta que no se copia",
              },
            },
          },
        });
        for (const status of ["PUBLISHED", "CLOSED"] as const) {
          if (status === "CLOSED") {
            await call("post", `/surveys/${surveyId}/close`, owner, {
              version: original.version,
            }).expect(201);
          }
          const source = await db.survey.findUniqueOrThrow({
            where: { id: surveyId },
          });
          const copy = (
            await call("post", `/surveys/${surveyId}/duplicate`, owner, {
              version: source.version,
            }).expect(201)
          ).body.survey;
          try {
            assert.equal(copy.status, "DRAFT");
            assert.equal(
              await db.response.count({ where: { surveyId: copy.id } }),
              0,
            );
            assert.equal(await db.response.count({ where: { surveyId } }), 1);
            assert.deepEqual(
              await db.survey.findUniqueOrThrow({ where: { id: surveyId } }),
              source,
            );
          } finally {
            await db.survey.delete({ where: { id: copy.id } });
          }
        }
      },
    );
  } finally {
    if (surveyId) await db.survey.deleteMany({ where: { id: surveyId } });
    if (teamId) await db.team.deleteMany({ where: { id: teamId } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    await app.close();
  }
});
