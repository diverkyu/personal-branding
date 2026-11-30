import { createHash } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { AdminDb } from "@/data/admin/db";
import type { AdminSession } from "@/lib/auth/types";
import { seoFindingJournalLinks as links, seoJournal as journal } from "@/db/schema";
import { AppError } from "@/lib/errors";
import { isUuid } from "@/data/admin/inquiryQuery";
import type { DiagnosticScope } from "./diagnostics";
import { ruleInfo } from "@/seo/diagnostics/catalog";
export interface ObservationHistory { id: string; outcome: string; checkedAt: string; version: string | null; coverage: string; runId: string; summary: string }
export interface FindingContext { fingerprint: string; journalId: string | null; journalStatus: string | null; journalDeleted: boolean; history: ObservationHistory[] }
export async function findingContexts(db: AdminDb, admin: AdminSession, scope: DiagnosticScope, fingerprints: string[]) {
  void admin;
  if (!fingerprints.length) return [];
  if (fingerprints.length > 100 || fingerprints.some(f => !/^[a-f0-9]{64}$/.test(f))) throw new AppError("validation", "진단 식별자를 확인해 주세요.");
  const result = await db.execute(sql`select f.fingerprint,l.journal_id as "journalId",j.status as "journalStatus",(j.deleted_at is not null) as "journalDeleted",
    coalesce((select jsonb_agg(h order by h."checkedAt" desc,h.id desc) from (
      select o.id,o.outcome,r.checked_at as "checkedAt",r.rule_set_version as version,r.coverage,r.id as "runId",o.summary
      from seo_finding_observations o join seo_diagnostic_runs r on r.id=o.run_id where o.fingerprint=f.fingerprint
      order by r.checked_at desc,o.id desc limit 12
    ) h),'[]'::jsonb) as history
    from seo_findings f left join seo_finding_journal_links l on l.fingerprint=f.fingerprint left join seo_journal j on j.id=l.journal_id
    where f.site=${new URL(scope.origin).origin} and f.environment=${scope.environment} and f.fingerprint in (${sql.join(fingerprints.map(f => sql`${f}`), sql`,`)})`) as { rows: FindingContext[] };
  return result.rows;
}
export async function linkFinding(db: AdminDb, admin: AdminSession, scope: DiagnosticScope, observationId: string, existingId = "") {
  if (!isUuid(observationId) || (existingId && !isUuid(existingId))) throw new AppError("validation", "관찰 또는 일지를 확인해 주세요.");
  const found = await db.execute(sql`select o.fingerprint,o.outcome,o.summary,f.rule_id,f.target_url,r.checked_at
    from seo_finding_observations o join seo_findings f on f.fingerprint=o.fingerprint join seo_diagnostic_runs r on r.id=o.run_id
    where o.id=${observationId}::uuid and f.site=${new URL(scope.origin).origin} and f.environment=${scope.environment}`) as { rows: { fingerprint: string; outcome: string; summary: string; rule_id: string; target_url: string; checked_at: string | Date }[] };
  const item = found.rows[0];
  if (!item || !["warn", "fail"].includes(item.outcome)) throw new AppError("validation", "문제 또는 개선 권장 관찰을 선택해 주세요.");
  const [linked] = await db.select().from(links).where(eq(links.fingerprint, item.fingerprint));
  if (linked) return { journalId: linked.journalId, created: false };
  if (existingId) {
    const [row] = await db.select().from(journal).where(and(eq(journal.id, existingId), isNull(journal.deletedAt)));
    if (!row || row.url !== item.target_url || row.status === "resolved") throw new AppError("validation", "같은 URL의 해결 전 일지만 연결할 수 있습니다.");
  }
  // Stable ID plus DB uniqueness prevents duplicate journals during simultaneous clicks.
  const digest = createHash("sha256").update(`seo-journal:${item.fingerprint}`).digest("hex");
  const id = existingId || `${digest.slice(0,8)}-${digest.slice(8,12)}-${digest.slice(12,16)}-${digest.slice(16,20)}-${digest.slice(20,32)}`;
  try {
    const result = await db.execute(sql`with created as (
      insert into seo_journal(id,title,engine,url,observed_on,note,updated_by)
      select ${id}::uuid,${ruleInfo(item.rule_id).label},'technical',${item.target_url},${new Date(item.checked_at).toISOString().slice(0,10)}::date,'',${admin.userId}
      where ${!existingId} on conflict(id) do nothing returning id
    ), linked as (
      insert into seo_finding_journal_links(fingerprint,journal_id,observation_id,linked_by)
      select ${item.fingerprint},${id}::uuid,${observationId}::uuid,${admin.userId} from (select count(*) from created) dependency
      on conflict(fingerprint) do update set journal_id=case when seo_finding_journal_links.journal_id=excluded.journal_id then seo_finding_journal_links.journal_id else null end
      returning journal_id
    ), logged as (insert into audit_log(actor_id,action,target_type,target_id,meta)
      select ${admin.userId},'seo.finding.link','seo_journal',journal_id::text,'{}'::jsonb from linked returning id)
    select journal_id as "journalId" from linked`) as { rows: { journalId: string }[] };
    return { journalId: result.rows[0]!.journalId, created: !existingId };
  } catch { throw new AppError("validation", "연결을 저장하지 못했습니다. 같은 문제가 이미 연결됐는지 새로고침해 확인해 주세요."); }
}

