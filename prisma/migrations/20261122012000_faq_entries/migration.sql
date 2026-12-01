CREATE TABLE "FaqEntry" (
  "id" TEXT NOT NULL,
  "key" VARCHAR(80) NOT NULL,
  "question" VARCHAR(200) NOT NULL,
  "answer" TEXT NOT NULL,
  "isPublished" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FaqEntry_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "FaqEntry_key_key" ON "FaqEntry"("key");
CREATE INDEX "FaqEntry_isPublished_sortOrder_idx" ON "FaqEntry"("isPublished", "sortOrder");
