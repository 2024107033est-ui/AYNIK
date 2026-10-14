import { test } from "node:test";
import assert from "node:assert/strict";
import { isSameOrigin, sessionCookieOptions } from "../lib/auth-policy";

test("cookie-writing routes reject missing, malformed or foreign origins", () => {
  const url = "http://localhost:3000/api/auth/login";
  assert.equal(
    isSameOrigin(
      new Request(url, { headers: { origin: "http://localhost:3000" } }),
    ),
    true,
  );
  for (const origin of [
    "https://evil.example",
    "http://localhost:3001",
    "null",
  ]) {
    assert.equal(
      isSameOrigin(new Request(url, { headers: { origin } })),
      false,
    );
  }
  assert.equal(isSameOrigin(new Request(url)), false);
});
test("sessions use private, scoped, expiring cookies with HTTPS enabled by default in the handler", () => {
  const expiresAt = new Date(Date.now() + 1000).toISOString();
  const options = sessionCookieOptions(expiresAt, true);
  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, "lax");
  assert.equal(options.path, "/");
  assert.equal(options.expires.toISOString(), expiresAt);
});
