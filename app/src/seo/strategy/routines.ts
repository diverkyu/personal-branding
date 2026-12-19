import { aggregate, type Snapshot } from "@/seo/model";
import { canRecommend, type CandidateForRecommendation } from "./view";

export type RoutineRun = "weekly" | "monthly";
export const routineRun = (value: unknown): RoutineRun | null => value === "weekly" || value === "monthly" ? value : null;

const calendar = (now: Date, zone: string) => now.toLocaleDateString("sv-SE", { timeZone: zone });
const dayMs = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

export function reviewWeek(now: Date) {
  const asOf = calendar(now, "Asia/Seoul");
  const day = Date.parse(asOf);
  const monday = day - ((new Date(day).getUTCDay() + 6) % 7) * dayMs;
  return { asOf, start: isoDay(monday), end: isoDay(monday + 6 * dayMs) };
}

interface ReviewCandidate extends CandidateForRecommendation {
  title: string;
  revisitOn: string | null;
}

export function weeklyReview<T extends ReviewCandidate>(
  rows: readonly { candidate: T; planId: string | null }[], publicIds: ReadonlySet<string>, now: Date,
) {
  const period = reviewWeek(now);
  const due: T[] = [];
  const evidence: T[] = [];
  const ready: T[] = [];
  const unavailable: T[] = [];
  const ordered = [...rows].sort((a, b) => b.candidate.checkedOn.localeCompare(a.candidate.checkedOn) || a.candidate.id.localeCompare(b.candidate.id));
  for (const { candidate, planId } of ordered) {
    if (planId || (candidate.action !== "improve" && candidate.action !== "link") || candidate.status === "excluded") continue;
    if (candidate.status === "held" && (!candidate.revisitOn || candidate.revisitOn > period.asOf)) continue;
    if (!candidate.targetContentId || !publicIds.has(candidate.targetContentId) ||
        (candidate.action === "link" && (!candidate.relatedContentId || !publicIds.has(candidate.relatedContentId)))) {
      unavailable.push(candidate);
    } else if (candidate.status === "held") {
      due.push(candidate);
    } else if (canRecommend(candidate, publicIds)) {
      ready.push(candidate);
    } else {
      evidence.push(candidate);
    }
  }
  due.sort((a, b) => a.revisitOn!.localeCompare(b.revisitOn!));
  return { period, due, evidence, ready, unavailable };
}

export function monthlySummary(snapshot: Snapshot | undefined, now: Date) {
  const [year, month] = calendar(now, "America/Los_Angeles").split("-").map(Number);
  const next = Date.UTC(year!, month! - 1, 1);
  const first = Date.UTC(year!, month! - 2, 1);
  const start = isoDay(first);
  const end = isoDay(next - dayMs);
  const days = (next - first) / dayMs;
  const dateRows = snapshot?.rows.filter(row => row.dimension === "date") ?? [];
  const rows = dateRows.filter(row => row.date >= start && row.date <= end);
  const observed = new Set(rows.map(row => row.date)).size;
  const latestDate = dateRows.reduce<string | null>((latest, row) => latest === null || row.date > latest ? row.date : latest, null);
  const base = { start, end, days, observed, latestDate };
  if (!snapshot) return { ...base, status: "no_snapshot", metrics: null } as const;
  if (start < snapshot.start) return { ...base, status: "outside_snapshot", metrics: null } as const;
  if (end > snapshot.end || (latestDate && end > latestDate)) {
    return { ...base, status: "awaiting_data", metrics: null } as const;
  }
  if (rows.length !== days || observed !== days) return { ...base, status: "missing_dates", metrics: null } as const;
  // The saved date dimension is a site total independent of query and page row limits.
  return { ...base, status: "complete", metrics: aggregate(rows) } as const;
}
