import "server-only";
import { asc, isNull } from "drizzle-orm";
import { CONTENT_TYPES } from "@/content/types";
import type { AdminDb } from "@/data/admin/db";
import { contents } from "@/db/schema";
import type { AdminSession } from "@/lib/auth/types";
import { diagnosticPublicScope } from "./publicScope";

export interface StrategyContentOption {
  id: string;
  title: string;
  path: string;
  typeLabel: string;
}

/** Match the site's actual public list, including articles whose scheduled time has passed. */
export async function listStrategyPublicContent(db: AdminDb, admin: AdminSession, origin: string, now = new Date()) {
  void admin;
  const [publicUrls, rows] = await Promise.all([
    diagnosticPublicScope(db, origin, now),
    db.select({ id: contents.id, slug: contents.slug, type: contents.type, title: contents.title }).from(contents)
      .where(isNull(contents.deletedAt)).orderBy(asc(contents.title), asc(contents.id)),
  ]);
  const result: StrategyContentOption[] = [];
  for (const row of rows) {
    const type = CONTENT_TYPES[row.type];
    if (!type) continue;
    const path = row.type === "travel" ? "/freediving/travel/" + row.slug : type.publicPath?.(row.slug);
    if (!path || !publicUrls.has(new URL(path, origin).href)) continue;
    result.push({ id: row.id, title: row.title, path, typeLabel: type.label });
  }
  return result;
}
