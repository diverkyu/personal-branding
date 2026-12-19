import "server-only";
import { trendBatch, type trendRequest } from "@/seo/strategy/research/naver";

const endpoint = "https://naverapihub.apigw.ntruss.com/search-trend/v1/search";
const maxBytes = 1024 * 1024;
const timeoutMs = 10_000;
type Request = ReturnType<typeof trendRequest>;
type Result = { data: ReturnType<typeof trendBatch> } |
  { error: "disabled" | "denied" | "limited" | "busy" | "failed"; retryAt?: number };

function configuration() {
  const { NODE_ENV, VERCEL, NAVER_TREND_ENABLED, NAVER_TREND_CLIENT_ID: id,
    NAVER_TREND_CLIENT_SECRET: secret, NAVER_TREND_BUDGET, NAVER_TREND_REMAINING } = process.env;
  const limit = Math.min(Number(NAVER_TREND_BUDGET), Number(NAVER_TREND_REMAINING));
  // One local development process only. Deployment requires a shared quota and lock.
  if (NODE_ENV === "production" || VERCEL || NAVER_TREND_ENABLED !== "true" ||
      !id?.trim() || !secret?.trim() || !Number.isSafeInteger(limit) || limit <= 0) return null;
  return { id, secret, limit };
}

export function trendEnabled() { return !!configuration(); }

async function boundedJson(res: Response) {
  if (!res.body || Number(res.headers.get("content-length")) > maxBytes) throw Error("size");
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let size = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    size += chunk.value.byteLength;
    if (size > maxBytes) throw Error("size");
    text += decoder.decode(chunk.value, { stream: true });
  }
  return JSON.parse(text + decoder.decode()) as unknown;
}

function retryTime(header: string | null) {
  if (!header) return;
  const now = Date.now();
  const at = /^\d+$/.test(header) ? now + Number(header) * 1000 : Date.parse(header);
  if (at > now && Number.isFinite(new Date(at).getTime())) return at;
}

export function createTrendClient() {
  let active: { body: string; promise: Promise<Result> } | undefined;
  let used = 0;
  let blockedUntil = 0;
  async function post(body: string, id: string, secret: string): Promise<Result> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(endpoint, {
        method: "POST", body, redirect: "error", cache: "no-store", signal: controller.signal,
        headers: { "Content-Type": "application/json", "X-NCP-APIGW-API-KEY-ID": id, "X-NCP-APIGW-API-KEY": secret },
      });
      if (res.status === 401 || res.status === 403) return { error: "denied" };
      if (res.status === 429) {
        const retryAt = retryTime(res.headers.get("retry-after"));
        blockedUntil = retryAt ?? Infinity;
        return { error: "limited", retryAt };
      }
      if (res.status !== 200) return { error: "failed" };
      const raw = await boundedJson(res);
      return { data: trendBatch(JSON.parse(body), raw, new Date()) };
    } catch {
      return { error: "failed" };
    } finally {
      clearTimeout(timer);
      controller.abort();
    }
  }
  return (request: Request): Promise<Result> => {
    const config = configuration();
    if (!config) return Promise.resolve({ error: "disabled" });
    const body = JSON.stringify(request);
    if (active) return active.body === body ? active.promise : Promise.resolve({ error: "busy" });
    if (blockedUntil > Date.now() || used >= config.limit)
      return Promise.resolve({ error: "limited", retryAt: Number.isFinite(blockedUntil) && blockedUntil > Date.now() ? blockedUntil : undefined });
    used++;
    const promise = post(body, config.id, config.secret).finally(() => { active = undefined; });
    active = { body, promise };
    return promise;
  };
}

export const fetchTrend = createTrendClient();
