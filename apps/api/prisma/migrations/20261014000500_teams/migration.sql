CREATE TYPE "TeamRole" AS ENUM ('VIEWER', 'EDITOR');
CREATE TABLE "Team" (
 "id" UUID NOT NULL, "name" VARCHAR(80) NOT NULL, "ownerId" UUID NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "inviteHash" CHAR(64), "inviteExpiresAt" TIMESTAMP(3), "inviteRole" "TeamRole" NOT NULL DEFAULT 'VIEWER',
 CONSTRAINT "Team_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Team_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "TeamMember" (
 "teamId" UUID NOT NULL, "userId" UUID NOT NULL, "role" "TeamRole" NOT NULL DEFAULT 'VIEWER',
 "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("teamId", "userId"),
 CONSTRAINT "TeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "TeamMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Team_inviteHash_key" ON "Team"("inviteHash");
CREATE INDEX "Team_ownerId_idx" ON "Team"("ownerId");
CREATE INDEX "TeamMember_userId_idx" ON "TeamMember"("userId");
ALTER TABLE "Survey" ADD COLUMN "teamId" UUID;
ALTER TABLE "Survey" ADD CONSTRAINT "Survey_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Survey_teamId_idx" ON "Survey"("teamId");
