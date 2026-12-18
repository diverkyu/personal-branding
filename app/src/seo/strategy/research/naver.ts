import { AppError } from "@/lib/errors";
import { prepareBatch, type Sample } from "./batch";
import { researchInput } from "./input";
import { PERFORMANCE_DAYS, type PerformanceDays } from "../performance";

const zone = "Asia/Seoul";
const day = 86_400_000;
const kst = new Intl.DateTimeFormat("sv-SE", { timeZone: zone });

export function trendRequest(field: string, seeds: string[], days: PerformanceDays, now: Date) {
  const midnight = Date.parse(kst.format(now));
  const ago = (n: number) => new Date(midnight - n * day).toISOString().slice(0, 10);
  const start = ago(days);
  const end = ago(1);
  if (!PERFORMANCE_DAYS.includes(days) || start < "2016-01-01")
    throw new AppError("validation", "조회 기간을 확인해 주세요.");
  const input = researchInput({ field, seeds, start, end }, end);
  return { startDate: start, endDate: end, timeUnit: "date",
    keywordGroups: input.seeds.map(({ original }) => ({ groupName: original, keywords: [original] })) };
}

type Request = ReturnType<typeof trendRequest>;
function record(x: unknown): asserts x is Record<string, unknown> {
  if (!x || typeof x !== "object" || Array.isArray(x)) throw Error("schema");
}

export function trendBatch(req: Request, raw: unknown, now: Date) {
  record(raw);
  const { startDate: start, endDate: end, keywordGroups } = req;
  if (raw.startDate !== start || raw.endDate !== end || raw.timeUnit !== "date" ||
      !Array.isArray(raw.results) || raw.results.length !== keywordGroups.length) throw Error("scope");
  const groups = keywordGroups.map(g => g.groupName);
  const remaining = new Set(groups);
  const samples: Sample[] = [];
  let latestDay: string | null = null;
  for (const group of raw.results) {
    record(group);
    const phrase = group.title;
    if (typeof phrase !== "string" || !remaining.delete(phrase) || !Array.isArray(group.keywords) ||
        group.keywords.length !== 1 || group.keywords[0] !== phrase || !Array.isArray(group.data))
      throw Error("group");
    const points = new Map<string, number>();
    for (const row of group.data) {
      record(row);
      const { period, ratio } = row;
      if (typeof period !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(period) || period < start || period > end ||
          new Date(period).toISOString().slice(0, 10) !== period || points.has(period) ||
          typeof ratio !== "number" || !Number.isFinite(ratio) || ratio < 0 || ratio > 100) throw Error("point");
      points.set(period, ratio);
      if (!latestDay || period > latestDay) latestDay = period;
    }
    for (let t = Date.parse(start); t <= Date.parse(end); t += day) {
      const date = new Date(t).toISOString().slice(0, 10);
      samples.push({ dimension: "group", phrase, start: date, end: date, metric: "interest", unit: "index",
        state: points.has(date) ? "observed" : "missing", value: points.get(date) ?? null });
    }
  }
  return prepareBatch({
    id: crypto.randomUUID(), product: "naver", provider: "naver", version: "v1",
    sourceUrl: "https://datalab.naver.com/keyword/trendSearch.naver", fetchedAt: now.toISOString(),
    latestDay, timeZone: zone, start, end, interval: "day", groups, truncated: false,
    filters: { market: null, language: null, device: "all", age: "all", gender: "all", searchType: "integrated", match: null },
  }, samples, new Set(["read"]), now);
}
