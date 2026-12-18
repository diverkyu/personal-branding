import { AppError } from "@/lib/errors";
import { checkPeriod, keyword, MAX_GROUPS } from "./input";

const HOUR = 3_600_000;
const GSC_MAX_AGE = 72 * HOUR;
const DAILY_MAX_LAG = 7 * 24 * HOUR;

// Trusted adapters select the product and measurement. Raw values still need validation.
const measurements = {
  gsc: { dimension: "query", units: { clicks: "count", impressions: "count", position: "rank" } },
  naver: { dimension: "group", units: { interest: "index" } },
  planner: { dimension: "query", units: { monthly: "count", monthlyAverage: "estimate", monthlyRange: "range" } },
} as const;

type Product = keyof typeof measurements;
type Failure = "unavailable" | "denied" | "rate_limited" | "failed";
export type Permission = "read" | "derive" | "persist" | "sendToModel";
export interface Batch {
  id: string;
  product: Product;
  provider: string;
  version: string;
  sourceUrl: string;
  fetchedAt: string;
  latestDay: string | null;
  timeZone: string;
  start: string;
  end: string;
  interval: "day" | "month" | "period";
  // null means not reported. "all" means explicitly unfiltered.
  filters: Record<"market" | "language" | "device" | "age" | "gender" | "searchType" | "match", string | null>;
  groups: readonly string[];
  truncated: boolean;
}

export interface Sample {
  phrase: string;
  start: string;
  end: string;
  metric: string;
  unit: string;
  state: "observed" | "suppressed" | "missing" | "invalid";
  value: unknown;
}

function measure(unit: string, value: unknown) {
  const count = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
  if (unit === "range") {
    if (!Array.isArray(value) || value.length !== 2) return null;
    const [low, high] = value;
    return count(low) && count(high) && low <= high ? [low, high] as const : null;
  }
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (unit === "index") return value >= 0 && value <= 100 ? value : null;
  if (unit === "rank") return value >= 1 ? value : null;
  return count(value) ? value : null;
}

function readSample(batch: Batch, groups: string[], sample: Sample) {
  const term = keyword(sample.phrase);
  const { start, end, metric, unit } = sample;
  checkPeriod(start, end, batch.end);
  const { dimension, units } = measurements[batch.product];
  const expected = (units as Record<string, string>)[metric];
  if (start < batch.start || (batch.latestDay && end > batch.latestDay && sample.state === "observed") ||
      (batch.interval === "day" && start !== end) ||
      (metric === "monthly" && batch.interval !== "month") ||
      (metric === "monthlyAverage" && batch.interval !== "period") ||
      (batch.interval === "month" && start.slice(0, 7) !== end.slice(0, 7)) ||
      (dimension === "group" && !groups.includes(term.key)) ||
      !Object.hasOwn(units, metric) || expected !== unit) {
    throw new AppError("validation", "관측 기간, 그룹 또는 단위가 요청과 다릅니다.");
  }
  const value = sample.state === "observed" ? measure(unit, sample.value) : null;
  const state = value !== null ? "observed" :
    sample.value === null && (sample.state === "missing" || sample.state === "suppressed") ? sample.state : "invalid";
  return { batchId: batch.id, dimension, ...term, start, end, metric, unit, state, value };
}

type Row = ReturnType<typeof readSample>;
type Result = {
  status: Failure | "ready" | "partial" | "stale";
  batch: Batch | null;
  rows: Row[];
  rejected: number;
  lastError: Failure | null;
  canCompare: boolean;
};

export function prepareBatch(
  batch: Batch | null, samples: readonly Sample[], permissions: ReadonlySet<Permission>,
  now: Date, lastError: Failure | null = null,
): Result {
  const empty = (status: Failure): Result => ({
    status, batch: null, rows: [], rejected: 0, lastError: status, canCompare: false,
  });
  if (!permissions.has("read") || lastError === "denied") return empty("denied");
  if (!batch) return empty(lastError ?? "unavailable");
  const fetched = Date.parse(batch.fetchedAt);
  if (!Number.isFinite(now.getTime()) || !Number.isFinite(fetched) || fetched > now.getTime() ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(batch.fetchedAt) ||
      !batch.id.trim() || !Object.hasOwn(measurements, batch.product) ||
      !["day", "month", "period"].includes(batch.interval) ||
      (batch.product === "gsc" && batch.interval !== "day") ||
      (batch.product === "planner" && batch.interval === "day")) {
    throw new AppError("validation", "출처와 조회 시각을 확인해 주세요.");
  }
  const fetchedDay = new Intl.DateTimeFormat("sv-SE", { timeZone: batch.timeZone }).format(fetched);
  checkPeriod(batch.start, batch.end, fetchedDay);
  if (batch.latestDay !== null) checkPeriod(batch.start, batch.latestDay, batch.end);
  const groups = batch.groups.map(x => keyword(x).key).sort();
  if (batch.product === "naver" && (!groups.length || groups.length > MAX_GROUPS ||
      new Set(groups).size !== groups.length || batch.interval === "period")) {
    throw new AppError("validation", "검색어 그룹을 확인해 주세요.");
  }
  let rejected = 0;
  const rows = new Map<string, Row>();
  for (const sample of samples) {
    try {
      const row = readSample(batch, groups, sample);
      const key = JSON.stringify([row.key, row.start, row.end, row.metric]);
      const prev = rows.get(key);
      if (!prev) rows.set(key, row);
      else if (prev.state !== row.state || JSON.stringify(prev.value) !== JSON.stringify(row.value)) {
        rows.set(key, { ...prev, state: "invalid", value: null });
      }
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      rejected++;
    }
  }
  const values = [...rows.values()];
  const stale = (batch.product === "gsc" && now.getTime() - fetched > GSC_MAX_AGE) ||
    (batch.interval === "day" && batch.latestDay !== null &&
      Date.parse(batch.end) - Date.parse(batch.latestDay) > DAILY_MAX_LAG);
  const partial = batch.truncated || rejected > 0 || !batch.latestDay || !values.length ||
    values.some(row => row.state !== "observed") ||
    (batch.product === "naver" && groups.some(g => !values.some(row => row.key === g)));
  const status = lastError ?? (stale ? "stale" : partial ? "partial" : "ready");
  return { status, batch: { ...batch, groups }, rows: values, rejected, lastError,
    canCompare: status === "ready" && permissions.has("derive") };
}
