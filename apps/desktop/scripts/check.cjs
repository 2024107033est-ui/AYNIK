const { execFileSync } = require("node:child_process");
const { readdirSync } = require("node:fs");
const { join } = require("node:path");
for (const file of readdirSync(join(__dirname, "../src"))) {
  if (/\.(cjs|js)$/.test(file))
    execFileSync(
      process.execPath,
      ["--check", join(__dirname, "../src", file)],
      { stdio: "inherit" },
    );
}
console.log("Desktop JavaScript syntax: OK");
