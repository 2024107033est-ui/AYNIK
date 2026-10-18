-- CreateTable
CREATE TABLE "RewardCampaign" (
    "id" UUID NOT NULL,
    "surveyId" UUID NOT NULL,
    "kind" VARCHAR(8) NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "terms" VARCHAR(2000) NOT NULL,
    "slots" INTEGER NOT NULL,
    "amountMinor" INTEGER,
    "currency" VARCHAR(3) NOT NULL,
    "drawAt" TIMESTAMP(3),
    "deliveryAt" TIMESTAMP(3) NOT NULL,
    "drawnAt" TIMESTAMP(3),

    CONSTRAINT "RewardCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RewardEntry" (
    "id" UUID NOT NULL,
    "campaignId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "state" VARCHAR(16) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RewardEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RewardEvent" (
    "id" UUID NOT NULL,
    "entryId" UUID NOT NULL,
    "action" VARCHAR(16) NOT NULL,
    "note" VARCHAR(500) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RewardEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RewardCampaign_surveyId_key" ON "RewardCampaign"("surveyId");

-- CreateIndex
CREATE INDEX "RewardEntry_userId_createdAt_idx" ON "RewardEntry"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "RewardEntry_campaignId_userId_key" ON "RewardEntry"("campaignId", "userId");

-- AddForeignKey
ALTER TABLE "RewardCampaign" ADD CONSTRAINT "RewardCampaign_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "Survey"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RewardEntry" ADD CONSTRAINT "RewardEntry_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "RewardCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RewardEntry" ADD CONSTRAINT "RewardEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RewardEvent" ADD CONSTRAINT "RewardEvent_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "RewardEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RewardCampaign" ADD CONSTRAINT "RewardCampaign_valid" CHECK ("slots" BETWEEN 1 AND 10000 AND "currency" IN ('PEN','USD','EUR') AND (("kind"='FIXED' AND "amountMinor" > 0 AND "drawAt" IS NULL) OR ("kind"='DRAW' AND "amountMinor" IS NULL AND "drawAt" IS NOT NULL AND "drawAt" < "deliveryAt")));
ALTER TABLE "RewardEntry" ADD CONSTRAINT "RewardEntry_state" CHECK ("state" IN ('WAITING','SELECTED','NOT_SELECTED','DELIVERED','CONFIRMED','DISPUTED'));