/** Fail closed: unknown, missing, partial, changed rules or old imports cannot resolve a journal. */
export async function assertLinkedResolution(db: AdminDb, id: string, url: string, resolve: boolean, environment: string, origin: string) {
  const result = await db.execute(sql`select f.target_url as url,f.environment,f.site,origin_run.rule_set_version as version,origin_run.checked_at as observed,
    latest.outcome,latest.rule_set_version as "latestVersion",latest.checked_at as "latestAt",latest.coverage,
    (select max(r2.checked_at) from seo_finding_observations o2 join seo_diagnostic_runs r2 on r2.id=o2.run_id where o2.fingerprint=f.fingerprint and o2.outcome in ('fail','warn')) as "lastProblem",
    (select count(*)::int from seo_finding_observations o3 join seo_diagnostic_runs r3 on r3.id=o3.run_id where o3.fingerprint=f.fingerprint and r3.checked_at=latest.checked_at) as ties
    from seo_finding_journal_links l join seo_findings f on f.fingerprint=l.fingerprint
    join seo_finding_observations first_o on first_o.id=l.observation_id join seo_diagnostic_runs origin_run on origin_run.id=first_o.run_id
    left join lateral (select o.outcome,r.rule_set_version,r.checked_at,r.coverage from seo_finding_observations o join seo_diagnostic_runs r on r.id=o.run_id
      where o.fingerprint=f.fingerprint order by r.checked_at desc,o.id desc limit 1) latest on true where l.journal_id=${id}::uuid`) as { rows: { url: string; environment: string; site: string; version: string | null; observed: string; outcome: string; latestVersion: string | null; latestAt: string; coverage: string; lastProblem: string; ties: number }[] };
  for (const row of result.rows) {
    if (row.url !== url || row.site !== new URL(origin).origin || row.environment !== environment) throw new AppError("validation", "연결된 진단의 대상 URL과 환경을 변경할 수 없습니다.");
    if (resolve && (row.outcome !== "pass" || row.coverage !== "complete" || !row.version || row.version !== row.latestVersion || row.ties !== 1 || new Date(row.latestAt) <= new Date(row.lastProblem))) throw new AppError("validation", "같은 URL·규칙·버전의 완전한 최신 재검사 통과가 필요합니다. 미확인·부분 검사로 해결 처리할 수 없습니다.");
  }
}
