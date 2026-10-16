// Runs the real app with an isolated, disposable test profile. Requires the local web server.
const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
const profile = path.join(__dirname, "../test-output/profile-" + Date.now());
require("node:fs").mkdirSync(profile, { recursive: true });
app.setPath("userData", profile);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitFor(check) {
  for (let i = 0; i < 100; i++) {
    const value = await check();
    if (value) return value;
    await pause(200);
  }
  throw new Error("Timed out waiting for desktop UI");
}
require("../src/main.cjs");
app.whenReady().then(async () => {
  try {
    const setup = await waitFor(() =>
      BrowserWindow.getAllWindows().find((w) =>
        w.webContents.getURL().startsWith("file:"),
      ),
    );
    await waitFor(async () =>
      setup.webContents.executeJavaScript(
        'Boolean(window.aynikConnection && document.getElementById("server"))',
      ),
    );
    await pause(300);
    assert.equal(
      await setup.webContents.executeJavaScript("typeof require"),
      "undefined",
    );
    await fs.writeFile(
      path.join(__dirname, "../test-output/connection.png"),
      (await setup.webContents.capturePage()).toPNG(),
    );
    const invalid = await setup.webContents.executeJavaScript(
      'window.aynikConnection.connect("http://untrusted.example.org")',
    );
    assert.equal(invalid.ok, false);
    assert.match(invalid.message, /HTTPS/);
    // Exercise the actual connection form.
    await setup.webContents.executeJavaScript(
      'document.getElementById("server").value = "http://localhost:3000"; document.getElementById("connection-form").requestSubmit(); undefined;',
    );
    const remote = await waitFor(() =>
      BrowserWindow.getAllWindows().find((w) =>
        w.webContents.getURL().startsWith("http://localhost:3000"),
      ),
    );
    await waitFor(async () =>
      remote.webContents.executeJavaScript(
        'document.readyState === "complete" && document.body.innerText.includes("AYNIK")',
      ),
    );
    await waitFor(
      () =>
        !BrowserWindow.getAllWindows().some((w) =>
          w.webContents.getURL().startsWith("file:"),
        ),
    );
    assert.equal(
      await remote.webContents.executeJavaScript("typeof require"),
      "undefined",
    );
    assert.equal(
      await remote.webContents.executeJavaScript(
        "typeof window.aynikConnection",
      ),
      "undefined",
    );
    const prefs = remote.webContents.getLastWebPreferences();
    assert.equal(prefs.sandbox, true);
    assert.equal(prefs.contextIsolation, true);
    assert.equal(prefs.nodeIntegration, false);
    // Browser navigation must stay inside the selected origin.
    await remote.webContents.executeJavaScript(
      'location.href = "/ingresar"; undefined;',
    );
    await waitFor(
      () =>
        remote.webContents.getURL().endsWith("/ingresar") &&
        !remote.webContents.isLoading(),
    );
    assert.ok(
      (
        await remote.webContents.executeJavaScript("document.body.innerText")
      ).includes("Ingresar"),
    );
    await remote.webContents.executeJavaScript(
      'location.href = "http://untrusted.example.org"; undefined;',
    );
    await pause(300);
    assert.ok(remote.webContents.getURL().startsWith("http://localhost:3000"));
    await fs.writeFile(
      path.join(__dirname, "../test-output/desktop.png"),
      (await remote.webContents.capturePage()).toPNG(),
    );
    const saved = JSON.parse(
      await fs.readFile(path.join(profile, "connection.json"), "utf8"),
    );
    assert.equal(saved.url, "http://localhost:3000");
    console.log(
      "Desktop smoke: connection UI, URL validation, origin isolation, navigation and configuration passed.",
    );
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
});
