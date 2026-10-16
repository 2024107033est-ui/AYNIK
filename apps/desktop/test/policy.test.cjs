const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  serverUrl,
  sameServer,
  externalHttps,
  partitionFor,
  csvDownload,
  remotePreferences,
} = require("../src/policy.cjs");
test("server accepts HTTPS and loopback development only, with a root URL", () => {
  assert.equal(
    serverUrl(" https://AYNIK.example.org/ "),
    "https://aynik.example.org",
  );
  for (const url of [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://[::1]:3000",
  ])
    assert.equal(serverUrl(url), url);
  for (const url of [
    "http://example.org",
    "http://localhost.evil.org",
    "file:///C:/Windows",
    "javascript:alert(1)",
    "https://u:p@example.org",
    "https://example.org/panel",
    "https://example.org/?secret=x",
    "https://example.org/#token",
    "",
    null,
  ])
    assert.throws(() => serverUrl(url));
});
test("navigation and session isolation are based on the exact origin", () => {
  const origin = "https://aynik.example.org";
  assert.ok(sameServer(origin + "/panel", origin));
  for (const target of [
    "https://aynik.example.org.evil.test",
    "http://aynik.example.org",
    "https://aynik.example.org:444",
    "https://u@aynik.example.org",
    "file:///etc/passwd",
  ])
    assert.equal(sameServer(target, origin), false);
  assert.equal(partitionFor(origin), partitionFor(origin + "/"));
  assert.notEqual(
    partitionFor(origin),
    partitionFor("https://other.example.org"),
  );
});
test("external navigation excludes executable protocols and credentials", () => {
  assert.ok(externalHttps("https://example.org/help"));
  for (const url of [
    "file:///C:/test.exe",
    "mailto:x@example.org",
    "javascript:alert(1)",
    "http://example.org",
    "https://u:p@example.org",
  ])
    assert.equal(externalHttps(url), false);
});
test("download permits only authorized-origin CSV summaries without redirect escapes", () => {
  const origin = "https://aynik.example.org";
  assert.ok(
    csvDownload(
      [origin + "/api/surveys/id/export"],
      origin,
      "aynik-abcd-1234.csv",
      "text/csv",
    ),
  );
  assert.equal(
    csvDownload(
      [origin + "/export", "https://evil.test/file"],
      origin,
      "aynik-abcd.csv",
      "text/csv",
    ),
    false,
  );
  assert.equal(
    csvDownload([origin + "/export"], origin, "../../file.exe", "text/csv"),
    false,
  );
  assert.equal(
    csvDownload(
      [origin + "/export"],
      origin,
      "aynik-abcd.csv",
      "application/octet-stream",
    ),
    false,
  );
});
test("remote pages have no native bridge, Node, webviews or disabled browser security", () => {
  assert.equal(remotePreferences.nodeIntegration, false);
  assert.equal(remotePreferences.contextIsolation, true);
  assert.equal(remotePreferences.sandbox, true);
  assert.equal(remotePreferences.webSecurity, true);
  assert.equal(remotePreferences.webviewTag, false);
  assert.equal(remotePreferences.preload, undefined);
});
