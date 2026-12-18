"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { formatDateTimeKst } from "@/lib/format";
import { OFFICIAL } from "@/seo/model";
import { STRATEGY_FIELDS, type StrategyFilter } from "@/seo/strategy/view";
import { PERFORMANCE_DAYS } from "@/seo/strategy/performance";
import type { QueryReport } from "@/seo/strategy/research/queries";
import { researchAction } from "./actions";
import styles from "./strategy.module.css";

const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 2 });
const stamp = (date: string | null) => date ? formatDateTimeKst(date) + " KST" : "기록 없음";

export function QueryResults({ report: r }: { report: QueryReport }) {
  const syncStatus = r.syncError ? "동기화 실패" : !r.configured ? "미연동" :
    r.attemptedAt && (!r.fetchedAt || r.attemptedAt > r.fetchedAt) ? "최근 시도 결과 미확인" :
    r.hasSnapshot ? "마지막 성공 자료" : "성공 기록 없음";
  return <section className={styles.card} aria-label="Google 검색어 관측">
    <h3>{r.seeds.join(" · ")} 검색 결과</h3>
    <p className={styles.note}>{STRATEGY_FIELDS[r.field]} 기획 · {r.start} ~ {r.end} (미국 태평양 시간)</p>
    <p className={styles.note}>검색어 자료 {r.queryDays}/{r.days}일 · 검색어 자료 최종일 {r.latest ?? "미확인"}</p>
    <p><strong>Google · {syncStatus}</strong>{r.syncError && <> · {r.syncError}</>}</p>
    <p className={styles.note}>마지막 시도 {stamp(r.attemptedAt)} · 마지막 성공 {stamp(r.fetchedAt)}</p>
    {!r.configured && <p><Link href="/admin/seo/connections">Google 연동 설정 확인</Link></p>}
    {r.syncError && r.hasSnapshot && <p>이전에 저장된 성공 자료를 표시합니다.</p>}
    {r.stale && <p>수집이 지연됐습니다. 최신 검색 추이는 원본에서 확인해 주세요.</p>}
    {r.truncated && <p>저장본이 수집 한도에 도달했습니다. 검색어 자료가 일부 빠졌을 수 있습니다.</p>}
    {r.invalid && <p>서로 다른 값이 있거나 형식이 맞지 않는 관측값을 제외했습니다.</p>}
    {!r.rows.length ? <p>자료 부족 · {!r.hasSnapshot ? "아직 성공 저장본이 없습니다." : !r.queryDays ?
      "선택 기간에 확인 가능한 검색어 자료가 없습니다." : "저장본에 입력한 표현과 일치하는 검색어가 없습니다."} 검색 수요는 미확인입니다.</p> : <>
      {r.queryDays < r.days && <p>일부 날짜의 검색어 자료만 확인됩니다.</p>}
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

export function ResearchPanel({ field, naver }: { field: StrategyFilter; naver: boolean }) {
  const [state, action, pending] = useActionState(researchAction, {});
  const [seeds, setSeeds] = useState("");
  const [topic, setTopic] = useState<string>(field === "all" ? "freediving" : field);
  const [days, setDays] = useState("28");
  return <section className={styles.workspace} aria-label="검색어 리서치">
    <div className={styles.stack}>
      <div className={styles.card}>
        <h2>검색어 리서치</h2>
        <p className={styles.note}>Google 웹 검색 저장본에서 입력한 표현을 포함한 검색어를 찾습니다. 전체 지역·기기의 자사 노출이며 시장 검색량은 미확인입니다.</p>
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
          <p className={styles.note}>분야는 기획용입니다. 페이지별 유입은 검색 성과 메뉴에서 확인하세요. 입력한 표현과 조회 결과는 화면을 나가면 사라집니다.</p>
          <div className={styles.actions}><button disabled={pending} className={styles.primary}>{pending ? "조회 중…" : "Google 저장 자료 조회"}</button></div>
          <details>
            <summary>네이버 데이터랩 · 상대 관심도</summary>
            <p className={styles.note}>위 검색어를 한 줄씩 개별 그룹으로 묶어 최근 {days}일(한국 시간 어제까지)의 일별 추이를 비교합니다. 모든 기기·연령·성별을 포함합니다.</p>
            {naver ? <>
              <p>네이버에 보낼 검색어 · {seeds.split(/\r?\n/).filter(s => s.trim()).join(" · ") || "입력 대기"}</p>
              <button className={styles.primary} name="source" value="naver" disabled={pending}>네이버에 전송하고 조회 (1회)</button>
            </> : <p>네이버 조회가 꺼져 있습니다. Google 저장 자료는 계속 조회할 수 있습니다.</p>}
          </details>
        </form>
      </div>
      <div aria-live="polite" aria-busy={pending}>
        {!pending && state.error && <p role="alert">{state.error}</p>}
        {!pending && state.trend && <section className={styles.card}>
          <h3>네이버 일별 상대 관심도</h3>
          <p>{state.trend.start} ~ {state.trend.end} (한국 시간)</p>
          <p className={styles.note}>이번 조회에서 가장 높은 관심도가 100입니다. 월간 검색 횟수로 환산하거나 다른 조회와 직접 비교할 수 없습니다. — 표시는 자료 누락입니다.</p>
          <div className={styles.trends} tabIndex={0} role="region" aria-label="검색어별 일별 상대 관심도">
            <table>
              <thead><tr><th scope="col">날짜</th>{state.trend.groups.map(g => <th scope="col" key={g}>{g}</th>)}</tr></thead>
              <tbody>{state.trend.dates.map(({ day, values }) => <tr key={day}>
                <th scope="row">{day}</th>
                {values.map((v, i) => <td key={i}>{v ?? "—"}</td>)}
              </tr>)}</tbody>
            </table>
          </div>
          <a href="https://datalab.naver.com/keyword/trendSearch.naver" target="_blank" rel="noopener noreferrer">네이버 데이터랩에서 확인 ↗</a>
        </section>}
        {!pending && state.report && <QueryResults report={state.report} />}
      </div>
    </div>
  </section>;
}
