import { createHash, randomUUID } from "node:crypto";
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { AdminDb } from "@/data/admin/db";
import type { AdminSession } from "@/lib/auth/types";
import { AppError } from "@/lib/errors";
import { seoDiagnosticRuns as runs, seoFindingObservations as observations, seoFindings as findings } from "@/db/schema";
import { parseDiagnosticImport, type DiagnosticEnvironment } from "@/seo/diagnostics/import";
import { diagnosticPublicScope } from "./publicScope";

export interface DiagnosticScope { origin: string; environment: DiagnosticEnvironment }
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const scopeWhere = (scope: DiagnosticScope) => and(eq(runs.site, new URL(scope.origin).origin), eq(runs.environment, scope.environment));

/** One parameterized PostgreSQL statement = one atomic transaction, including audit.
 * Neon HTTP does not support interactive transactions. Do not split these writes. */
export async function importDiagnostics(db: AdminDb, admin: AdminSession, json: string, scope: DiagnosticScope, now = new Date()) {
  return storeReports(db, admin.userId, json, scope, now);
}
/** Only called after the dedicated service credential has been checked. Not an admin session. */
export async function importServiceDiagnostics(db: AdminDb, json: string, scope: DiagnosticScope, now = new Date()) {
  return storeReports(db, "service:seo-diagnostics", json, scope, now);
}
async function storeReports(db: AdminDb, actorId: string, json: string, scope: DiagnosticScope, now: Date) {
  const site = new URL(scope.origin).origin;
  const reports = parseDiagnosticImport(json, site, now);
  const allowed = await diagnosticPublicScope(db, site, now);
  if (reports.some(r => !allowed.has(r.targetUrl) || r.checks.some(c => !allowed.has(c.evidenceUrl)))) {
    throw new AppError("validation", "현재 공개 목록에 없는 URL이 포함되어 있습니다. 발행 상태와 사이트 주소를 확인해 주세요. 아무것도 저장하지 않았습니다.");
  }
  const batchId = randomUUID();
  const input = reports.map(report => ({
    id: randomUUID(), digest: hash(report), tool: report.toolId, run: report.runId, target: report.targetUrl,
    source: report.source ?? "unspecified", version: report.ruleSetVersion ?? null, checked: report.checkedAt,
    analysis: report.analysis ?? null, coverage: report.analysis?.coverage?.status ?? "unknown",
    checks: report.checks.map(check => ({ ...check,
      fingerprint: hash([site, scope.environment, report.toolId, report.source ?? "unspecified", report.targetUrl, check.ruleId]),
    })),
  }));
  try {
    const result = await db.execute(sql`
      with input as (select * from jsonb_to_recordset(${JSON.stringify(input)}::jsonb)
        as x(id uuid, digest text, tool text, run text, target text, source text, version text, checked timestamptz, checks jsonb, analysis jsonb, coverage text)),
      saved_runs as (
        insert into seo_diagnostic_runs (id,batch_id,site,environment,tool_id,run_id,digest,target_url,source,rule_set_version,checked_at,received_by,check_count,analysis,coverage)
        select id,${batchId}::uuid,${site},${scope.environment},tool,run,digest,target,source,version,checked,${actorId},jsonb_array_length(checks),analysis,coverage from input order by tool,run
        on conflict (site,environment,tool_id,run_id) do update set digest =
          case when seo_diagnostic_runs.digest = excluded.digest then seo_diagnostic_runs.digest else null end
        returning id
      ), new_checks as (
        select i.*, c.value as item from input i join saved_runs r on r.id=i.id cross join lateral jsonb_array_elements(i.checks) c
      ), saved_findings as (
        insert into seo_findings (fingerprint,site,environment,target_url,rule_id,source,tool_id,first_seen,last_seen)
        select item->>'fingerprint',${site},${scope.environment},target,item->>'ruleId',source,tool,min(checked),max(checked)
        from new_checks group by item->>'fingerprint',target,item->>'ruleId',source,tool order by item->>'fingerprint'
        on conflict (fingerprint) do update set
          first_seen=least(seo_findings.first_seen,excluded.first_seen), last_seen=greatest(seo_findings.last_seen,excluded.last_seen)
        returning fingerprint
      ), saved_observations as (
        insert into seo_finding_observations (run_id,fingerprint,rule_id,outcome,summary,evidence_url)
        select n.id,n.item->>'fingerprint',n.item->>'ruleId',n.item->>'outcome',n.item->>'summary',n.item->>'evidenceUrl'
        from new_checks n join saved_findings f on f.fingerprint=n.item->>'fingerprint' returning id
      ), saved_audit as (
        insert into audit_log (actor_id,action,target_type,target_id,meta)
        select ${actorId},'seo.diagnostic.import','seo_diagnostic_batch',${batchId},
          jsonb_build_object('reports',count(distinct id),'checks',count(*)) from new_checks having count(*)>0 returning id
      ) select (select count(*)::int from input i join saved_runs r on r.id=i.id) as imported,
        (select count(*)::int from saved_observations) as checks, (select count(*)::int from saved_audit) as audits
    `) as { rows: { imported: number; checks: number; audits: number }[] };
    const imported = result.rows[0]!.imported;
    return { batchId, imported, duplicates: reports.length - imported, checks: result.rows[0]!.checks };
  } catch (error) {
    // Driver errors contain SQL/parameters. Never send or log their message/cause.
    const cause = (error as { cause?: { code?: string; column?: string } }).cause ?? error as { code?: string; column?: string };
    if (cause.code === "23502" && cause.column === "digest") throw new AppError("validation", "같은 실행 ID에 다른 내용이 이미 저장되어 있습니다. 새 검사에는 새 실행 ID를 사용해 주세요. 이번 파일은 저장하지 않았습니다.");
    throw new AppError("external", "진단을 저장하지 못했습니다. 연결과 마이그레이션 상태를 확인한 뒤 같은 파일로 다시 시도해 주세요.");
  }
}

export const DIAGNOSTIC_PAGE_SIZE = 20;
export async function listDiagnostics(db: AdminDb, admin: AdminSession, scope: DiagnosticScope, page = 1, source = "all") {
  void admin;
  const safePage = Number.isSafeInteger(page) ? Math.max(1, Math.min(page, 1000)) : 1;
  const where = and(scopeWhere(scope), ["server-html", "rendered-dom", "lighthouse-lab", "unspecified"].includes(source) ? eq(runs.source, source) : undefined);
  const [total, items] = await Promise.all([
    db.select({ value: count() }).from(runs).where(where),
    db.select().from(runs).where(where).orderBy(desc(runs.receivedAt), desc(runs.id)).limit(DIAGNOSTIC_PAGE_SIZE).offset((safePage - 1) * DIAGNOSTIC_PAGE_SIZE),
  ]);
  return { items, total: total[0]?.value ?? 0, page: safePage, pageSize: DIAGNOSTIC_PAGE_SIZE };
}
export async function diagnosticDetail(db: AdminDb, admin: AdminSession, scope: DiagnosticScope, id: string) {
  void admin;
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return null;
  const [run] = await db.select().from(runs).where(and(scopeWhere(scope), eq(runs.id, id))).limit(1);
  if (!run) return null;
  const rows = await db.select({ observation: observations, firstSeen: findings.firstSeen, lastSeen: findings.lastSeen }).from(observations)
    .innerJoin(findings, eq(findings.fingerprint, observations.fingerprint)).where(eq(observations.runId, id)).orderBy(observations.ruleId).limit(100);
  const checks = rows.map(row => ({ ...row.observation, firstSeen: row.firstSeen, lastSeen: row.lastSeen }));
  return { run, checks };
}
