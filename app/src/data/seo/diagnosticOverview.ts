import { sql } from "drizzle-orm";
import type { AdminDb } from "@/data/admin/db";
import type { AdminSession } from "@/lib/auth/types";
import type { DiagnosticScope } from "./diagnostics";
export interface OpenDiagnostic { fingerprint: string; ruleId: string; outcome: string; url: string; runId: string; checkedAt: string; journalId: string | null; journalStatus: string | null }
export async function diagnosticOverview(db: AdminDb, admin: AdminSession, scope: DiagnosticScope) {
  void admin;
  const site = new URL(scope.origin).origin;
  const result = await db.execute(sql`with latest as (
    select distinct on(f.fingerprint) f.fingerprint,f.rule_id as "ruleId",f.target_url as url,o.outcome,r.id as "runId",r.checked_at as "checkedAt",l.journal_id as "journalId",j.status as "journalStatus"
    from seo_findings f join seo_finding_observations o on o.fingerprint=f.fingerprint join seo_diagnostic_runs r on r.id=o.run_id
    left join seo_finding_journal_links l on l.fingerprint=f.fingerprint left join seo_journal j on j.id=l.journal_id and j.deleted_at is null
    where f.site=${site} and f.environment=${scope.environment} order by f.fingerprint,r.checked_at desc,o.id desc
  ) select * from latest where outcome in ('warn','fail') order by "checkedAt" desc,fingerprint limit 200`) as { rows: OpenDiagnostic[] };
  const status = await db.execute(sql`select max(checked_at) as "checkedAt",max(received_at) as "receivedAt",count(distinct target_url)::int as pages,
    count(*) filter(where checked_at >= now()-interval '30 days')::int as "recentReports"
    from seo_diagnostic_runs where site=${site} and environment=${scope.environment}`) as { rows: { checkedAt: string | null; receivedAt: string | null; pages: number; recentReports: number }[] };
  return { issues: result.rows, ...status.rows[0]! };
}
