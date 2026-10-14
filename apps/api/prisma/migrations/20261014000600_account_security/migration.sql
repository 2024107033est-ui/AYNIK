ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);
CREATE TYPE "AccountTokenKind" AS ENUM ('VERIFY','RESET');
CREATE TABLE "AccountToken" (
 "id" UUID NOT NULL, "userId" UUID NOT NULL, "kind" "AccountTokenKind" NOT NULL,
 "tokenHash" CHAR(64) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "expiresAt" TIMESTAMP(3) NOT NULL, "usedAt" TIMESTAMP(3),
 CONSTRAINT "AccountToken_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "AccountToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AccountToken_tokenHash_key" ON "AccountToken"("tokenHash");
CREATE UNIQUE INDEX "AccountToken_userId_kind_key" ON "AccountToken"("userId","kind");
CREATE INDEX "AccountToken_expiresAt_idx" ON "AccountToken"("expiresAt");
