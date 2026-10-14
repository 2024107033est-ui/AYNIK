const fs = require("fs");
const crypto = require("crypto");
const files = [".env", "apps/api/.env", "apps/web/.env.local"];
if (files.some((f) => fs.existsSync(f)))
  throw new Error(
    "Existing environment detected; preserve it and configure manually.",
  );
const password = crypto.randomBytes(32).toString("hex");
fs.writeFileSync(
  ".env",
  "POSTGRES_USER=aynik\nPOSTGRES_DB=aynik\nPOSTGRES_PASSWORD=" +
    password +
    "\nPOSTGRES_PORT=55432\n",
);
fs.writeFileSync(
  "apps/api/.env",
  "DATABASE_URL=postgresql://aynik:" +
    password +
    "@127.0.0.1:55432/aynik?schema=public\nPORT=3001\nCORS_ORIGIN=http://localhost:3000\n",
);
fs.writeFileSync(
  "apps/web/.env.local",
  "API_URL=http://localhost:3001/api\nSESSION_COOKIE_SECURE=false\n",
);
console.log("Local environment created. Credentials were not printed.");
