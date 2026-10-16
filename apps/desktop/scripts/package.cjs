const path = require("node:path");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const electronDist = path.dirname(require("electron"));
const builderPackage = require.resolve("electron-builder/package.json");
const builder = require(builderPackage);
const cli = path.resolve(
  path.dirname(builderPackage),
  builder.bin["electron-builder"],
);

// NSIS cannot open long pnpm paths on Windows. Copy the pinned builder's
// templates to a short local cache; do not modify installed dependencies.
if (process.platform === "win32") {
  const builderRequire = createRequire(builderPackage);
  const paths = builderRequire("app-builder-lib/out/util/pathManager");
  const original = paths.getTemplatePath("");
  const target = path.resolve(__dirname, "../build-cache/templates");
  fs.cpSync(original, target, { recursive: true });
  paths.getTemplatePath = (file) => path.join(target, file);
}
const args = [
  "--win",
  "nsis",
  "--x64",
  "--config.electronDist=" + electronDist,
];
if (process.argv.includes("--dir")) args.push("--dir");
process.argv = [process.execPath, cli, ...args];
require(cli);
