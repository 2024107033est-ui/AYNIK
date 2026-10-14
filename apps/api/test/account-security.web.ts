import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tokenDigest } from "../src/auth/auth.service";
const WEB = process.env.WEB_TEST_URL ?? "http://localhost:3000";
const MAIL = process.env.MAIL_TEST_URL ?? "http://localhost:8025";
const db = new PrismaClient();
test("frontend HTTP and SMTP: verify email and recover access", async (t) => {
  const token = randomBytes(32).toString("hex");
  const cookie = `aynik_session=${token}`;
  const email = `security-web-${randomBytes(8).toString("hex")}@example.invalid`;
  let userId = "";
  const mailIds: string[] = [];
  const send = (action: string, body: object, session = "", origin = WEB) =>
    fetch(`${WEB}/api/account/${action}`, {
      method: "POST",
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        Cookie: session,
      },
      body: JSON.stringify(body),
    });
  async function mailToken(subject: string) {
    const list = await (
      await fetch(`${MAIL}/api/v1/messages?limit=200`)
    ).json();
    const found = list.messages.find(
      (m: { Subject: string; To: Array<{ Address: string }> }) =>
        m.Subject === subject && m.To.some((a) => a.Address === email),
    );
    assert.ok(found, "Expected message delivered through SMTP");
    mailIds.push(found.ID);
    const message = await (
      await fetch(`${MAIL}/api/v1/message/${found.ID}`)
    ).json();
    const match = message.Text.match(/#token=([a-f0-9]{64})/);
    assert.ok(match);
    return match[1] as string;
  }
  try {
    const headers = await fetch(`${WEB}/recuperar-contrasena`);
    assert.equal(headers.headers.get("x-frame-options"), "DENY");
    assert.equal(headers.headers.get("x-content-type-options"), "nosniff");
    assert.match(
      headers.headers.get("content-security-policy") ?? "",
      /frame-ancestors 'none'/,
    );
    const user = await db.user.create({
      data: {
        name: "Seguridad web",
        email,
        passwordHash: "not-a-login-fixture",
        sessions: {
          create: {
            tokenHash: tokenDigest(token),
            expiresAt: new Date(Date.now() + 600000),
          },
        },
      },
    });
    userId = user.id;
    await t.test(
      "recovery page is available and verification requires session and same origin",
      async () => {
        const html = await (await fetch(`${WEB}/recuperar-contrasena`)).text();
        assert.match(html, /Enviar enlace de recuperación/);
        assert.equal((await send("request-verification", {})).status, 401);
        assert.equal(
          (
            await send(
              "request-reset",
              { email },
              "",
              "https://foreign.invalid",
            )
          ).status,
          403,
        );
        assert.equal(
          (await send("request-verification", {}, cookie)).status,
          200,
        );
        const verifyToken = await mailToken("Confirma tu correo en AYNIK");
        const page = await (await fetch(`${WEB}/verificar-correo`)).text();
        assert.ok(!page.includes(verifyToken));
        assert.equal(
          (await send("verify", { token: verifyToken })).status,
          200,
        );
        const account = await (
          await fetch(`${WEB}/panel/cuenta`, { headers: { Cookie: cookie } })
        ).text();
        assert.match(account, /Correo verificado/);
      },
    );
    await t.test(
      "recovery is delivered via SMTP and successful reset clears session cookie",
      async () => {
        assert.equal((await send("request-reset", { email })).status, 200);
        const resetToken = await mailToken("Recupera tu acceso a AYNIK");
        const result = await send(
          "reset",
          { token: resetToken, password: "new web password fixture" },
          cookie,
        );
        assert.equal(result.status, 200);
        assert.match(result.headers.get("set-cookie") ?? "", /Max-Age=0/i);
        assert.equal(await db.session.count({ where: { userId } }), 0);
        assert.equal(
          (
            await send("reset", {
              token: resetToken,
              password: "another web password fixture",
            })
          ).status,
          400,
        );
      },
    );
  } finally {
    if (userId) await db.user.deleteMany({ where: { id: userId } });
    if (mailIds.length)
      await fetch(`${MAIL}/api/v1/messages`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ IDs: mailIds }),
      });
    await db.$disconnect();
  }
});
