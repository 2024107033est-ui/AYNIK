import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tokenDigest } from "../src/auth/auth.service";

const WEB = process.env.WEB_TEST_URL ?? "http://localhost:3000";
const prisma = new PrismaClient();
const password = randomBytes(24).toString("base64url");
const email = `aynik-web-check-${randomBytes(8).toString("hex")}@example.invalid`;
function auth(action: string, body?: object, cookie?: string, origin = WEB) {
  return fetch(`${WEB}/api/auth/${action}`, {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
  });
}
function panel(cookie?: string) {
  return fetch(`${WEB}/panel`, {
    headers: cookie ? { Cookie: cookie } : {},
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
  });
}

test("browser-facing authentication over HTTP: private cookies, panel protection and logout", async (t) => {
  let cookie = "";
  try {
    // CI starts both servers in the preceding step. Wait for readiness, not an arbitrary delay.
    let ready = false;
    for (let i = 0; i < 30; i++) {
      try {
        if (
          (
            await fetch(`${WEB}/ingresar`, {
              signal: AbortSignal.timeout(1500),
            })
          ).ok
        ) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    assert.equal(ready, true, "Frontend did not become ready");
    await t.test(
      "visitors are redirected from the protected panel",
      async () => {
        const response = await panel();
        assert.equal(response.status, 307);
        assert.equal(response.headers.get("location"), "/ingresar");
      },
    );
    await t.test(
      "cross-origin login is rejected before changing cookies",
      async () => {
        const response = await auth(
          "login",
          { email, password },
          undefined,
          "https://other.example",
        );
        assert.equal(response.status, 403);
        assert.equal(response.headers.get("set-cookie"), null);
      },
    );
    await t.test(
      "registration returns a public account and a private cookie, never a token in JSON",
      async () => {
        const response = await auth("register", {
          name: "Prueba de comunidad",
          email,
          password,
        });
        assert.equal(response.status, 201);
        const payload = await response.json();
        assert.equal(payload.user.email, email);
        assert.equal(payload.token, undefined);
        assert.equal(payload.user.passwordHash, undefined);
        const header = response.headers.get("set-cookie") ?? "";
        assert.match(header, /HttpOnly/i);
        assert.match(header, /SameSite=lax/i);
        assert.match(header, /Path=\//i);
        assert.match(header, /Expires=/i);
        cookie = header.split(";")[0];
        assert.ok(cookie.startsWith("aynik_session="));
      },
    );
    await t.test(
      "the panel displays the signed-in account and does not expose the token",
      async () => {
        const response = await panel(cookie);
        assert.equal(response.status, 200);
        const html = await response.text();
        assert.ok(html.includes("Prueba de comunidad"));
        assert.ok(html.includes(email));
        assert.ok(!html.includes(cookie.split("=")[1]));
      },
    );
    await t.test(
      "foreign logout cannot revoke the account session",
      async () => {
        assert.equal(
          (await auth("logout", undefined, cookie, "https://other.example"))
            .status,
          403,
        );
        assert.equal((await panel(cookie)).status, 200);
      },
    );
    await t.test(
      "login errors are clear and a successful login renews the cookie",
      async () => {
        const invalid = await auth("login", {
          email,
          password: "wrong password",
        });
        assert.equal(invalid.status, 401);
        assert.equal(invalid.headers.get("set-cookie"), null);
        const response = await auth("login", { email, password });
        assert.equal(response.status, 200);
        const fresh = response.headers.get("set-cookie")?.split(";")[0] ?? "";
        assert.notEqual(fresh, cookie);
        cookie = fresh;
      },
    );
    await t.test(
      "logout clears the cookie and revokes it server-side",
      async () => {
        const response = await auth("logout", undefined, cookie);
        assert.equal(response.status, 200);
        assert.match(response.headers.get("set-cookie") ?? "", /Max-Age=0/i);
        assert.equal((await panel(cookie)).status, 307);
      },
    );
    await t.test("an expired cookie does not unlock the panel", async () => {
      const response = await auth("login", { email, password });
      assert.equal(response.status, 200);
      cookie = response.headers.get("set-cookie")?.split(";")[0] ?? "";
      await prisma.session.update({
        where: { tokenHash: tokenDigest(cookie.split("=")[1]) },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      assert.equal((await panel(cookie)).status, 307);
    });
  } finally {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  }
});
