import { listAutomation } from "@/data/seo/automation";
import { adminDb } from "@/data/admin/dbServer";
import { resolveSiteUrl } from "@/config/env";
import { diagnosticEnvironment } from "@/seo/diagnostics/import";
import type { AdminSession } from "@/lib/auth/types";
import { logger } from "@/lib/logger";
import styles from "../../admin.module.css";
export async function AutomationStatus({ admin }: { admin: AdminSession }) {
  let jobs: Awaited<ReturnType<typeof listAutomation>>;
  try { jobs = await listAutomation(adminDb(),admin,{ origin:resolveSiteUrl(process.env).url.origin,environment:diagnosticEnvironment(process.env) }); }
  catch { logger.warn("seo.automation.read",{ outcome:"failed" }); return <p className={styles.note}>자동 검사 이력을 읽지 못했습니다. 진단 보고서는 별도로 조회할 수 있습니다.</p>; }
  const configured = process.env.SEO_DIAGNOSTICS_ENABLED === "true" && !!process.env.SEO_DIAGNOSTICS_TOKEN;
  const observedAt = new Date().getTime();
  const labels: Record<string,string> = { running:"실행 중",complete:"수신 완료",partial:"일부 결과 수신",failed:"실패" };
  return <details className={styles.panel}><summary>정기 검사·자동 저장 상태</summary>
    <p>수신 서버: {configured ? "설정 있음 · 실제 실행은 아래 이력으로 확인" : "비활성 · 배포 후 전용 연결 설정 필요"}</p>
    <p>설정된 실행 계획: 매주 월요일 06:17 KST · 운영 배포 성공 후 · 수동 실행. 월간 요약은 매월 1일 09:17 KST.</p>
    <p className={styles.note}>GitHub Actions 활성화와 별도 전용 토큰이 필요합니다. 예약 정의만으로 실행 중이라고 표시하지 않습니다. Google·Bing 성과 크론 및 사이트맵 제출과는 별도입니다.</p>
    {!jobs.length && <p>자동 실행·수신 기록이 아직 없습니다.</p>}
    {jobs.map(job => <p key={job.id}>{job.startedAt.toLocaleString("ko-KR",{ timeZone:"Asia/Seoul" })} KST · {job.trigger} · {job.status === "running" && observedAt-job.startedAt.getTime()>30*60*1000 ? "완료 신호 없음 · 중단 확인 필요" : labels[job.status]} · 보고서 {job.reports}개{job.errorCode && " · 실행기 확인 필요"}</p>)}
    <p className={styles.note}>동시 1개·하루 최대 10회·공개 URL 최대 100개. Lighthouse는 주요 3페이지를 3회 측정합니다. 원본 파일은 Actions에서 7일 보관하며 저장된 관찰·수동 일지는 자동 삭제하지 않습니다. 실패 시 같은 제출 파일을 다시 보내도 중복 저장하지 않습니다.</p>
  </details>;
}
