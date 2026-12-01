import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { logger } from "./logger";

/** Ghi nhật ký thao tác quản trị. Lỗi ghi log không làm hỏng thao tác chính. */
export async function audit(entry: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipHash?: string | null;
}) {
  try {
    await db.auditLog.create({
      data: {
        actorId: entry.actorId,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        metadata: entry.metadata as Prisma.InputJsonValue | undefined,
        ipHash: entry.ipHash ?? null,
      },
    });
  } catch (error) {
    logger.error("audit.failed", { action: entry.action, error });
  }
}
