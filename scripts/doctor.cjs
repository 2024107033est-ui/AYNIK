const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const dockerPath =
  "C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe";
const docker =
  process.platform === "win32" && fs.existsSync(dockerPath)
    ? dockerPath
    : "docker";
(async () => {
  let failed = false;
  console.log(`Node ${process.version}`);
  for (const file of [".env", "apps/api/.env", "apps/web/.env.local"]) {
    const found = fs.existsSync(path.join(root, file));
    console.log(`${found ? "OK" : "MISSING"} ${file}`);
    if (!found) failed = true;
  }
  const compose = spawnSync(docker, ["compose", "ps", "--format", "json"], {
    cwd: root,
    windowsHide: true,
    encoding: "utf8",
  });
  if (compose.status !== 0) {
    console.log("Docker Compose is unavailable or not running.");
    failed = true;
  } else {
    const raw = compose.stdout.trim();
    const containers = raw.startsWith("[")
      ? JSON.parse(raw)
      : raw
          .split("\n")
          .filter(Boolean)
          .map((line) => JSON.parse(line));
    for (const name of ["postgres", "mailpit"]) {
      const found = containers.find((c) => c.Service === name);
      console.log(
        `${name}: ${found?.State ?? "not started"} (${found?.Health ?? "unknown"})`,
      );
      if (!found || found.State !== "running" || found.Health !== "healthy")
        failed = true;
    }
  }
  for (const [name, url] of [
    ["Frontend", "http://localhost:3000/"],
    ["API and PostgreSQL", "http://localhost:3001/api/ready"],
    ["Local mailbox", "http://localhost:8025/readyz"],
  ]) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
      console.log(`${name}: HTTP ${r.status}`);
      if (!r.ok) failed = true;
    } catch {
      console.log(`${name}: not reachable`);
      failed = true;
    }
  }
  process.exitCode = failed ? 1 : 0;
})().catch(() => {
  console.error(
    "Diagnostics could not complete. Check Docker and local services.",
  );
  process.exitCode = 1;
});
