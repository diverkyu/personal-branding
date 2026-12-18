import { expect, it } from "vitest";
import type { Metric, Snapshot } from "@/seo/model";
import { monthlySummary, reviewWeek, routineRun, weeklyReview } from "./routines";

const monday = new Date("2026-12-13T15:00Z");
const publicIds = new Set(["story", "related"]);
const base = { title: "교통편", field: "freediving", action: "improve", source: "public_review", evidence: "기준 점검",
  checkedOn: "2026-12-06", status: "pending", targetContentId: "story", relatedContentId: null, revisitOn: null };
const at = (id: string, patch: Partial<Omit<typeof base, "revisitOn" | "relatedContentId"> & {
  revisitOn: string | null; relatedContentId: string | null;
}> = {}, planId: string | null = null) => ({ candidate: { ...base, ...patch, id }, planId });

it("uses a Monday-start KST week and includes overdue holds once without changing their state", () => {
  expect(reviewWeek(new Date(monday.getTime() - 1))).toEqual({ asOf: "2026-12-13", start: "2026-12-07", end: "2026-12-13" });
  const rows = [
    at("today", { status: "held", revisitOn: "2026-12-14" }),
    at("past", { status: "held", revisitOn: "2026-12-04" }),
    at("no-date", { status: "held" }), at("later", { status: "held", revisitOn: "2026-12-15" }),
    at("pending"), at("ready", { status: "reviewed" }),
    at("missing-link", { status: "reviewed", action: "link", relatedContentId: "private" }),
    at("adopted", { status: "reviewed" }, "plan"), at("excluded", { status: "excluded" }), at("new", { action: "new" }),
  ];
  const first = weeklyReview(rows, publicIds, monday);
  expect(first.period).toEqual({ asOf: "2026-12-14", start: "2026-12-14", end: "2026-12-20" });
  expect(first.due.map(c => c.id)).toEqual(["past", "today"]);
  expect(first.evidence.map(c => c.id)).toEqual(["pending"]);
  expect(first.ready.map(c => c.id)).toEqual(["ready"]);
  expect(first.unavailable.map(c => c.id)).toEqual(["missing-link"]);
  expect(first.due.every(c => c.status === "held")).toBe(true);
  expect(weeklyReview(rows.reverse(), publicIds, monday)).toEqual(first);
  expect(routineRun(["weekly"])).toBeNull();
});

const monthRows: Metric[] = Array.from({ length: 30 }, (_, index) => ({
  date: "2026-11-" + String(index + 1).padStart(2, "0"),
  dimension: "date", key: "", clicks: 0, impressions: 10, position: 4,
}));
const november: Snapshot = {
  start: "2026-10-01", end: "2026-12-10", truncated: true,
  rows: [...monthRows, { ...monthRows[0]!, dimension: "query", key: "시험", clicks: 9 }],
};
const december = new Date("2026-12-14T00:00Z");

it("summarizes only the complete previous Pacific calendar month without summing page or query rows", () => {
  expect(monthlySummary(november, december)).toEqual({
    start: "2026-11-01", end: "2026-11-30", days: 30, observed: 30, latestDate: "2026-11-30", status: "complete",
    metrics: { clicks: 0, impressions: 300, ctr: 0, position: 4 },
  });
  expect(monthlySummary(undefined, new Date("2026-12-01T07:59Z"))).toMatchObject({ start: "2026-10-01", end: "2026-10-31" });
  expect(monthlySummary(undefined, new Date("2026-12-01T08:00Z"))).toMatchObject({ start: "2026-11-01", end: "2026-11-30" });
  expect(monthlySummary(undefined, new Date("2028-03-15T00:00Z"))).toMatchObject({ start: "2028-02-01", end: "2028-02-29", days: 29 });
});

it("distinguishes missing, delayed, truncated-in-time, and duplicate dates from recorded zero", () => {
  expect(monthlySummary(undefined, december).status).toBe("no_snapshot");
  expect(monthlySummary({ ...november, start: "2026-11-03" }, december).status).toBe("outside_snapshot");
  expect(monthlySummary({ ...november, rows: monthRows.slice(0, -1) }, december).status).toBe("awaiting_data");
  expect(monthlySummary({ ...november, rows: monthRows.slice(1) }, december)).toMatchObject({ status: "missing_dates", observed: 29, metrics: null });
  expect(monthlySummary({ ...november, rows: [...monthRows, monthRows[0]!] }, december)).toMatchObject({ status: "missing_dates", observed: 30, metrics: null });
});
