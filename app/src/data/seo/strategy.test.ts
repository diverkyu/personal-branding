import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import type { AdminDb } from "@/data/admin/db";
import { auditLog, contents, seoStrategyCandidates, seoStrategyPlans, seoSync } from "@/db/schema";
import { connection } from "./providers";
import {
  createStrategyCandidate, createStrategyPlan, listStrategyCandidates, listStrategyPlans,
  readStrategyGooglePage, reviewStrategyCandidate, saveStrategyBrief, saveStrategyCandidate,
} from "./strategy";

vi.mock("server-only", () => ({}));

const admin = { userId: "strategy-test", name: "시험 관리자", email: "seo@example.test" };
const now = new Date("2026-12-13T09:00:00Z");
const input = {
  field: "ai", title: "제작 과정", question: "AI 인물 일관성 방법",
  action: "new", source: "operator_question", evidence: "직접 확인한 제작 질문", checkedOn: "2026-12-13",
};
let client: PGlite;
let db: AdminDb;
beforeAll(async () => {
  client = new PGlite();
  const driver = drizzle({ client });
  await migrate(driver, { migrationsFolder: resolve(__dirname, "../../../drizzle") });
  db = driver as unknown as AdminDb;
});
afterAll(async () => { await client.close(); });

it("후보 정규화, 동시 채택, 재요청, 브리프 버전 및 활동 기록", async () => {
  const saved = await Promise.all([
    createStrategyCandidate(db, admin, input, now),
    createStrategyCandidate(db, admin, { ...input, question: "  ＡＩ  인물 일관성 방법 " }, now),
  ]);
  expect(new Set(saved.map(row => row.id)).size).toBe(1);
  expect(saved.filter(row => row.created)).toHaveLength(1);
  const candidate = saved[0]!;
  const adopted = await Promise.all([1, 2, 3].map(() => createStrategyPlan(db, admin, candidate.id, candidate.version, "제작 기록 확인")));
  expect(new Set(adopted.map(row => row.id)).size).toBe(1);
  expect(adopted.filter(row => row.created)).toHaveLength(1);
  const plan = adopted[0]!;
  expect(await saveStrategyBrief(db, admin, plan.id, 1, "수정한 브리프")).toEqual({ id: plan.id, version: 2 });
  await expect(saveStrategyBrief(db, admin, plan.id, 1, "낡은 요청")).rejects.toThrow("새로고침");
  await expect(reviewStrategyCandidate(db, admin, candidate.id, 2, { status: "held", reason: "재검토" })).rejects.toThrow("새로고침");
  expect(await listStrategyPlans(db, admin)).toMatchObject([{ plan: { id: plan.id, brief: "수정한 브리프", contentId: null } }]);
  expect(await listStrategyCandidates(db, admin)).toMatchObject([{ candidate: { id: candidate.id }, planId: plan.id }]);
  const events = await db.select().from(auditLog);
  expect(events.filter(row => row.action === "seo.strategy.plan.create" && row.targetId === plan.id)).toHaveLength(1);
  expect(events.filter(row => row.targetId === plan.id).every(row => !JSON.stringify(row.meta).includes("브리프"))).toBe(true);
});

