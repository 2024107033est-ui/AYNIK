-- Additive migration: preserves all existing surveys and responses.
ALTER TYPE "QuestionType" ADD VALUE 'SHORT_TEXT';
ALTER TYPE "QuestionType" ADD VALUE 'NUMBER';
ALTER TYPE "QuestionType" ADD VALUE 'DATE';
ALTER TYPE "QuestionType" ADD VALUE 'RATING';
ALTER TYPE "QuestionType" ADD VALUE 'NPS';
ALTER TYPE "QuestionType" ADD VALUE 'SATISFACTION';
ALTER TABLE "Survey" ADD COLUMN "participationMode" VARCHAR(10) NOT NULL DEFAULT 'ACCOUNT', ADD COLUMN "closesAt" TIMESTAMP(3), ADD COLUMN "maxResponses" INTEGER;
ALTER TABLE "Survey" ADD CONSTRAINT "Survey_mode_check" CHECK ("participationMode" IN ('ACCOUNT','PUBLIC')), ADD CONSTRAINT "Survey_capacity_check" CHECK ("maxResponses" > 0);
ALTER TABLE "Question" ADD COLUMN "minSelections" INTEGER, ADD COLUMN "maxSelections" INTEGER;
ALTER TABLE "Response" ALTER COLUMN "respondentId" DROP NOT NULL, ADD COLUMN "guestHash" CHAR(64);
CREATE UNIQUE INDEX "Response_surveyId_guestHash_key" ON "Response"("surveyId", "guestHash");
ALTER TABLE "Response" ADD CONSTRAINT "Response_participant_check" CHECK (("respondentId" IS NOT NULL) <> ("guestHash" IS NOT NULL));
