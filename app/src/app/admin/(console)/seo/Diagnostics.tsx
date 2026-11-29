import Link from "next/link";
import { adminDb } from "@/data/admin/dbServer";
import { listDiagnostics, diagnosticDetail } from "@/data/seo/diagnostics";
import type { AdminSession } from "@/lib/auth/types";
import { resolveSiteUrl } from "@/config/env";
import { logger } from "@/lib/logger";
import { SECTIONS } from "@/seo/model";
import { diagnosticEnvironment, OUTCOME_LABELS, SOURCE_LABELS } from "@/seo/diagnostics/import";
import { publicReportUrl } from "@/seo/diagnostics/report";
import { DiagnosticImportForm } from "./DiagnosticImportForm";
import styles from "../../admin.module.css";
import view from "./diagnostics.module.css";

const stamp = (date: Date) => date.toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) + " KST";
const safeLink = (value: string, origin: string) => { try { return publicReportUrl(value, origin); } catch { return undefined; } };
export async function Diagnostics({ admin, params }: { admin: AdminSession; params: Record<string, string | string[] | undefined> }) {
  const scope = { origin: resolveSiteUrl(process.env).url.origin, environment: diagnosticEnvironment(process.env) };
  const source = typeof params.source === "string" && Object.hasOwn(SOURCE_LABELS, params.source) ? params.source : "all";
  const id = typeof params.run === "string" ? params.run : "";
  let data: Awaited<ReturnType<typeof listDiagnostics>>;
  let detail: Awaited<ReturnType<typeof diagnosticDetail>>;
  try {
    const db = adminDb();
    [data, detail] = await Promise.all([listDiagnostics(db, admin, scope, Number(params.page ?? 1), source), id ? diagnosticDetail(db, admin, scope, id) : null]);
  } catch {
    logger.warn("seo.diagnostic.read", { outcome: "failed" });
    return <><h1 className={styles.h1}>SEO 기술 진단</h1><p role="alert" className={styles.alert}>진단 저장소를 읽지 못했습니다. DB 연결과 진단 마이그레이션 적용 여부를 확인해 주세요.</p><Link href="/admin/seo/overview">SEO 종합 대시보드</Link></>;
  }
  const pageHref = (page: number) => `/admin/seo/diagnostics?${new URLSearchParams({ source, page: String(page) })}`;
  return <div className={view.page}>
    <h1 className={styles.h1}>SEO 기술 진단</h1>
    <nav className={styles.row} aria-label="SEO 메뉴">{Object.entries(SECTIONS).map(([key, label]) => <Link className={styles.rowLink} key={key} href={`/admin/seo/${key}`} aria-current={key === "diagnostics" ? "page" : undefined}>{label}</Link>)}</nav>
    <p className={styles.note}>현재 사이트: {scope.origin} · 저장 환경: {scope.environment}. 가져온 파일의 관찰 기록입니다. 검색 순위·색인 성공이나 실제 사용자 Core Web Vitals를 의미하지 않습니다.</p>
    <section className={styles.panel}><h2 className={styles.h2}>보고서 가져오기</h2><DiagnosticImportForm /></section>
    <p className={styles.note}>전체 검사 범위: 미확인. 이 파일에는 실행 전체의 생략·실패 범위가 없습니다. 부분 검사나 통과 결과만으로 기존 일지를 해결 처리하지 않습니다. 검사 실행·일지 연결은 다음 단계입니다.</p>
    {id && !detail && <p role="alert" className={styles.alert}>이 사이트·환경에서 해당 보고서를 찾을 수 없습니다.</p>}
    {detail && <section className={styles.panel} aria-label="보고서 상세">
      <h2 className={styles.h2}>보고서 상세</h2>
      <p><a href={safeLink(detail.run.targetUrl, scope.origin)}>{detail.run.targetUrl}</a></p>
      <p>{detail.run.toolId} · {SOURCE_LABELS[detail.run.source] ?? "출처 미확인"} · 규칙 버전 {detail.run.ruleSetVersion ?? "미기재"}</p>
      <p className={styles.note}>검사 {stamp(detail.run.checkedAt)} · 수신 {stamp(detail.run.receivedAt)}<br />실행 ID: {detail.run.runId} · 전체 범위 미확인</p>
      {detail.checks.map(check => <article className={styles.panel} key={check.id}>
        <h3>{check.ruleId} · {OUTCOME_LABELS[check.outcome as keyof typeof OUTCOME_LABELS] ?? "미확인"}</h3>
        <p>{check.summary}</p><a href={safeLink(check.evidenceUrl, scope.origin)}>근거 URL</a>
        <p className={styles.note}>같은 도구·출처·URL·규칙의 최초 관찰 {stamp(check.firstSeen)} · 최근 관찰 {stamp(check.lastSeen)}. 위 결과는 선택한 실행 시점의 관찰입니다.</p>
      </article>)}
    </section>}
    <h2 className={styles.h2}>저장된 보고서</h2>
    <form method="get" className={styles.filters}><label className={styles.filterItem}>관찰 출처<select name="source" className={styles.select} defaultValue={source}><option value="all">전체</option>{Object.entries(SOURCE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label><button className={styles.smallButton}>조회</button></form>
    <p className={styles.note}>총 {data.total}개 · {data.page}페이지 · 최근 수신 순서</p>
    {!data.items.length && <p>저장된 보고서가 없습니다. 검사 결과 파일을 가져오면 여기에 표시됩니다.</p>}
    {data.items.map(run => <article className={styles.panel} key={run.id}>
      <h3><Link href={`${pageHref(data.page)}&run=${run.id}`}>{run.targetUrl}</Link></h3>
      <p>{run.toolId} · {SOURCE_LABELS[run.source] ?? "출처 미확인"} · 검사 {run.checkCount}개</p>
      <p className={styles.note}>검사 {stamp(run.checkedAt)} · 수신 {stamp(run.receivedAt)}</p>
    </article>)}
    <nav className={styles.row} aria-label="보고서 페이지">{data.page > 1 && <Link href={pageHref(data.page - 1)}>이전</Link>}{data.page * data.pageSize < data.total && <Link href={pageHref(data.page + 1)}>다음</Link>}</nav>
  </div>;
}
