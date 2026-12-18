import { describe, expect, it, vi } from "vitest";
import { prepareBatch, type Batch, type Permission, type Sample } from "./batch";
import { researchInput } from "./input";

const now = new Date("2026-12-18T08:00:00Z");
const start = "2026-12-01", end = "2026-12-17";
const request = { field: "freediving", seeds: ["보홀", "보홀 교통"], start, end };
const allowed = new Set<Permission>(["read", "derive"]);
const batch: Batch = {
  id: "mock-1", provider: "fixture", product: "naver", version: "1",
  sourceUrl: "https://example.org/", start, end, latestDay: end, timeZone: "Asia/Seoul",
  fetchedAt: now.toISOString(), interval: "day", groups: ["보홀"], truncated: false,
  filters: { market: null, language: null, device: "all", age: "all", gender: "all", searchType: "web", match: null },
};
const sample: Sample = {
  phrase: "보홀", dimension: "group", start: end, end, metric: "interest", unit: "index", state: "observed", value: 0,
};
const gsc: Batch = { ...batch, product: "gsc", timeZone: "America/Los_Angeles", groups: [] };
const exposure: Sample = { ...sample, dimension: "query", metric: "impressions", unit: "count", value: 20 };

describe("P6-01 자체 질문과 비교어", () => {
  it("첫 표현을 보존하고 정규화된 중복만 합친다", () => {
    const result = researchInput({ ...request, seeds: ["ＡI  영상", "ai 영상", "AI 영상 제작"] }, end);
    expect(result.seeds).toEqual([{ original: "ＡI  영상", key: "ai 영상" }, { original: "AI 영상 제작", key: "ai 영상 제작" }]);
    expect(result).toMatchObject({ market: "KR", language: "ko" });
  });
  it.each([[], [" "], ["a".repeat(81)], ["가\n나"], ["a@example.org"], ["010-0000-0000"], Array(6).fill("가")].map(seeds => ({ seeds })))("거절할 입력 %#", ({ seeds }) => {
    expect(() => researchInput({ ...request, seeds }, end)).toThrow();
  });
  it("보이지 않는 문자와 호환 정규화 뒤 80자를 넘기는 입력을 거절한다", () => {
    for (const seed of ["AI\u2028영상", "AI\u202E영상", "\uFB03".repeat(27)]) {
      expect(() => researchInput({ ...request, seeds: [seed] }, end)).toThrow(/1~80자/);
    }
  });
  it.each([{ field: "unknown" }, { field: "constructor" }, { start: "2026-02-29" }, { end: "2026-12-18" }, { end: "2026-11-30" }])("범위 검사 %#", overrides => {
    expect(() => researchInput({ ...request, ...overrides }, end)).toThrow();
  });
});

describe("P6-01 검색 출처", () => {
  it("자료 최종일 이후의 관측과 조회 시점보다 미래인 요청을 막는다", () => {
    expect(prepareBatch({ ...gsc, latestDay: "2026-12-16" }, [exposure], allowed, now).rejected).toBe(1);
    expect(() => prepareBatch({ ...gsc, fetchedAt: "2026-12-17T02:00:00Z" }, [exposure], allowed, now)).toThrow();
    expect(() => prepareBatch({ ...batch, groups: ["AI", "ＡＩ"] }, [], allowed, now)).toThrow();
  });
  it("월별 횟수를 기간 평균으로 해석하지 않는다", () => {
    const source: Batch = { ...batch, product: "planner", interval: "month", groups: [] };
    const row = { ...exposure, metric: "monthlyAverage", unit: "estimate" };
    expect(prepareBatch(source, [row], allowed, now).rejected).toBe(1);
    expect(prepareBatch({ ...source, interval: "period" }, [row], allowed, now).rows[0]?.value).toBe(20);
  });
  it("지수 0과 누락·억제·비정상 수치를 구분한다", () => {
    for (const [state, value, expected] of [
      ["observed", 0, "observed"], ["suppressed", null, "suppressed"], ["missing", null, "missing"],
      ["observed", null, "invalid"], ["observed", 101, "invalid"], ["observed", NaN, "invalid"],
    ] as const) {
      const result = prepareBatch(batch, [{ ...sample, state, value }], allowed, now);
      expect(result.rows[0]).toMatchObject({ state: expected, value: expected === "observed" ? 0 : null });
      expect(result.canCompare).toBe(expected === "observed");
    }
  });
  it("자사 노출과 상대 지수를 서로 바꾸지 않는다", () => {
    const result = prepareBatch(gsc, [sample, exposure, { ...exposure, dimension: "page", value: 800 },
      { ...exposure, metric: "clicks", value: 1 }], allowed, now);
    expect(result.rows.map(row => row.metric)).toEqual(["impressions", "clicks"]);
    expect(result).toMatchObject({ rejected: 2, status: "partial", canCompare: false });
    expect(prepareBatch(batch, [exposure], allowed, now).rows).toEqual([]);
  });
  it("다른 그룹·기간의 행을 격리하고 반복된 정상 행은 한 번만 센다", () => {
    const result = prepareBatch(batch, [sample, sample, { ...sample, phrase: "세부" },
      { ...sample, start: "2027-01-01" }, { ...sample, unit: "count" }], allowed, now);
    expect(result.rows).toHaveLength(1);
    expect(result).toMatchObject({ rejected: 3, duplicates: 1, conflicts: 0 });
    expect(prepareBatch({ ...batch, groups: request.seeds }, [sample], allowed, now).status).toBe("partial");
  });
  it("같은 키에 상충하는 값이 있으면 마지막 행으로 덮지 않는다", () => {
    const result = prepareBatch(batch, [sample, { ...sample, phrase: " 보홀 ", value: 77 }, sample], allowed, now);
    expect(result).toMatchObject({
      duplicates: 1, conflicts: 1, rows: [{ state: "invalid", value: null, reason: "conflicting_duplicate" }],
    });
  });
  it("월간 범위를 유지하고 역전된 범위를 무효화한다", () => {
    const planner: Batch = { ...batch, product: "planner", groups: [], interval: "period" };
    const row = { ...exposure, start, metric: "monthlyRange", unit: "range" };
    expect(prepareBatch(planner, [{ ...row, value: [10, 100] }], allowed, now).rows[0]?.value).toEqual([10, 100]);
    expect(prepareBatch(planner, [{ ...row, value: [100, 10] }], allowed, now).canCompare).toBe(false);
    expect(prepareBatch(planner, [{ ...row, state: "suppressed", value: [0, 9] }], allowed, now).rows[0])
      .toMatchObject({ state: "suppressed", value: null, bounds: [0, 9] });
  });
  it("72시간 초과·자료 지연과 마지막 성공 후 실패를 구분한다", () => {
    const old = { ...gsc, fetchedAt: "2026-12-15T07:59:59Z", end: "2026-12-14", latestDay: "2026-12-14" };
    const row = { ...exposure, start: old.end, end: old.end };
    expect(prepareBatch(old, [row], allowed, now).status).toBe("stale");
    expect(prepareBatch({ ...old, fetchedAt: "2026-12-15T08:00:00Z" }, [row], allowed, now).status).toBe("ready");
    expect(prepareBatch({ ...gsc, latestDay: start }, [{ ...exposure, start, end: start }], allowed, now).status).toBe("stale");
    expect(prepareBatch(gsc, [exposure], allowed, now, "rate_limited")).toMatchObject({
      status: "rate_limited", rows: [{ value: 20 }], canCompare: false,
    });
  });
  it("읽기와 파생 권한을 분리하고 불완전한 자료에는 순위를 매기지 않는다", () => {
    expect(prepareBatch(batch, [sample], new Set(), now)).toMatchObject({ status: "denied", rows: [], batch: null });
    expect(prepareBatch(batch, [sample], new Set(["read"]), now).canCompare).toBe(false);
    expect(prepareBatch(null, [], allowed, now).status).toBe("unavailable");
    expect(prepareBatch({ ...gsc, truncated: true }, [exposure], allowed, now).canCompare).toBe(false);
    expect(prepareBatch(batch, [sample], allowed, now, "denied").rows).toEqual([]);
  });
});

