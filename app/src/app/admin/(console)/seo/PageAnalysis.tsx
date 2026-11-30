import Link from "next/link";
import type { diagnosticDetail } from "@/data/seo/diagnostics";
import type { FindingContext } from "@/data/seo/findingJournal";
import { GROUPS, priority, ruleInfo } from "@/seo/diagnostics/catalog";
import { OUTCOME_LABELS, SOURCE_LABELS } from "@/seo/diagnostics/import";
import { parseAnalysis } from "@/seo/diagnostics/analysis";
import { publicReportUrl } from "@/seo/diagnostics/report";
import { FindingLinkForm } from "./FindingLinkForm";
import styles from "../../admin.module.css";
import view from "./diagnostics.module.css";
type Detail = NonNullable<Awaited<ReturnType<typeof diagnosticDetail>>>;
const stamp = (date: Date | string) => new Date(date).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) + " KST";
const outcome = (value: string) => OUTCOME_LABELS[value as keyof typeof OUTCOME_LABELS] ?? "미확인";
export function PageAnalysis({ detail, origin, contexts = [], candidates = [], filter = "all" }: { detail: Detail; origin: string; contexts?: FindingContext[]; candidates?: { id: string; title: string }[]; filter?: string }) {
  const { run, checks } = detail;
  let analysis;
  try { analysis = run.analysis ? parseAnalysis(run.analysis) : null; } catch { analysis = null; }
  const page = analysis?.page, lab = analysis?.lab, coverage = analysis?.coverage;
  const link = (url: string) => { try { return publicReportUrl(url, origin); } catch { return undefined; } };
  const shown = checks.filter(c => filter === "all" || c.outcome === filter);
  return <section aria-label="보고서 상세" className={styles.panel}>
    <h2 className={styles.h2}>Page Analysis</h2><p className={view.target}><a href={link(run.targetUrl)}>{run.targetUrl}</a></p>
    <p>{SOURCE_LABELS[run.source] ?? "출처 미확인"} · 검사 {stamp(run.checkedAt)} · 수신 {stamp(run.receivedAt)}</p>
    <p className={styles.note}>{coverage ? `${coverage.scope === "sitemap" ? "사이트맵 범위" : "선택 페이지"} ${coverage.status === "complete" ? "검사 완료" : coverage.status === "partial" ? "부분 검사" : "검사 실패"} · 계획 ${coverage.planned} / 확인 ${coverage.checked} / 실패 ${coverage.failed} / 생략 ${coverage.skipped}` : "전체 검사 범위: 미확인. 이전 형식의 보고서는 항목별 관찰만 보존합니다."}</p>
    <div className={view.counts}>{Object.entries(OUTCOME_LABELS).map(([key, label]) => <span key={key} data-outcome={key}>{label} <strong>{checks.filter(c => c.outcome === key).length}</strong></span>)}</div>
    <form method="get" className={styles.filters}><input type="hidden" name="run" value={run.id} /><label className={styles.filterItem}>검사 결과<select name="outcome" defaultValue={filter} className={styles.select}><option value="all">전체 항목</option>{Object.entries(OUTCOME_LABELS).map(([k, v]) => <option value={k} key={k}>{v}</option>)}</select></label><button className={styles.smallButton}>필터 적용</button></form>
    <nav className={styles.row} aria-label="진단 항목">{Object.entries(GROUPS).filter(([key]) => key !== "other").map(([key, label]) => <a href={`#analysis-${key}`} key={key}>{label.split(" · ")[0]}</a>)}</nav>
    {Object.entries(GROUPS).map(([group, label]) => {
      const rows = shown.filter(c => ruleInfo(c.ruleId).group === group);
      if (group === "other" && !rows.length) return null;
      return <section key={group} id={`analysis-${group}`} className={view.group}>
        <h3>{label}</h3>
        {group === "page" && (page ? <>
          <dl className={view.facts}><dt>검색 제목 · {page.title.length}자</dt><dd>{page.title || "없음"}</dd><dt>검색 설명 · {page.description.length}자</dt><dd>{page.description || "없음"}</dd><dt>문서 언어</dt><dd>{page.language || "미기재"}</dd></dl>
          <p className={styles.note}>긴 제목·설명은 최대 500자, 제목 구조·ALT 문구는 최대 200자까지 표시합니다. 판정은 전체 문서를 기준으로 합니다.</p><details><summary>표시된 제목 구조 · H1 {page.headings.filter(h => h.level === 1).length}개{page.headingsTruncated && " (일부 표시)"}</summary><ul>{page.headings.map((h, i) => <li key={i}>H{h.level} — {h.text || "빈 제목"}</li>)}</ul></details>
        </> : <p className={styles.note}>제목·설명 원문과 제목 구조는 새 형식으로 다시 검사하면 표시됩니다.</p>)}
        {group === "images" && page && <><p>전체 이미지 {page.imageCount}개{page.imagesTruncated && ` · 처음 ${page.images.length}개만 표시`}. 표시한 이미지 중 속성 누락 {page.images.filter(i => i.alt === null).length}개 · 빈 ALT {page.images.filter(i => i.alt === "").length}개.</p>
          <p className={styles.note}>빈 ALT는 장식 이미지에서 정상일 수 있습니다. 아래 크기는 HTML 선언값이며 실제 파일 용량·렌더링 크기는 미측정입니다.</p>
          <table className={styles.table}><thead><tr><th>이미지</th><th>ALT</th><th>크기·로딩</th></tr></thead><tbody>{page.images.map((i, index) => <tr key={index}><td data-label="이미지"><details><summary>{i.src.split("/").pop() || "주소 미확인"}</summary><p>{i.src}</p></details></td><td data-label="ALT">{i.alt === null ? "속성 누락" : i.alt === "" ? "빈 ALT · 역할 확인" : i.alt}</td><td data-label="크기·로딩">{i.width ?? "?"} × {i.height ?? "?"} · {i.loading}</td></tr>)}</tbody></table></>}
        {group === "links" && page && <p>링크 {page.links.total}개 · 서로 다른 href {page.links.unique}개{page.links.truncated && " · 수집 상한 도달"}. 응답 검사는 관측된 공개 URL만 대상으로 하며 외부 링크는 요청하지 않습니다.</p>}
        {group === "technical" && page && <dl className={view.facts}><dt>Canonical</dt><dd>{page.canonical || "미기재"}</dd><dt>Robots meta</dt><dd>{page.robots || "미기재"}</dd></dl>}
        {group === "sharing" && page && <><dl className={view.facts}><dt>구조화 데이터 유형</dt><dd>{page.schemaTypes.join(", ") || "없음"}</dd><dt>공유 제목</dt><dd>{page.sharing.title || "미기재"}</dd><dt>공유 설명</dt><dd>{page.sharing.description || "미기재"}</dd><dt>공유 이미지 주소</dt><dd>{page.sharing.image || "미기재"}</dd></dl><p className={styles.note}>구문 통과가 리치 결과 노출·작성자 사실 확인을 보장하지 않습니다.</p></>}
        {group === "performance" && (lab ? <><div className={styles.cards}>{[["LCP", lab.lcpMs, "ms"], ["CLS", lab.cls, ""], ["TBT", lab.tbtMs, "ms"]].map(([name, n, unit]) => <div className={styles.statCard} key={String(name)}><span>{name} · 실험실 중앙값</span><strong className={styles.statValue}>{n == null ? "미측정" : Number(n).toLocaleString("ko-KR", { maximumFractionDigits: 3 })}{n != null && unit}</strong></div>)}</div><p>유효 측정 {lab.measured}/{lab.expected}회 · {lab.context} · Lighthouse {lab.version}</p><details><summary>측정 환경</summary><p>{lab.browser}</p><p>{lab.settings}</p></details><p className={styles.note}>실제 사용자 INP·Core Web Vitals는 별도 자료입니다. TBT를 INP로 계산하지 않습니다.</p></> : <p className={styles.note}>이 보고서에 Lighthouse 세부 지표가 없습니다. Lighthouse 보고서를 선택하거나 새 검사 후 확인하세요.</p>)}
        {!rows.length && <p className={styles.note}>이 필터·보고서에서 해당 항목의 관찰이 없습니다. 정상으로 추정하지 않습니다.</p>}
        {rows.map(check => {
          const info = ruleInfo(check.ruleId), context = contexts.find(c => c.fingerprint === check.fingerprint);
          const previous = context?.history.find(h => new Date(h.checkedAt) < run.checkedAt);
          const severity = priority(check.ruleId, check.outcome, run.targetUrl, run.environment);
          return <article key={check.id} className={view.check} data-outcome={check.outcome}>
            <h4>{info.label} <span className={view.badge}>{outcome(check.outcome)}{severity && ` · ${severity}`}</span></h4><p>{check.summary}</p>
            {check.outcome !== "pass" && <p className={styles.note}>{info.recommendation}</p>}
            {previous && <p className={styles.note}>이전 관찰: {outcome(previous.outcome)} → 이번: {outcome(check.outcome)}{previous.version !== run.ruleSetVersion && " · 규칙 버전 변경으로 직접 비교 주의"}</p>}
            <details><summary>근거와 검사 이력</summary><p><code>{check.ruleId}</code> · {run.toolId} · 규칙 {run.ruleSetVersion ?? "미기재"}</p><a href={link(check.evidenceUrl)}>검사 대상 보기</a><p>최초 관찰 {stamp(check.firstSeen)} · 최근 관찰 {stamp(check.lastSeen)} (최초 실패일과 별개)</p>
              <ul>{context?.history.map(h => <li key={h.id}><Link href={`/admin/seo/diagnostics?run=${h.runId}`}>{stamp(h.checkedAt)} · {outcome(h.outcome)}</Link> · 규칙 {h.version ?? "미기재"} · {h.coverage}</li>)}</ul><p className={styles.note}>최근 12개 관찰. 기록이 빠졌거나 부분 검사이면 해결 근거로 쓰지 않습니다.</p>
            </details>
            {context?.journalId ? <p><Link href={`/admin/seo/journal?days=90#journal-${context.journalId}`}>연결된 조치 일지</Link>{context.journalDeleted ? " · 삭제된 일지 (자동 재생성 안 함)" : context.journalStatus === "resolved" && ["warn", "fail"].includes(context.history[0]?.outcome ?? "") ? " · 재발 검토 필요" : " · 수동 메모·상태 유지"}</p> : ["warn", "fail"].includes(check.outcome) && <FindingLinkForm observationId={check.id} candidates={candidates} />}
          </article>;
        })}
      </section>;
    })}
  </section>;
}
