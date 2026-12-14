import { expect, it } from "vitest";
import type { Snapshot } from "@/seo/model";
import { compareGooglePage, performanceDays } from "./performance";

const url = "https://example.test/story/bohol";
const days = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].map(date => "2026-11-" + String(date).padStart(2, "0"));
const snapshot: Snapshot = {
  start: "2026-11-01", end: "2026-11-28", truncated: false,
  rows: days.flatMap((date, index) => {
    const metric = { date, clicks: index < 7 ? 0 : 2, impressions: index < 7 ? 0 : 10, position: index < 7 ? null : 4 };
    return [{ ...metric, dimension: "date", key: "" }, { ...metric, dimension: "page", key: url }];
  }),
};
// 00:30 UTC is still November 8 in California, including after the DST change.
const change = { kind: "updated", at: new Date("2026-11-09T00:30Z"), previous: new Date("2026-10-20T23:00Z") } as const;
const now = new Date("2026-11-29T12:00Z");

it("omits the Pacific event day and compares exactly seven observed days on each side", () => {
  const value = compareGooglePage(change, 7, url, snapshot, now);
  expect(value.eventDay).toBe("2026-11-08");
  expect(value.before).toMatchObject({ start: "2026-11-01", end: "2026-11-07", observed: 7, status: "complete", metrics: { clicks: 0, impressions: 0, ctr: null } });
  expect(value.after).toMatchObject({ start: "2026-11-09", end: "2026-11-15", observed: 7, status: "complete", metrics: { clicks: 14, impressions: 70, ctr: 0.2, position: 4 } });
  expect(value.delta).toEqual({ clicks: 14, impressions: 70, ctr: null, position: null });
});

it("keeps a new publication's baseline unavailable even when an old URL has rows", () => {
  const value = compareGooglePage({ ...change, kind: "published", previous: null }, 7, url, snapshot, now);
  expect(value.before).toMatchObject({ status: "no_baseline", observed: 0, metrics: null });
  expect(value.after.status).toBe("complete");
  expect(value.delta).toBeNull();
});

it("rejects incomplete, ambiguous, truncated, delayed, out-of-range, or contaminated windows", () => {
  const result = (source?: Snapshot) => compareGooglePage(change, 7, url, source, now);
  const missing = snapshot.rows.find(row => row.dimension === "page" && row.date === "2026-11-14")!;
  const rows = snapshot.rows.filter(row => row !== missing).concat({ ...missing, key: url + "-old" });
  expect(result({ ...snapshot, rows }).after).toMatchObject({ observed: 6, status: "missing_dates", metrics: null });
  expect(result({ ...snapshot, rows: [...snapshot.rows, missing] }).delta).toBeNull();
  expect(result({ ...snapshot, end: "2026-11-13" }).after.status).toBe("awaiting_data");
  expect(result({ ...snapshot, truncated: true }).before.status).toBe("truncated");
  expect(result(undefined).before.status).toBe("no_snapshot");
  expect(compareGooglePage(change, 90, url, snapshot, now).before.status).toBe("outside_snapshot");
  expect(compareGooglePage(change, 28, url, snapshot, now).after.status).toBe("open_period");
  expect(compareGooglePage({ ...change, previous: new Date("2026-11-05T23:00Z") }, 7, url, snapshot, now).before.status).toBe("previous_change");
  expect(performanceDays(["7"])).toBe(28);
});
