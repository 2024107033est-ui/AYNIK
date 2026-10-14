import { test } from "node:test";
import assert from "node:assert/strict";
import { mailConfig } from "../src/auth/mail.service";
test("mail configuration keeps local capture separate and requires TLS and credentials for external delivery", () => {
  const local = mailConfig({});
  assert.equal(local.transport.host, "127.0.0.1");
  assert.equal(local.transport.port, 1025);
  assert.throws(() => mailConfig({ NODE_ENV: "production" }));
  assert.throws(() => mailConfig({ MAIL_MODE: "typo" }));
  const smtp = {
    MAIL_MODE: "smtp",
    WEB_ORIGIN: "https://aynik.example",
    SMTP_HOST: "smtp.example",
    SMTP_USER: "fixture",
    SMTP_PASSWORD: "fixture",
  };
  assert.equal(mailConfig(smtp).transport.requireTLS, true);
  assert.throws(() =>
    mailConfig({ ...smtp, WEB_ORIGIN: "http://aynik.example" }),
  );
  assert.throws(() => mailConfig({ ...smtp, SMTP_PASSWORD: "" }));
  assert.throws(() =>
    mailConfig({ ...smtp, WEB_ORIGIN: "https://user:password@aynik.example" }),
  );
});