describe("P6-01 보홀 교통편과 AI 영상 제작기 합성 표본", () => {
  const bohol = "보홀 교통편";
  const ai = "AI 영상 제작기";

  it("두 주제의 요청과 운영자 질문·Google 검색어·네이버 그룹을 구별하며 외부 호출 없이 읽는다", () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(() => { throw new Error("unexpected network request"); });
    try {
      expect(researchInput({ ...request, seeds: [bohol, "  보홀   교통편  ", "보홀 심야 이동"] }, end).seeds.map(s => s.key))
        .toEqual([bohol, "보홀 심야 이동"]);
      expect(researchInput({ ...request, field: "ai", seeds: [ai, "ＡＩ 영상 제작기", "인물 일관성"] }, end).seeds.map(s => s.key))
        .toEqual(["ai 영상 제작기", "인물 일관성"]);

      const notes: Batch = { ...batch, product: "operator", groups: [], sourceUrl: null };
      const question: Sample = { ...exposure, phrase: ai, metric: "question", unit: "text", value: "장면마다 인물을 어떻게 유지할까?" };
      expect(prepareBatch(notes, [question], allowed, now)).toMatchObject({
        status: "ready", canCompare: false, rows: [{ state: "observed", unit: "text", value: question.value }],
      });
      expect(prepareBatch(gsc, [{ ...exposure, phrase: bohol, value: 24 }], allowed, now))
        .toMatchObject({ rows: [{ dimension: "query", metric: "impressions", value: 24 }], batch: { filters: { market: null } } });
      const trend = prepareBatch({ ...batch, groups: [bohol, ai] }, [
        { ...sample, phrase: bohol }, { ...sample, phrase: ai, state: "missing", value: null },
      ], allowed, now);
      expect(trend.rows).toMatchObject([
        { metric: "interest", unit: "index", state: "observed", value: 0 },
        { metric: "interest", unit: "index", state: "missing", value: null },
      ]);
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      fetch.mockRestore();
    }
  });

  it("완료 월의 검색 횟수 0과 AI 누락을 보존하고 정규화한 반복 행을 한 번만 센다", () => {
    const november = { start: "2026-11-01", end: "2026-11-30" };
    const monthly: Batch = { ...batch, ...november, latestDay: november.end, product: "planner", interval: "month", groups: [] };
    const zero: Sample = { ...exposure, ...november, phrase: bohol, metric: "monthly", value: 0 };
    const missing: Sample = { ...zero, phrase: ai, state: "missing", value: null };
    const result = prepareBatch(monthly, [zero, { ...zero, phrase: "보홀　교통편" }, missing], allowed, now);
    expect(result).toMatchObject({ status: "partial", duplicates: 1, conflicts: 0, rows: [
      { original: bohol, metric: "monthly", unit: "count", state: "observed", value: 0, reason: null },
      { original: ai, metric: "monthly", state: "missing", value: null, reason: "missing" },
    ] });
    expect(prepareBatch(monthly, [{ ...zero, end: "2026-11-29" }], allowed, now).rejected).toBe(1);
    expect(prepareBatch({ ...monthly, interval: "period" }, [
      { ...zero, metric: "monthlyAverage", unit: "estimate", value: 2.5 },
    ], allowed, now).rows[0]?.value).toBe(2.5);
  });
});
