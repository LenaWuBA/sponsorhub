-- CreateEnum
CREATE TYPE "SponsorshipLevel" AS ENUM ('PLATINUM', 'GOLD', 'SILVER', 'BRONZE');

-- CreateEnum
CREATE TYPE "AgreementStatus" AS ENUM ('DRAFT', 'ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BenefitCategory" AS ENUM ('EVENT_ACCESS', 'THOUGHT_LEADERSHIP', 'BRAND_VISIBILITY', 'TALENT_ENGAGEMENT', 'COMMUNITY_ENGAGEMENT');

-- CreateEnum
CREATE TYPE "BenefitUnitType" AS ENUM ('TICKET', 'SEAT', 'SESSION', 'PLACEMENT', 'POST', 'BOOTH', 'EVENT');

-- CreateTable
CREATE TABLE "Sponsor" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "website" TEXT,
    "contactName" TEXT,
    "contactEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sponsor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agreement" (
    "id" TEXT NOT NULL,
    "sponsorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "level" "SponsorshipLevel" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "status" "AgreementStatus" NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Agreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Benefit" (
    "id" TEXT NOT NULL,
    "agreementId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "BenefitCategory" NOT NULL,
    "unitType" "BenefitUnitType" NOT NULL,
    "committedUnits" INTEGER NOT NULL,
    "dueDate" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Benefit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Fulfillment" (
    "id" TEXT NOT NULL,
    "benefitId" TEXT NOT NULL,
    "deliveredUnits" INTEGER NOT NULL,
    "deliveryDate" DATE NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Fulfillment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Sponsor_name_key" ON "Sponsor"("name");

-- CreateIndex
CREATE INDEX "Agreement_sponsorId_idx" ON "Agreement"("sponsorId");

-- CreateIndex
CREATE INDEX "Agreement_status_idx" ON "Agreement"("status");

-- CreateIndex
CREATE INDEX "Agreement_startDate_endDate_idx" ON "Agreement"("startDate", "endDate");

-- CreateIndex
CREATE INDEX "Benefit_agreementId_idx" ON "Benefit"("agreementId");

-- CreateIndex
CREATE INDEX "Benefit_dueDate_idx" ON "Benefit"("dueDate");

-- CreateIndex
CREATE INDEX "Fulfillment_benefitId_idx" ON "Fulfillment"("benefitId");

-- CreateIndex
CREATE INDEX "Fulfillment_deliveryDate_idx" ON "Fulfillment"("deliveryDate");

-- AddForeignKey
ALTER TABLE "Agreement" ADD CONSTRAINT "Agreement_sponsorId_fkey" FOREIGN KEY ("sponsorId") REFERENCES "Sponsor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Benefit" ADD CONSTRAINT "Benefit_agreementId_fkey" FOREIGN KEY ("agreementId") REFERENCES "Agreement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Fulfillment" ADD CONSTRAINT "Fulfillment_benefitId_fkey" FOREIGN KEY ("benefitId") REFERENCES "Benefit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECK constraints: simple database-level invariants (business rules of last resort).
-- Application-level rules (over-delivery, committed-unit reduction) are enforced
-- transactionally in the service layer with row locks.
ALTER TABLE "Agreement" ADD CONSTRAINT "chk_agreement_amount_nonnegative" CHECK ("amount" >= 0);
ALTER TABLE "Agreement" ADD CONSTRAINT "chk_agreement_dates_ordered" CHECK ("startDate" <= "endDate");
ALTER TABLE "Benefit" ADD CONSTRAINT "chk_benefit_committed_positive" CHECK ("committedUnits" > 0);
ALTER TABLE "Fulfillment" ADD CONSTRAINT "chk_fulfillment_delivered_positive" CHECK ("deliveredUnits" > 0);
