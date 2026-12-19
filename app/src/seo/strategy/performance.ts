import { aggregate, type Snapshot } from "@/seo/model";

export const PERFORMANCE_DAYS = [7, 28, 90] as const;
export type PerformanceDays = typeof PERFORMANCE_DAYS[number];
export const performanceDays = (value: unknown): PerformanceDays => value === "7" ? 7 : value === "90" ? 90 : 28;

export interface PublicChange {
  kind: "published" | "updated";
  at: Date;
  previous: Date | null;
}

const pacificDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" });
const day = (date: string, offset: number) => new Date(Date.parse(date) + offset * 86_400_000).toISOString().slice(0, 10);
const difference = (after: number | null, before: number | null) => after === null || before === null ? null : after - before;

export function compareGooglePage(change: PublicChange, days: PerformanceDays, url: string, snapshot: Snapshot | undefined, now: Date) {
  const eventDay = pacificDate.format(change.at);
  const historyDay = change.previous && pacificDate.format(change.previous);
  const today = pacificDate.format(now);
  const pageRows = snapshot?.rows.filter(row => row.dimension === "page" && row.key === url) ?? [];
  const siteDates = new Set(snapshot?.rows.filter(row => row.dimension === "date").map(row => row.date));
  const latest = [...siteDates].sort().at(-1);
  const period = (start: string, end: string, before: boolean) => {
    const rows = pageRows.filter(row => row.date >= start && row.date <= end);
    const observed = new Set(rows.map(row => row.date)).size;
    const coverage = { start, end, observed, metrics: null };
    if (before && change.kind === "published") return { ...coverage, observed: 0, status: "no_baseline" } as const;
    if (end >= today) return { ...coverage, status: "open_period" } as const;
    if (!snapshot) return { ...coverage, status: "no_snapshot" } as const;
    if (start < snapshot.start) return { ...coverage, status: "outside_snapshot" } as const;
    if (before && historyDay && historyDay >= start) return { ...coverage, status: "previous_change" } as const;
    if (end > snapshot.end || (latest && end > latest)) return { ...coverage, status: "awaiting_data" } as const;
    if (snapshot.truncated) return { ...coverage, status: "truncated" } as const;
    if (rows.length !== observed || observed !== days ||
        Array.from({ length: days }, (_, offset) => day(start, offset)).some(date => !siteDates.has(date))) {
      return { ...coverage, status: "missing_dates" } as const;
    }
    return { ...coverage, status: "complete" as const, metrics: aggregate(rows) };
  };
  const before = period(day(eventDay, -days), day(eventDay, -1), true);
  const after = period(day(eventDay, 1), day(eventDay, days), false);
  const a = after.metrics, b = before.metrics;
  const delta = a && b ? {
    clicks: a.clicks - b.clicks, impressions: a.impressions - b.impressions,
    ctr: difference(a.ctr, b.ctr), position: difference(a.position, b.position),
  } : null;
  return { eventDay, before, after, delta };
}

export type GooglePageComparison = ReturnType<typeof compareGooglePage>;
