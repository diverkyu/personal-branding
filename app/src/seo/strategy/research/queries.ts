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
  return { field: input.field, seeds: input.seeds, start: input.start, end, days };
}

type Source = {
  configured: boolean;
  lastAttempt: Date | null;
  lastSuccess: Date | null;
  errorCode: string | null;
};

export function queryReport(request: ReturnType<typeof queryRequest>, snapshot: Snapshot | null | undefined,
  state: Source, now: Date) {
  const { field, seeds, start, end, days } = request;
  const fetchedAt = state.lastSuccess?.toISOString() ?? null;
  const saved = fetchedAt ? snapshot : null;
  const samples: Sample[] = [];
  const queryDays = new Set<string>();
  let invalid = false;
  if (saved) {
    for (const row of saved.rows) {
      if (row.dimension !== "query" || !validDate(row.date) || row.date < start || row.date > end ||
          row.date < saved.start || row.date > saved.end) continue;
      let phrase: ReturnType<typeof keyword>;
      try { phrase = keyword(row.key); } catch { continue; }
      const matches = seeds.some(seed => phrase.key.includes(seed.key));
      if (!Number.isSafeInteger(row.clicks) || !Number.isSafeInteger(row.impressions) ||
          row.clicks < 0 || row.clicks > row.impressions) {
        invalid ||= matches;
        continue;
      }
      queryDays.add(row.date);
      if (!matches) continue;
      for (const metric of ["impressions", "clicks", "position"] as const) {
        if (metric === "position" && row.position === null) continue;
        samples.push({ phrase: phrase.original, dimension: "query", start: row.date, end: row.date, metric,
          unit: metric === "position" ? "rank" : "count", value: row[metric], state: "observed" });
      }
    }
  }
  const latest = [...queryDays].sort().at(-1) ?? null;
  const result = prepareBatch(saved && fetchedAt ? {
    id: fetchedAt, product: "gsc", provider: "google", version: "v3", sourceUrl: OFFICIAL.google,
    fetchedAt, latestDay: latest, timeZone, start: saved.start, end: saved.end,
    interval: "day", groups: [], truncated: saved.truncated,
    filters: { market: "all", language: null, device: "all", age: null, gender: null, searchType: "web", match: null },
  } : null, samples, new Set(["read", "derive"]), now, state.errorCode ? "failed" : null);

  const byQuery = new Map<string, { phrase: string; dates: Map<string, Metric> }>();
  for (const row of result.rows) {
    const query = byQuery.get(row.key) ?? { phrase: row.original, dates: new Map<string, Metric>() };
    byQuery.set(row.key, query);
    const { dates } = query;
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
  for (const { phrase, dates } of byQuery.values()) {
    const observations = [...dates.values()].filter(x => Number.isFinite(x.clicks) && Number.isFinite(x.impressions));
    const total = aggregate(observations);
    if (total) matches.push({ phrase, ...total, observedDays: observations.length });
  }
  matches.sort((a, b) => b.impressions - a.impressions || a.phrase.localeCompare(b.phrase, "ko"));
  return {
    field, seeds: seeds.map(seed => seed.original), start, end, days,
    fetchedAt, attemptedAt: state.lastAttempt?.toISOString() ?? null,
    configured: state.configured, hasSnapshot: !!saved,
    stale: !!state.lastSuccess && (now.getTime() - state.lastSuccess.getTime() > 72 * 3_600_000 ||
      !!latest && latest < shift(end, -7)),
    latest, queryDays: queryDays.size, truncated: !!saved?.truncated, invalid: invalid || result.rejected > 0,
    count: matches.length, rows: matches.slice(0, RESULT_LIMIT),
  };
}

export type QueryReport = ReturnType<typeof queryReport> & { syncError: string | null };
