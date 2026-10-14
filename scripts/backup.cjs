const fs = require("node:fs");
const fsp = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawn } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const directory = path.join(root, "backups");
const windowsDocker =
  "C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe";
const docker =
  process.platform === "win32" && fs.existsSync(windowsDocker)
    ? windowsDocker
    : "docker";
function run(script, args = [], input, output) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      docker,
      ["compose", "exec", "-T", "postgres", "sh", "-c", script, "--", ...args],
      {
        cwd: root,
        windowsHide: true,
        stdio: [input ? "pipe" : "ignore", "pipe", "pipe"],
      },
    );
    let result = "",
      error = "";
    child.on("error", reject);
    child.stderr.on("data", (chunk) => {
      error += chunk.toString().slice(0, 4000 - error.length);
    });
    if (output) child.stdout.pipe(output);
    else
      child.stdout.on("data", (chunk) => {
        result += chunk.toString();
      });
    if (input) {
      input.on("error", reject);
      child.stdin.on("error", () => {});
      input.pipe(child.stdin);
    }
    child.on("close", async (code) => {
      if (code !== 0)
        return reject(
          new Error(error || `PostgreSQL operation failed (${code}).`),
        );
      if (output) {
        if (output.writableFinished) resolve(result);
        else {
          output.once("finish", () => resolve(result));
          output.once("error", reject);
        }
      } else resolve(result);
    });
    if (output)
      output.once("error", (error) => {
        child.kill();
        reject(error);
      });
  });
}
async function verify(file) {
  const actual = await fsp.realpath(file);
  const safeRoot = await fsp.realpath(directory);
  if (
    !actual.startsWith(safeRoot + path.sep) ||
    path.extname(actual) !== ".dump"
  )
    throw new Error("Choose a .dump inside the project backups directory.");
  const database = `aynik_verify_${crypto.randomBytes(8).toString("hex")}`;
  if (!/^aynik_verify_[a-f0-9]{16}$/.test(database))
    throw new Error("Invalid verification database.");
  let created = false;
  try {
    await run('createdb -U "$POSTGRES_USER" "$1"', [database]);
    created = true;
    await run(
      'pg_restore --exit-on-error --no-owner --no-privileges -U "$POSTGRES_USER" -d "$1"',
      [database],
      fs.createReadStream(actual),
    );
    const count = await run(
      'psql -U "$POSTGRES_USER" -d "$1" -v ON_ERROR_STOP=1 -Atc "$2"',
      [
        database,
        "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'",
      ],
    );
    if (Number(count.trim()) < 10)
      throw new Error("The backup does not contain the expected AYNIK schema.");
    await run('psql -U "$POSTGRES_USER" -d "$1" -v ON_ERROR_STOP=1 -Atc "$2"', [
      database,
      'SELECT "id" FROM "User" LIMIT 0; SELECT "id" FROM "Survey" LIMIT 0; SELECT "tokenHash" FROM "AccountToken" LIMIT 0;',
    ]);
    console.log(
      "Backup restored successfully in an isolated temporary database.",
    );
  } finally {
    if (created) await run('dropdb -U "$POSTGRES_USER" "$1"', [database]);
  }
}
(async () => {
  await fsp.mkdir(directory, { recursive: true });
  if (process.argv[2] === "--verify") {
    if (!process.argv[3])
      throw new Error("Usage: pnpm db:backup:verify backups/FILE.dump");
    await verify(path.resolve(root, process.argv[3]));
    return;
  }
  if (process.argv.length > 2) throw new Error("Unknown backup arguments.");
  const name = `aynik-${new Date().toISOString().replace(/[:.]/g, "-")}-${crypto.randomBytes(3).toString("hex")}.dump`;
  const file = path.join(directory, name);
  const output = fs.createWriteStream(file, { flags: "wx", mode: 0o600 });
  try {
    await run(
      'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-privileges',
      [],
      undefined,
      output,
    );
  } catch (error) {
    output.destroy();
    await fsp.rm(file, { force: true });
    throw error;
  }
  await verify(file);
  console.log(`Local backup: backups/${name}`);
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