it("보류, 낡은 버전 거부, 재검토, 공개 Story 연결과 삭제 후 기획 보존", async () => {
  const [story] = await db.insert(contents).values({
    type: "story", slug: "test-transport", title: "교통편", body: { type: "doc" },
    status: "scheduled", publishAt: new Date("2026-12-12T12:00:00Z"), createdBy: admin.userId, updatedBy: admin.userId,
  }).returning();
  const target = { ...input, field: "freediving", question: "교통편 선택", action: "improve", source: "public_review", targetContentId: story!.id };
  const candidate = await createStrategyCandidate(db, admin, target, now);
  const held = await reviewStrategyCandidate(db, admin, candidate.id, 1, { status: "held", reason: "요금 확인", revisitOn: "2026-12-20" });
  await expect(createStrategyPlan(db, admin, candidate.id, held.version, "보완")).rejects.toThrow("새로고침");
  await expect(reviewStrategyCandidate(db, admin, candidate.id, 1, { status: "pending" })).rejects.toThrow("새로고침");
  const pending = await reviewStrategyCandidate(db, admin, candidate.id, held.version, { status: "pending" });
  const updated = await saveStrategyCandidate(db, admin, candidate.id, pending.version, { ...target, evidence: "비교 기준 확인" }, now);
  const ready = await reviewStrategyCandidate(db, admin, candidate.id, updated.version, { status: "reviewed" });
  const plan = await createStrategyPlan(db, admin, candidate.id, ready.version, "비교표 추가", now);
  expect((await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.id, plan.id)))[0]).toMatchObject({ contentId: story!.id, everLinked: true });
  expect((await db.select().from(contents).where(eq(contents.id, story!.id)))[0]).toEqual(story);
  await db.delete(contents).where(eq(contents.id, story!.id));
  expect((await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.id, plan.id)))[0]).toMatchObject({
    contentId: null, everLinked: true,
  });
});

it("활동 기록 저장 실패 시 채택과 후보 버전을 함께 롤백한다", async () => {
  const candidate = await createStrategyCandidate(db, admin, { ...input, question: "롤백 확인" }, now);
  await db.execute(sql`alter table audit_log add constraint test_strategy_audit_failure check (actor_id <> 'blocked-strategy-test')`);
  try {
    await expect(createStrategyPlan(db, { ...admin, userId: "blocked-strategy-test" }, candidate.id, 1, "시험")).rejects.toThrow();
    const [row] = await db.select().from(seoStrategyCandidates).where(eq(seoStrategyCandidates.id, candidate.id));
    expect(row?.version).toBe(1);
    expect(await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.candidateId, candidate.id))).toHaveLength(0);
  } finally {
    await db.execute(sql`alter table audit_log drop constraint test_strategy_audit_failure`);
  }
});

it("Google 저장본에서 같은 페이지의 행만 읽고 미관측과 실제 0을 구분한다", async () => {
  const origin = "https://example.test";
  const env = { SEO_GOOGLE_PROPERTY: origin + "/" };
  const scope = connection("google", env).scope;
  const storedAt = new Date("2026-12-07T02:30:00Z");
  const snapshot = { start: "2026-11-12", end: "2026-12-06", truncated: true, rows: [
    { date: "2026-12-04", dimension: "page" as const, key: origin + "/story/one/", clicks: 0, impressions: 0, position: null },
    { date: "2026-12-05", dimension: "page" as const, key: "https://other.test/story/one", clicks: 9, impressions: 10, position: 1 },
    { date: "2026-12-06", dimension: "query" as const, key: origin + "/story/one", clicks: 2, impressions: 9, position: 5 },
  ] };
  await db.insert(seoSync).values({ engine: "google", scope, snapshot, succeededAt: storedAt, errorCode: "auth" });
  expect(await readStrategyGooglePage(db, admin, origin, "/story/one#head", 28, now, env)).toMatchObject({
    configured: false, hasSnapshot: true, lastSuccess: storedAt, errorCode: "auth", truncated: true,
    metrics: { clicks: 0, impressions: 0, ctr: null, position: null }, latestDate: "2026-12-06", latestPageDate: "2026-12-04",
  });
  expect(await readStrategyGooglePage(db, admin, origin, "/story/two", 28, now, env))
    .toMatchObject({ hasSnapshot: true, metrics: null, latestPageDate: null });
  expect(await readStrategyGooglePage(db, admin, origin, "/story/one", 28, now, {})).toMatchObject({ hasSnapshot: false, metrics: null });
  await expect(readStrategyGooglePage(db, admin, origin, "https://other.test/story/one", 28, now, env)).rejects.toThrow("허용되지 않은");
  expect((await db.select().from(seoSync).where(eq(seoSync.scope, scope)))[0]?.snapshot).toEqual(snapshot);
});
