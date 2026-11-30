import Link from "next/link";
import { adminDb } from "@/data/admin/dbServer";
import { listDiagnostics, diagnosticDetail } from "@/data/seo/diagnostics";
import type { AdminSession } from "@/lib/auth/types";
import { resolveSiteUrl } from "@/config/env";
import { logger } from "@/lib/logger";
import { SECTIONS } from "@/seo/model";
import { diagnosticEnvironment, SOURCE_LABELS } from "@/seo/diagnostics/import";
import { findingContexts, type FindingContext } from "@/data/seo/findingJournal";
import { readSeo } from "@/data/seo/store";
import { PageAnalysis } from "./PageAnalysis";
import { AutomationStatus } from "./AutomationStatus";
import { DiagnosticImportForm } from "./DiagnosticImportForm";
import styles from "../../admin.module.css";
import view from "./diagnostics.module.css";

const stamp = (date: Date) => date.toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) + " KST";
export async function Diagnostics({ admin, params }: { admin: AdminSession; params: Record<string, string | string[] | undefined> }) {
  const scope = { origin: resolveSiteUrl(process.env).url.origin, environment: diagnosticEnvironment(process.env) };
  const source = typeof params.source === "string" && Object.hasOwn(SOURCE_LABELS, params.source) ? params.source : "all";
  const id = typeof params.run === "string" ? params.run : "";
  let data: Awaited<ReturnType<typeof listDiagnostics>>;
  let detail: Awaited<ReturnType<typeof diagnosticDetail>>;
  let contexts: FindingContext[] = [];
  let candidates: { id: string; title: string }[] = [];
  try {
    const db = adminDb();
    [data, detail] = await Promise.all([listDiagnostics(db, admin, scope, Number(params.page ?? 1), source), id ? diagnosticDetail(db, admin, scope, id) : null]);
    if (detail) {
      contexts = await findingContexts(db, admin, scope, detail.checks.map(c => c.fingerprint));
      candidates = (await readSeo(db, admin, ["none"])).journal.filter(j => j.url === detail!.run.targetUrl && j.status !== "resolved").map(j => ({ id: j.id, title: j.title }));
    }
  } catch {
    logger.warn("seo.diagnostic.read", { outcome: "failed" });
    return <><h1 className={styles.h1}>SEO 기술 진단</h1><p role="alert" className={styles.alert}>진단 저장소를 읽지 못했습니다. DB 연결과 진단 마이그레이션 적용 여부를 확인해 주세요.</p><Link href="/admin/seo/overview">SEO 종합 대시보드</Link></>;
  }
  const pageHref = (page: number) => `/admin/seo/diagnostics?${new URLSearchParams({ source, page: String(page) })}`;
  const automation = await AutomationStatus({ admin });
  return <div className={view.page}>
    <h1 className={styles.h1}>SEO 기술 진단</h1>
    <nav className={styles.row} aria-label="SEO 메뉴">{Object.entries(SECTIONS).map(([key, label]) => <Link className={styles.rowLink} key={key} href={`/admin/seo/${key}`} aria-current={key === "diagnostics" ? "page" : undefined}>{label}</Link>)}</nav>
    <p className={styles.note}>현재 사이트: {scope.origin} · 저장 환경: {scope.environment}. 가져온 파일의 관찰 기록입니다. 검색 순위·색인 성공이나 실제 사용자 Core Web Vitals를 의미하지 않습니다.</p>
    <details className={styles.panel}><summary>보고서 파일 가져오기</summary><DiagnosticImportForm /></details>
    {automation}
    <p className={styles.note}>보고서를 선택하면 항목별 현재 값·근거·개선 방법과 일지를 확인할 수 있습니다. 전체 검사 범위: 미확인인 이전 보고서와 부분 검사는 해결 근거로 쓰지 않습니다.</p>
    {id && !detail && <p role="alert" className={styles.alert}>이 사이트·환경에서 해당 보고서를 찾을 수 없습니다.</p>}
    {detail && <PageAnalysis detail={detail} origin={scope.origin} contexts={contexts} candidates={candidates} filter={typeof params.outcome === "string" && ["pass", "warn", "fail", "unknown"].includes(params.outcome) ? params.outcome : "all"} />}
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
