import { createHash } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { seoDiagnosticJobs as jobs } from "@/db/schema";
import type { AdminDb } from "@/data/admin/db";
import type { AdminSession } from "@/lib/auth/types";
import { AppError } from "@/lib/errors";
import { type DiagnosticScope, importServiceDiagnostics } from "./diagnostics";
import { SERVICE_LIMIT, type ServiceRequest } from "@/seo/diagnostics/service";
import { parseDiagnosticImport } from "@/seo/diagnostics/import";
const where = (scope: DiagnosticScope) => and(eq(jobs.site,new URL(scope.origin).origin),eq(jobs.environment,scope.environment));
export async function listAutomation(db: AdminDb, admin: AdminSession, scope: DiagnosticScope) {
  void admin;
  return db.select().from(jobs).where(where(scope)).orderBy(desc(jobs.startedAt)).limit(12);
}
export async function receiveAutomation(db: AdminDb, scope: DiagnosticScope, input: ServiceRequest) {
  const site = new URL(scope.origin).origin;
  const [current] = await db.select().from(jobs).where(and(where(scope),eq(jobs.executionId,input.executionId))).limit(1);
  if (input.operation === "start") {
    if (current) return { status: current.status, duplicate: true, reports: current.reports };
    // A partial unique index enforces one active job even when requests race.
    const result = await db.execute(sql`with expired as (
      update seo_diagnostic_jobs set status='failed',finished_at=now(),error_code='interrupted'
      where site=${site} and environment=${scope.environment} and status='running' and started_at<=now()-interval '30 minutes' returning id),
      saved as (insert into seo_diagnostic_jobs(site,environment,execution_id,trigger)
        select ${site},${scope.environment},${input.executionId},${input.trigger} from (select count(*) from expired) dependency
        where (select count(*) from seo_diagnostic_jobs where site=${site} and environment=${scope.environment} and started_at >= now()-interval '24 hours') < ${SERVICE_LIMIT.maxDaily}
        and (select count(*) from seo_diagnostic_runs where site=${site} and environment=${scope.environment}) < ${SERVICE_LIMIT.maxStoredReports}
        and not exists(select 1 from seo_diagnostic_jobs where site=${site} and environment=${scope.environment} and status='running' and started_at > now()-interval '30 minutes')
        on conflict do nothing returning id)
      select count(*)::int as created from saved`) as { rows: { created: number }[] };
    if (!result.rows[0]?.created) throw new AppError("validation", "다른 검사 실행 중이거나 하루 실행 한도에 도달했습니다.");
    return { status: "running", duplicate: false, reports: 0 };
  }
  if (!current || current.trigger !== input.trigger) throw new AppError("validation", "시작 기록이 일치하지 않습니다.");
  const json = JSON.stringify(input.reports ?? []);
  const reports = input.reports?.length ? parseDiagnosticImport(json,site) : [];
  const permitted = new Set(["site-seo-discovery","site-seo-server-html","lighthouse-lab-public"]);
  if (reports.some(r => r.schemaVersion !== 2 || !permitted.has(r.toolId) || !r.analysis?.coverage || new Date(r.checkedAt).getTime() < current.startedAt.getTime()-300_000)) throw new AppError("validation", "자동 검사 보고서의 출처·시각·범위를 확인해 주세요.");
  const digest = createHash("sha256").update(JSON.stringify({ reports, error: input.errorCode ?? null })).digest("hex");
  if (current.digest) {
    if (current.digest !== digest) throw new AppError("validation", "완료된 실행에 다른 결과를 덮어쓸 수 없습니다.");
    if (current.finishedAt) return { status: current.status, duplicate: true, reports: current.reports };
  }
  if (current.status !== "running" || Date.now()-current.startedAt.getTime() > SERVICE_LIMIT.leaseMinutes*60*1000) throw new AppError("validation", "자동 검사 수신 기한이 지났습니다.");
  const [claimed] = await db.update(jobs).set({ digest }).where(and(eq(jobs.id,current.id),eq(jobs.status,"running"),sql`${jobs.digest} is null or ${jobs.digest}=${digest}`)).returning({ id: jobs.id });
  if (!claimed) throw new AppError("validation", "다른 결과가 먼저 수신되었습니다.");
  const hasBoth = reports.some(r => r.toolId === "site-seo-discovery") && reports.some(r => r.toolId === "lighthouse-lab-public");
  const status = !reports.length ? "failed" : input.errorCode || !hasBoth || reports.some(r => r.analysis?.coverage?.status !== "complete") ? "partial" : "complete";
  if (reports.length) await importServiceDiagnostics(db,json,scope);
  // Retrying after a response loss reuses the report run IDs and cannot duplicate observations.
  const [saved] = await db.update(jobs).set({ status, finishedAt: new Date(), digest, reports: reports.length, errorCode: input.errorCode ?? null }).where(and(eq(jobs.id,current.id),sql`${jobs.digest} is null or ${jobs.digest}=${digest}`)).returning({ id: jobs.id });
  if (!saved) throw new AppError("validation", "다른 결과가 먼저 수신되었습니다.");
  return { status, duplicate: false, reports: reports.length };
}
export async function monthlyDiagnosticSummary(db: AdminDb, scope: DiagnosticScope) {
  // Previous calendar month in KST. Only aggregate counts leave this endpoint.
  const result = await db.execute(sql`with period as (select date_trunc('month',now() at time zone 'Asia/Seoul') as ending),
    dates as (select (ending-interval '1 month') at time zone 'Asia/Seoul' as start, ending at time zone 'Asia/Seoul' as ending from period)
    select to_char(d.start at time zone 'Asia/Seoul','YYYY-MM-DD') as start,to_char(d.ending at time zone 'Asia/Seoul','YYYY-MM-DD') as "endExclusive",
    (select count(*)::int from seo_diagnostic_jobs j where j.site=${scope.origin} and j.environment=${scope.environment} and j.started_at>=d.start and j.started_at<d.ending) as jobs,
    (select count(*)::int from seo_diagnostic_runs r where r.site=${scope.origin} and r.environment=${scope.environment} and r.checked_at>=d.start and r.checked_at<d.ending) as reports,
    (select count(*)::int from seo_finding_observations o join seo_diagnostic_runs r on r.id=o.run_id where r.site=${scope.origin} and r.environment=${scope.environment} and r.checked_at>=d.start and r.checked_at<d.ending and o.outcome in ('warn','fail')) as "problemObservations"
    from dates d`) as { rows: { start: string; endExclusive: string; jobs: number; reports: number; problemObservations: number }[] };
  return result.rows[0]!;
}
