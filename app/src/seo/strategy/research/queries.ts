import { aggregate, OFFICIAL, validDate, type Metric, type Snapshot } from "@/seo/model";
import { prepareBatch, type Sample } from "./batch";
import { keyword, researchInput } from "./input";
import type { PerformanceDays } from "../performance";

const timeZone = "America/Los_Angeles";
const pt = new Intl.DateTimeFormat("sv-SE", { timeZone });
const shift = (day: string, offset: number) => new Date(Date.parse(day) + offset * 86_400_000).toISOString().slice(0, 10);
const RESULT_LIMIT = 30;

export function queryRequest(field: string, seeds: string[], days: PerformanceDays, now: Date) {
  const end = shift(pt.format(now), -1);
  const input = researchInput({ field, seeds, start: shift(end, 1 - days), end }, end);
  // Field is editorial context. The saved Google property has no market or language filter.
  return { field: input.field, keys: input.seeds.map(s => s.key), start: input.start, end, days };
}

type Source = {
  configured: boolean; lastSuccess: Date | null; errorCode: string | null;
};
export function queryReport(request: ReturnType<typeof queryRequest>, snapshot: Snapshot | null | undefined,
  state: Source, now: Date) {
  const { start, end, keys } = request;
  const samples: Sample[] = [];
  let latest: string | null = null;
  let invalid = false;
  const coverage = new Set<string>();
  for (const row of snapshot?.rows ?? []) {
    if (!snapshot || row.dimension === "page" || !validDate(row.date) || row.date < start || row.date > end ||
        row.date < snapshot.start || row.date > snapshot.end) continue;
    if (row.dimension === "date") {
      coverage.add(row.date);
      continue;
    }
    if (row.dimension !== "query") continue;
    let phrase: string;
    try { phrase = keyword(row.key).key; } catch { continue; }
    if (!latest || row.date > latest) latest = row.date;
    if (!keys.some(seed => phrase.includes(seed))) continue;
    if (row.clicks > row.impressions) { invalid = true; continue; }
    for (const metric of ["impressions", "clicks", "position"] as const) {
      if (metric === "position" && row.position === null) continue;
      samples.push({ phrase, dimension: "query", start: row.date, end: row.date, metric,
        unit: metric === "position" ? "rank" : "count", value: row[metric], state: "observed" });
    }
  }
  const fetchedAt = state.lastSuccess?.toISOString() ?? null;
  const result = prepareBatch(snapshot && fetchedAt ? {
    id: fetchedAt, product: "gsc", provider: "google", version: "v3", sourceUrl: OFFICIAL.google,
    fetchedAt, latestDay: latest, timeZone, start: snapshot.start, end: snapshot.end,
    interval: "day", groups: [], truncated: snapshot.truncated,
    filters: { market: "all", language: null, device: "all", age: null, gender: null, searchType: "web", match: null },
  } : null, samples, new Set(["read", "derive"]), now, state.errorCode ? "failed" : null);

  const byQuery = new Map<string, Map<string, Metric>>();
  for (const row of result.rows) {
    const dates = byQuery.get(row.key) ?? new Map<string, Metric>();
    byQuery.set(row.key, dates);
    const day = dates.get(row.start) ?? {
      date: row.start, dimension: "query", key: row.key, clicks: NaN, impressions: NaN, position: null,
    };
    dates.set(row.start, day);
    if (typeof row.value !== "number") { invalid = true; continue; }
    if (row.metric === "clicks") day.clicks = row.value;
    if (row.metric === "impressions") day.impressions = row.value;
    if (row.metric === "position") day.position = row.value;
  }
  const matches = [];
  for (const [phrase, dates] of byQuery) {
    const observations = [...dates.values()].filter(x => Number.isFinite(x.clicks) && Number.isFinite(x.impressions));
    const total = aggregate(observations);
    if (total) matches.push({ phrase, ...total, observedDays: observations.length });
  }
  matches.sort((a, b) => b.impressions - a.impressions || a.phrase.localeCompare(b.phrase, "ko"));
  return {
    ...request, fetchedAt, configured: state.configured, failed: !!state.errorCode,
    stale: !!state.lastSuccess && (now.getTime() - state.lastSuccess.getTime() > 72 * 3_600_000 ||
      !!latest && latest < shift(end, -7)),
    latest, coverage: coverage.size, truncated: !!snapshot?.truncated, invalid: invalid || result.rejected > 0,
    count: matches.length, rows: matches.slice(0, RESULT_LIMIT),
  };
}

export type QueryReport = ReturnType<typeof queryReport>;
