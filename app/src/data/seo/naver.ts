import { eq, sql } from "drizzle-orm";
import { seoNaverChecks } from "@/db/schema";
import type { AdminDb } from "@/data/admin/db";
import type { AdminSession } from "@/lib/auth/types";
import { AppError } from "@/lib/errors";
import { cleanNaver, type NaverInput } from "@/seo/naver";
import type { DiagnosticScope } from "./diagnostics";
const key = (scope: DiagnosticScope) => `${scope.environment}:${new URL(scope.origin).origin}`;
export async function readNaver(db: AdminDb, admin: AdminSession, scope: DiagnosticScope) {
  void admin;
  return (await db.select().from(seoNaverChecks).where(eq(seoNaverChecks.scope, key(scope))).limit(1))[0] ?? null;
}
export async function saveNaver(db: AdminDb, admin: AdminSession, scope: DiagnosticScope, input: NaverInput, version: number) {
  const clean = cleanNaver(input);
  if (!Number.isSafeInteger(version) || version < 0) throw new AppError("validation", "버전을 확인해 주세요.");
  const result = await db.execute(sql`with saved as (
    insert into seo_naver_checks (scope,observed_on,registration,sitemap,collection,performance,note,updated_by)
    select ${key(scope)},${clean.observedOn}::date,${clean.registration},${clean.sitemap},${clean.collection},${clean.performance},${clean.note},${admin.userId}
    where ${version}=0 or exists (select 1 from seo_naver_checks where scope=${key(scope)})
    on conflict (scope) do update set observed_on=excluded.observed_on,registration=excluded.registration,sitemap=excluded.sitemap,collection=excluded.collection,
      performance=excluded.performance,note=excluded.note,updated_by=excluded.updated_by,updated_at=now(),version=seo_naver_checks.version+1 where seo_naver_checks.version=${version}
    returning scope
  ), logged as (insert into audit_log(actor_id,action,target_type,target_id,meta)
    select ${admin.userId},'seo.naver.check','seo_naver',scope,'{}'::jsonb from saved returning id)
  select count(*)::int as saved from logged`) as { rows: { saved: number }[] };
  if (!result.rows[0]?.saved) throw new AppError("validation", "다른 곳에서 먼저 수정했습니다. 새로고침 후 다시 확인해 주세요.");
}
