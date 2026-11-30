import Link from "next/link";
import { diagnosticOverview } from "@/data/seo/diagnosticOverview";
import { adminDb } from "@/data/admin/dbServer";
import { resolveSiteUrl } from "@/config/env";
import { diagnosticEnvironment } from "@/seo/diagnostics/import";
import { priority, ruleInfo } from "@/seo/diagnostics/catalog";
import type { AdminSession } from "@/lib/auth/types";
import { logger } from "@/lib/logger";
import styles from "../../admin.module.css";
export async function DiagnosticOverview({ admin }: { admin: AdminSession }) {
  const scope = { origin: resolveSiteUrl(process.env).url.origin, environment: diagnosticEnvironment(process.env) };
  let data: Awaited<ReturnType<typeof diagnosticOverview>>;
  try { data = await diagnosticOverview(adminDb(), admin, scope); }
  catch { logger.warn("seo.diagnostic.overview", { outcome: "failed" }); return <p role="alert" className={styles.note}>기술 진단 요약을 읽지 못했습니다. 검색 성과와 기존 일지는 계속 사용할 수 있습니다.</p>; }
    const counts = ["P0", "P1", "P2"].map(p => [p, data.issues.filter(i => priority(i.ruleId, i.outcome, i.url, scope.environment) === p).length] as const);
    return <section className={styles.panel}><h2 className={styles.h2}>사이트 기술 상태</h2><p>최근 검사: {data.checkedAt ? new Date(data.checkedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) + " KST" : "아직 기록 없음"}</p>
      <p>저장된 URL {data.pages}개 · 최근 30일 보고서 {data.recentReports}개. 전체 사이트 검사가 끝났다는 뜻은 아닙니다.</p>
      <div className={styles.cards}>{counts.map(([p, n]) => <div className={styles.statCard} key={p}><span>{p} 관찰 문제</span><strong className={styles.statValue}>{n}</strong></div>)}</div>
      <p className={styles.note}>최근 문제 최대 200개 기준. 미확인·검사 누락을 정상으로 계산하지 않으며 사람의 일지를 자동 해결하지 않습니다.</p>
      {data.issues.slice(0, 8).map(i => <p key={i.fingerprint}><Link href={`/admin/seo/diagnostics?run=${i.runId}`}>{ruleInfo(i.ruleId).label} · {i.url}</Link>{i.journalStatus === "resolved" && " · 해결 후 다시 문제 관측 — 재발 검토"}{!i.journalId && " · 조치 일지 미연결"}</p>)}
      <Link href="/admin/seo/diagnostics">Page Analysis와 검사 이력 보기</Link>
    </section>;
}
