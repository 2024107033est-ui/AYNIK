import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { hashPassword, verifyPassword } from "../src/auth/password";

test("password hashes use unique salts, verify correctly and do not contain plaintext", async () => {
  const password = randomBytes(24).toString("base64url");
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.ok(!first.includes(password));
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword(password + "wrong", first), false);
});
test("missing or malformed hashes never authenticate", async () => {
  assert.equal(await verifyPassword("test password", null), false);
  assert.equal(await verifyPassword("test password", "broken"), false);
});
