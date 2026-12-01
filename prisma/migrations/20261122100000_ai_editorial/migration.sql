-- AI Editorial Studio. Chỉ thêm bảng/cột mới, không sửa hay xoá dữ liệu có sẵn.

ALTER TABLE "BlogPost" ADD COLUMN "coverAlt" VARCHAR(200), ADD COLUMN "canonicalUrl" VARCHAR(500);

CREATE TYPE "EditorialMode" AS ENUM ('TOPIC', 'OUTLINE', 'REWRITE', 'EXPAND', 'IMPROVE', 'SEO', 'REFERENCES');
CREATE TYPE "RevisionSource" AS ENUM ('MANUAL', 'AUTOSAVE', 'AI_DRAFT', 'AI_EDIT', 'RESTORE', 'IMPORT');
CREATE TYPE "AiJobKind" AS ENUM ('RESEARCH', 'OUTLINE', 'DRAFT', 'SECTION', 'REVIEW', 'SEO', 'IMAGE_CONCEPTS', 'IMAGE', 'ASSIST');
CREATE TYPE "AiJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

CREATE TABLE "EditorialSession" (
  "id" TEXT NOT NULL,
  "mode" "EditorialMode" NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "postId" TEXT,
  "postSyncedAt" TIMESTAMP(3),
  "brief" JSONB NOT NULL,
  "research" JSONB,
  "outline" JSONB,
  "outlineApprovedAt" TIMESTAMP(3),
  "content" JSONB NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "meta" JSONB,
  "review" JSONB,
  "seo" JSONB,
  "media" JSONB,
  "coverUrl" VARCHAR(500),
  "coverAlt" VARCHAR(200),
  "archivedAt" TIMESTAMP(3),
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EditorialSession_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EditorialSession_postId_key" ON "EditorialSession"("postId");
CREATE INDEX "EditorialSession_createdById_updatedAt_idx" ON "EditorialSession"("createdById", "updatedAt");
CREATE INDEX "EditorialSession_updatedAt_idx" ON "EditorialSession"("updatedAt");
ALTER TABLE "EditorialSession" ADD CONSTRAINT "EditorialSession_postId_fkey" FOREIGN KEY ("postId") REFERENCES "BlogPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EditorialSession" ADD CONSTRAINT "EditorialSession_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "EditorialRevision" (
  "id" TEXT NOT NULL,
  "sessionId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "content" JSONB NOT NULL,
  "source" "RevisionSource" NOT NULL,
  "note" VARCHAR(200),
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EditorialRevision_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EditorialRevision_sessionId_version_key" ON "EditorialRevision"("sessionId", "version");
CREATE INDEX "EditorialRevision_sessionId_createdAt_idx" ON "EditorialRevision"("sessionId", "createdAt");
ALTER TABLE "EditorialRevision" ADD CONSTRAINT "EditorialRevision_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "EditorialSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EditorialRevision" ADD CONSTRAINT "EditorialRevision_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "AiJob" (
  "id" TEXT NOT NULL,
  "kind" "AiJobKind" NOT NULL,
  "status" "AiJobStatus" NOT NULL DEFAULT 'QUEUED',
  "sessionId" TEXT,
  "userId" TEXT,
  "idempotencyKey" VARCHAR(80) NOT NULL,
  "inputHash" VARCHAR(64) NOT NULL,
  "input" JSONB NOT NULL,
  "result" JSONB,
  "progress" INTEGER NOT NULL DEFAULT 0,
  "stage" VARCHAR(160),
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL DEFAULT 3,
  "errorCode" VARCHAR(40),
  "errorMessage" VARCHAR(500),
  "cancelRequestedAt" TIMESTAMP(3),
  "runAfter" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lockedAt" TIMESTAMP(3),
  "lockedBy" VARCHAR(80),
  "startedAt" TIMESTAMP(3),
  "finishedAt" TIMESTAMP(3),
  "provider" VARCHAR(20),
  "model" VARCHAR(80),
  "costUsd" DECIMAL(12,6),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AiJob_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AiJob_idempotencyKey_key" ON "AiJob"("idempotencyKey");
CREATE INDEX "AiJob_status_runAfter_idx" ON "AiJob"("status", "runAfter");
CREATE INDEX "AiJob_sessionId_createdAt_idx" ON "AiJob"("sessionId", "createdAt");
CREATE INDEX "AiJob_userId_createdAt_idx" ON "AiJob"("userId", "createdAt");
CREATE INDEX "AiJob_inputHash_status_idx" ON "AiJob"("inputHash", "status");
ALTER TABLE "AiJob" ADD CONSTRAINT "AiJob_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "EditorialSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AiJob" ADD CONSTRAINT "AiJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "AiUsage" (
  "id" TEXT NOT NULL,
  "jobId" TEXT,
  "userId" TEXT,
  "task" VARCHAR(30) NOT NULL,
  "provider" VARCHAR(20) NOT NULL,
  "model" VARCHAR(80) NOT NULL,
  "inputTokens" INTEGER NOT NULL DEFAULT 0,
  "cachedInputTokens" INTEGER NOT NULL DEFAULT 0,
  "outputTokens" INTEGER NOT NULL DEFAULT 0,
  "webSearches" INTEGER NOT NULL DEFAULT 0,
  "images" INTEGER NOT NULL DEFAULT 0,
  "costUsd" DECIMAL(12,6),
  "ok" BOOLEAN NOT NULL DEFAULT true,
  "durationMs" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AiUsage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AiUsage_createdAt_idx" ON "AiUsage"("createdAt");
CREATE INDEX "AiUsage_userId_createdAt_idx" ON "AiUsage"("userId", "createdAt");
ALTER TABLE "AiUsage" ADD CONSTRAINT "AiUsage_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "AiJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AiUsage" ADD CONSTRAINT "AiUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
