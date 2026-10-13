CREATE TYPE "SurveyStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED');
CREATE TABLE "Survey" ("id" UUID NOT NULL, "title" VARCHAR(200) NOT NULL, "description" TEXT, "status" "SurveyStatus" NOT NULL DEFAULT 'DRAFT', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Survey_pkey" PRIMARY KEY ("id"));
CREATE INDEX "Survey_status_createdAt_idx" ON "Survey"("status", "createdAt");
