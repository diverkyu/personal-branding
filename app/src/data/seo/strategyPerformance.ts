import "server-only";
import { and, desc, eq, gt, lte, sql } from "drizzle-orm";
import type { AdminDb } from "@/data/admin/db";
import { auditLog } from "@/db/schema";
import type { PublicChange } from "@/seo/strategy/performance";

interface ContentDates {
  id: string;
  status: string;
  publishAt: Date | null;
  publishedAt: Date | null;
}

/** A scheduled page can already be public before the scheduler records its success. */
export async function readStrategyPublicChange(db: AdminDb, content: ContentDates, plannedAt: Date, now: Date): Promise<PublicChange | null> {
  const published = content.status === "published" ? content.publishedAt : content.status === "scheduled" ? content.publishAt : null;
  if (!published || published > now) return null;
  const [latest, prior] = await db.select({ at: auditLog.at }).from(auditLog)
    .where(and(
      eq(auditLog.targetType, "content"), eq(auditLog.targetId, content.id), gt(auditLog.at, published), lte(auditLog.at, now),
      sql`(${auditLog.action} in ('content.publish_draft','content.recruit_status') or
        (${auditLog.action} = 'content.save' and ${auditLog.meta}->>'draft' = 'false'))`,
    )).orderBy(desc(auditLog.at), desc(auditLog.id)).limit(2);
  if (latest && latest.at >= plannedAt) return { kind: "updated", at: latest.at, previous: prior?.at ?? published };
  return published >= plannedAt ? { kind: "published", at: published, previous: null } : null;
}
