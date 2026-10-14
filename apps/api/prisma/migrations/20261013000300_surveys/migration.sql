ALTER TABLE "Survey" ADD COLUMN "ownerId" UUID, ADD COLUMN "version" INTEGER NOT NULL DEFAULT 1;
CREATE INDEX "Survey_ownerId_createdAt_idx" ON "Survey"("ownerId", "createdAt");
ALTER TABLE "Survey" ADD CONSTRAINT "Survey_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TYPE "QuestionType" AS ENUM ('TEXT', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE');
CREATE TABLE "Question" (
  "id" UUID NOT NULL,
  "surveyId" UUID NOT NULL,
  "title" VARCHAR(300) NOT NULL,
  "type" "QuestionType" NOT NULL,
  "required" BOOLEAN NOT NULL DEFAULT true,
  "options" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "position" INTEGER NOT NULL,
  CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Question_surveyId_position_key" ON "Question"("surveyId", "position");
ALTER TABLE "Question" ADD CONSTRAINT "Question_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "Survey"("id") ON DELETE CASCADE ON UPDATE CASCADE;
