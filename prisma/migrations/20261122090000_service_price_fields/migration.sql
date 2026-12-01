ALTER TABLE "Service"
  ADD COLUMN "priceFrom" INTEGER,
  ADD COLUMN "priceStatus" "PriceStatus" NOT NULL DEFAULT 'PROPOSED',
  ADD COLUMN "priceNote" VARCHAR(300);
