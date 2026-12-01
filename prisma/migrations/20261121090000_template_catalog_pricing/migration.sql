CREATE TYPE "PriceStatus" AS ENUM ('PROPOSED', 'APPROVED');
CREATE TYPE "FeaturePriceType" AS ENUM ('FIXED', 'FROM', 'QUOTE');

ALTER TABLE "Template"
  ADD COLUMN "code" VARCHAR(24),
  ADD COLUMN "priceStatus" "PriceStatus" NOT NULL DEFAULT 'PROPOSED',
  ADD COLUMN "customizationScope" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "deliveryNotes" TEXT,
  ADD COLUMN "sourceProductRef" VARCHAR(80);
CREATE UNIQUE INDEX "Template_code_key" ON "Template"("code");

ALTER TABLE "QuoteRequest" ADD COLUMN "templateId" TEXT;
CREATE INDEX "QuoteRequest_templateId_idx" ON "QuoteRequest"("templateId");
ALTER TABLE "QuoteRequest" ADD CONSTRAINT "QuoteRequest_templateId_fkey"
  FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "OptionalFeature" (
  "id" TEXT NOT NULL,
  "key" VARCHAR(40) NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "description" VARCHAR(300) NOT NULL,
  "priceType" "FeaturePriceType" NOT NULL DEFAULT 'QUOTE',
  "price" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "OptionalFeature_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "OptionalFeature_key_key" ON "OptionalFeature"("key");
CREATE INDEX "OptionalFeature_isActive_sortOrder_idx" ON "OptionalFeature"("isActive", "sortOrder");
