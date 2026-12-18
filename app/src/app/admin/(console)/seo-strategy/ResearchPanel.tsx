"use client";

import { useActionState, useState } from "react";
import { OFFICIAL } from "@/seo/model";
import { STRATEGY_FIELDS, type StrategyFilter } from "@/seo/strategy/view";
import { PERFORMANCE_DAYS } from "@/seo/strategy/performance";
import type { QueryReport } from "@/seo/strategy/research/queries";
import { researchAction } from "./actions";
import styles from "./strategy.module.css";

const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });

export function QueryResults({ report: r }: { report: QueryReport }) {
  return <section className={styles.card} aria-label="Google 검색어 관측">
    <h3>{r.keys.join(" · ")} 검색 결과</h3>
    <p className={styles.note}>{STRATEGY_FIELDS[r.field]} 기획 · {r.start} ~ {r.end} (미국 태평양 시간)</p>
    <p className={styles.note}>사이트 일별 자료 {r.coverage}/{r.days}일 · 검색어 자료 최종일 {r.latest ?? "미확인"}</p>
    <p className={styles.note}>마지막 수집 성공 {r.fetchedAt ? new Date(r.fetchedAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }) + " KST" : "기록 없음"}</p>
    {!r.configured && <p>Google 연동 설정을 확인해 주세요.</p>}
    {r.failed && <p>최근 동기화가 실패했습니다. 이전에 저장된 자료만 표시합니다.</p>}
    {r.stale && <p>수집이 지연됐습니다. 최신 검색 추이는 원본에서 확인해 주세요.</p>}
    {r.truncated && <p>상위 검색어 일부만 수집됐습니다.</p>}
    {r.invalid && <p>서로 다른 값이 있거나 형식이 맞지 않는 관측값을 제외했습니다.</p>}
    {!r.rows.length ? <p>해당 기간에 확인된 검색어가 없습니다. 검색 수요는 미확인입니다.</p> : <>
      <p className={styles.note}>노출순 {r.rows.length}개 / 전체 일치 {r.count}개 · 관측일에 한해 집계</p>
      <dl className={styles.details}>
        {r.rows.map(row => <div key={row.phrase}>
          <dt>{row.phrase}</dt>
          <dd>노출 {number.format(row.impressions)}회 · 클릭 {number.format(row.clicks)}회 · 관측 {row.observedDays}일
            <br />클릭률 {row.ctr === null ? "—" : number.format(100 * row.ctr) + "%"} · 평균 순위 {row.position === null ? "—" : number.format(row.position) + "위"}</dd>
        </div>)}
      </dl>
    </>}
    <a href={OFFICIAL.google} target="_blank" rel="noopener noreferrer">Search Console에서 확인 ↗</a>
  </section>;
}

export function ResearchPanel({ field }: { field: StrategyFilter }) {
  const [state, action, pending] = useActionState(researchAction, {});
  const [seeds, setSeeds] = useState("");
  const [topic, setTopic] = useState<string>(field === "all" ? "freediving" : field);
  const [days, setDays] = useState("28");
  return <section className={styles.workspace} aria-label="검색어 리서치">
    <div className={styles.stack}>
      <div className={styles.card}>
        <h2>우리 사이트가 노출된 검색어</h2>
        <p className={styles.note}>Google 웹 검색에서 입력한 표현 중 하나라도 포함된 검색어를 찾습니다. 전체 지역과 기기를 포함하며 시장 검색량은 알 수 없습니다.</p>
        <form action={action} onReset={event => event.preventDefault()} className={styles.editor} autoComplete="off">
          <div className={styles.fields}>
            <label>기획 분야<select name="field" value={topic} onChange={e => setTopic(e.target.value)} disabled={pending}>
              {Object.entries(STRATEGY_FIELDS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
            </select></label>
            <label>조회 기간<select name="days" value={days} onChange={e => setDays(e.target.value)} disabled={pending}>
              {PERFORMANCE_DAYS.map(d => <option key={d} value={d}>최근 {d}일</option>)}
            </select></label>
          </div>
          <label>검색어 (한 줄에 하나씩, 최대 5개)
            <textarea name="seeds" rows={3} required value={seeds} onChange={e => setSeeds(e.target.value)}
              disabled={pending} placeholder={"보홀\n발리카삭"} />
          </label>
          <p className={styles.note}>분야는 기획용입니다. 페이지별 유입과 연결하지 않습니다. 입력한 표현은 저장하지 않습니다.</p>
          <div className={styles.actions}><button disabled={pending} className={styles.primary}>{pending ? "조회 중…" : "저장된 검색어 조회"}</button></div>
        </form>
      </div>
      <div aria-live="polite" aria-busy={pending}>
        {!pending && state.error && <p role="alert">{state.error}</p>}
        {!pending && state.report && <QueryResults report={state.report} />}
      </div>
    </div>
  </section>;
}
