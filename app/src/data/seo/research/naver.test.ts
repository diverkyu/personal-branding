import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { trendRequest } from "@/seo/strategy/research/naver";
import { createTrendClient } from "./naverServer";

vi.mock("server-only", () => ({}));

const now = new Date("2026-12-17T15:00:00Z");
const request = trendRequest("freediving", ["보홀", "보홀 프리다이빙"], 7, now);
const reply = () => ({
  startDate: "2026-12-11", endDate: "2026-12-17", timeUnit: "date",
  results: request.keywordGroups.map(({ groupName, keywords }) => ({
    title: groupName, keywords: [...keywords],
    data: Array.from({ length: 7 }, (_, i) => ({ period: "2026-12-" + (11 + i), ratio: i === 6 ? 100 : i * 1.5 })),
  })),
});
const http = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  vi.stubGlobal("fetch", http);
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("NAVER_TREND_ENABLED", "true");
  vi.stubEnv("NAVER_TREND_CLIENT_ID", "fixture-id");
  vi.stubEnv("NAVER_TREND_CLIENT_SECRET", "fixture-secret");
  vi.stubEnv("NAVER_TREND_BUDGET", "2");
  vi.stubEnv("NAVER_TREND_REMAINING", "3");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  http.mockReset();
});

it("KST 완료일만 포함하고 한 요청에 최대 5개 표현을 보낸다", () => {
  expect(request).toMatchObject({ startDate: "2026-12-11", endDate: "2026-12-17", timeUnit: "date" });
  expect(trendRequest("ai", ["AI", "ＡＩ", "영상", "자막", "편집"], 90, now).keywordGroups).toHaveLength(4);
  expect(() => trendRequest("ai", Array(6).fill("영상"), 7, now)).toThrow();
  expect(() => trendRequest("ai", ["영상"], 7, new Date("2016-01-03"))).toThrow();
});

it("고정 호스트에만 보내며 응답 순서와 무관하게 지수 0을 보존한다", async () => {
  const payload = reply();
  payload.results.reverse();
  http.mockResolvedValueOnce(Response.json(payload));
  const result = await createTrendClient()(request);
  expect(http).toHaveBeenCalledWith("https://naverapihub.apigw.ntruss.com/search-trend/v1/search",
    expect.objectContaining({ redirect: "error", cache: "no-store", method: "POST", body: JSON.stringify(request) }));
  expect(result).toMatchObject({ data: { status: "ready", canCompare: false } });
  if (!("data" in result)) throw Error();
  expect(result.data.rows).toHaveLength(14);
  expect(result.data.rows[0]).toMatchObject({ value: 0, unit: "index", dimension: "group" });
  expect(JSON.stringify(result)).not.toContain("fixture");
});

it("날짜가 비면 누락으로 남긴다", async () => {
  const payload = reply();
  payload.results[0]!.data.shift();
  http.mockResolvedValueOnce(Response.json(payload));
  const result = await createTrendClient()(request);
  if (!("data" in result)) throw Error();
  expect(result.data.status).toBe("partial");
  expect(result.data.rows[0]).toMatchObject({ state: "missing", value: null });
});

it.each(["scope","title","keyword","duplicate","period","ratio","missing","date"])("응답 불일치 %s", async kind => {
  const p = reply();
  const g = p.results[0]!;
  if (kind === "scope") p.timeUnit = "week";
  if (kind === "title") g.title = "다른 그룹";
  if (kind === "keyword") g.keywords.push("기타");
  if (kind === "duplicate") p.results[1] = g;
  if (kind === "period") g.data.push(g.data[0]!);
  if (kind === "ratio") g.data[0]!.ratio = 101;
  if (kind === "missing") p.results.pop();
  if (kind === "date") g.data[0]!.period = "2026-12-18";
  http.mockResolvedValueOnce(Response.json(p));
  expect(await createTrendClient()(request)).toEqual({ error: "failed" });
});

it.each([401, 403, 500, 503])("HTTP %i 응답 본문과 인증 정보를 노출하지 않는다", async status => {
  http.mockResolvedValueOnce(new Response("fixture-secret", { status }));
  expect(await createTrendClient()(request)).toEqual({ error: status < 500 ? "denied" : "failed" });
  expect(http).toHaveBeenCalledTimes(1);
});

it("429 이후 재시도 시각까지 대기하고 자동 재호출하지 않는다", async () => {
  const client = createTrendClient();
  http.mockResolvedValueOnce(new Response(null, { status: 429, headers: { "retry-after": "60" } }));
  const result = await client(request);
  expect(result).toEqual({ error: "limited", retryAt: now.getTime() + 60000 });
  expect(await client(request)).toEqual(result);
  vi.advanceTimersByTime(60000);
  expect(http).toHaveBeenCalledTimes(1);
});

it.each(["NAVER_TREND_ENABLED", "NAVER_TREND_CLIENT_SECRET", "NAVER_TREND_CLIENT_ID", "NAVER_TREND_BUDGET", "NAVER_TREND_REMAINING"])("설정 누락 %s", async name => {
  vi.stubEnv(name, undefined);
  expect(await createTrendClient()(request)).toEqual({ error: "disabled" });
  expect(http).not.toHaveBeenCalled();
});

it("운영 환경은 차단한다", async () => {
  vi.stubEnv("NODE_ENV", "production");
  expect(await createTrendClient()(request)).toEqual({ error: "disabled" });
  expect(http).not.toHaveBeenCalled();
});

it.each(["NAVER_TREND_BUDGET", "NAVER_TREND_REMAINING"])("중복 요청 공유, 동시 요청 차단과 한도 %s", async name => {
  vi.stubEnv(name, "1");
  const client = createTrendClient();
  http.mockResolvedValueOnce(Response.json(reply()));
  const first = client(request);
  expect(client(request)).toBe(first);
  expect(await client(trendRequest("ai", ["AI"], 7, now))).toEqual({ error: "busy" });
  await first;
  expect(await client(request)).toEqual({ error: "limited" });
  expect(http).toHaveBeenCalledTimes(1);
});

it("10초 후 요청을 중단한다", async () => {
  http.mockImplementationOnce((_, init) => new Promise((_, reject) => {
    init?.signal?.addEventListener("abort", () => reject(Error("fixture-secret")));
  }));
  const result = createTrendClient()(request);
  await vi.advanceTimersByTimeAsync(10000);
  expect(await result).toEqual({ error: "failed" });
});

it("크기 헤더가 없는 1MiB 초과 응답도 거부한다", async () => {
  http.mockResolvedValueOnce(new Response(" ".repeat(1024 * 1024) + JSON.stringify(reply())));
  expect(await createTrendClient()(request)).toEqual({ error: "failed" });
});
