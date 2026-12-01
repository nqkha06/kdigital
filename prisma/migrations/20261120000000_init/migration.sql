-- CreateEnum
CREATE TYPE "LeadType" AS ENUM ('QUOTE', 'CONTACT');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'QUOTED', 'WON', 'LOST', 'SPAM');

-- CreateTable
CREATE TABLE "QuoteRequest" (
    "id" TEXT NOT NULL,
    "type" "LeadType" NOT NULL DEFAULT 'QUOTE',
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "fullName" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(30),
    "company" VARCHAR(160),
    "websiteType" VARCHAR(40),
    "features" TEXT[],
    "timeline" VARCHAR(40),
    "budget" VARCHAR(40),
    "packageId" VARCHAR(40),
    "message" TEXT,
    "estimate" JSONB,
    "sourcePath" VARCHAR(255),
    "ipHash" VARCHAR(64),
    "userAgent" VARCHAR(400),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuoteRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrafficInquiry" (
    "id" TEXT NOT NULL,
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "fullName" VARCHAR(120) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(30),
    "websiteUrl" VARCHAR(255) NOT NULL,
    "goal" VARCHAR(40) NOT NULL,
    "monthlyVolume" VARCHAR(40),
    "packageId" VARCHAR(40),
    "message" TEXT,
    "sourcePath" VARCHAR(255),
    "ipHash" VARCHAR(64),
    "userAgent" VARCHAR(400),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrafficInquiry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuoteRequest_status_createdAt_idx" ON "QuoteRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "QuoteRequest_type_createdAt_idx" ON "QuoteRequest"("type", "createdAt");

-- CreateIndex
CREATE INDEX "QuoteRequest_email_idx" ON "QuoteRequest"("email");

-- CreateIndex
CREATE INDEX "TrafficInquiry_status_createdAt_idx" ON "TrafficInquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "TrafficInquiry_email_idx" ON "TrafficInquiry"("email");
