import { expect, it } from "vitest";
import type { Metric, Snapshot } from "@/seo/model";
import { queryReport, queryRequest } from "./queries";

const now = new Date("2026-12-18T01:00:00Z");
const request = queryRequest("freediving", ["보홀", "교통"], 7, now);
const state = { configured: true, lastSuccess: now, lastAttempt: now, errorCode: null };
const item: Metric = { date: "2026-12-15", dimension: "query", key: "보홀 교통편", clicks: 1, impressions: 10, position: 4 };
const sample = (...rows: Metric[]): Snapshot => ({ start: "2026-11-01", end: "2026-12-17", truncated: false, rows });

it("PT 완료일을 쓰며 검색어별 합계에 페이지·날짜·중복 행이 섞이지 않는다", () => {
  expect(request).toMatchObject({ start: "2026-12-10", end: "2026-12-16" });
  const ai = { ...item, key: "AI 영상 제작기", clicks: 3, impressions: 17 };
  const snapshot = sample(item, item, ai,
    { ...item, date: request.end, position: 8, impressions: 30 },
    { ...item, dimension: "page", key: "https://example.test/보홀", clicks: 81, impressions: 800 },
    { ...ai, dimension: "page", key: "https://example.test/ai", clicks: 73, impressions: 700 },
    { ...item, dimension: "date", key: "", clicks: 200, impressions: 5000 }, { ...item, date: "2026-12-17" },
    { ...item, date: "2026-12-09" }, { ...item, key: "보홀 a@example.org" },
  );
  const result = queryReport(request, snapshot, state, now);
  expect(result).toMatchObject({ queryDays: 2, latest: request.end });
  expect(result.rows).toEqual([{ phrase: item.key, clicks: 2, impressions: 40, ctr: 0.05, position: 7, observedDays: 2 }]);
  const aiResult = queryReport(queryRequest("ai", ["ＡＩ 영상 제작기"], 7, now), snapshot, state, now);
  expect(aiResult.rows).toMatchObject([{ phrase: ai.key, clicks: 3, impressions: 17, observedDays: 1 }]);
  for (const report of [result, aiResult]) expect(JSON.stringify(report)).not.toContain("example");
});

it("클릭 충돌 시 해당 일자를 제외하고 노출 0은 보존한다", () => {
  const result = queryReport(request, sample(item, { ...item, clicks: 3 },
    { ...item, date: request.end, clicks: 0, impressions: 0, position: null }), state, now);
  expect(result).toMatchObject({ invalid: true, rows: [{ observedDays: 1, clicks: 0, impressions: 0, ctr: null, position: null }] });
});

it("수집 실패·지연·잘림을 동시에 표시하고 이전 관측값을 유지한다", () => {
  const snapshot = { ...sample({ ...item, date: "2026-12-14" }), truncated: true, end: "2026-12-14" };
  expect(queryReport(request, snapshot, { ...state, errorCode: "auth", lastSuccess: new Date("2026-12-15T00:00:00Z") }, now))
    .toMatchObject({ stale: true, attemptedAt: now.toISOString(), truncated: true, count: 1 });
  expect(queryReport(request, snapshot, { configured: false, lastSuccess: null, lastAttempt: null, errorCode: null }, now))
    .toMatchObject({ configured: false, hasSnapshot: false, queryDays: 0, rows: [], latest: null });
});

it("페이지와 사이트 일별 자료는 검색어 관측일이나 최신 기준일을 채우지 않는다", () => {
  const aiRequest = queryRequest("ai", ["AI 영상 제작기"], 28, now);
  const snapshot = sample(
    { ...item, date: "2026-12-02", key: "AI 영상 제작기" },
    { ...item, date: aiRequest.end, dimension: "page" },
    { ...item, date: aiRequest.end, dimension: "date", key: "" },
  );
  expect(queryReport(aiRequest, snapshot, state, now)).toMatchObject({
    hasSnapshot: true, queryDays: 1, latest: "2026-12-02", stale: true, rows: [{ observedDays: 1 }],
  });
  expect(queryReport(aiRequest, { ...snapshot, rows: snapshot.rows.slice(1) }, state, now)).toMatchObject({
    hasSnapshot: true, queryDays: 0, latest: null, rows: [],
  });
});

it("일치하는 표현만 노출순으로 제한하고 미관측을 0으로 만들지 않는다", () => {
  const rows = Array.from({ length: 33 }, (_, i) => ({ ...item, key: "보홀 " + i, impressions: i + 1 }));
  const result = queryReport(request, sample(...rows, { ...item, key: "코론" }), state, now);
  expect(result.count).toBe(33);
  expect(result.rows).toHaveLength(30);
  expect(result.rows[0]?.phrase).toBe("보홀 32");
  expect(queryReport(request, sample({ ...item, key: "코론" }), state, now).rows).toEqual([]);
});
