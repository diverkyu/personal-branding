import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { EMPTY_BODY } from "@/content/body";
import type { AdminDb } from "@/data/admin/db";
import { auditLog, contents, seoStrategyCandidates, seoStrategyPlans, seoSync } from "@/db/schema";
import { connection } from "./providers";
import {
  createStrategyCandidate, createStrategyFollowUp, createStrategyPlan, listStrategyCandidates, listStrategyPlans,
  openStrategyPlanContent, readStrategyGooglePage, reviewStrategyCandidate, saveStrategyBrief, saveStrategyCandidate,
} from "./strategy";
import { readStrategyPublicChange } from "./strategyPerformance";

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
  const events = await db.select().from(auditLog);
  expect(await openStrategyPlanContent(db, admin, plan.id, plan.version, "open"))
    .toEqual({ contentId: story!.id, created: false });
  expect((await db.select().from(contents).where(eq(contents.id, story!.id)))[0]).toEqual(story);
  expect(await db.select().from(auditLog)).toEqual(events);
  await db.update(contents).set({ deletedAt: now }).where(eq(contents.id, story!.id));
  await expect(openStrategyPlanContent(db, admin, plan.id, plan.version, "open")).rejects.toThrow("휴지통");
  await db.update(contents).set({ deletedAt: null }).where(eq(contents.id, story!.id));
  expect(await openStrategyPlanContent(db, admin, plan.id, plan.version, "open"))
    .toEqual({ contentId: story!.id, created: false });
  await db.delete(contents).where(eq(contents.id, story!.id));
  expect((await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.id, plan.id)))[0]).toMatchObject({
    contentId: null, everLinked: true,
  });
  await expect(openStrategyPlanContent(db, admin, plan.id, plan.version, "create")).rejects.toThrow("연결된 글을 찾을 수 없습니다");
});

it("신규 기획은 Story 초안을 한 건만 만들고 이전 요청으로도 같은 글을 연다", async () => {
  const candidate = await createStrategyCandidate(db, admin, { ...input, title: "AI 영상 제작기", question: "제작기 초안 검증" }, now);
  const plan = await createStrategyPlan(db, admin, candidate.id, candidate.version, "기획 브리프", now);
  await expect(openStrategyPlanContent(db, admin, plan.id, plan.version, "open")).rejects.toThrow("연결된 글");
  await expect(openStrategyPlanContent(db, admin, plan.id, plan.version + 1, "create")).rejects.toThrow("새로고침");

  const opened = await Promise.all(Array.from({ length: 8 }, () =>
    openStrategyPlanContent(db, admin, plan.id, plan.version, "create")));
  const [created] = opened.filter(result => result.created);
  expect(opened.filter(result => result.created)).toHaveLength(1);
  expect(new Set(opened.map(result => result.contentId))).toEqual(new Set([created!.contentId]));
  const [story] = await db.select().from(contents).where(eq(contents.id, created!.contentId));
  expect(story).toMatchObject({ type: "story", status: "draft", title: "AI 영상 제작기", body: EMPTY_BODY, publishAt: null });
  const reopen = { contentId: story!.id, created: false };
  expect(await openStrategyPlanContent(db, admin, plan.id, plan.version, "create")).toEqual(reopen);
  expect(await openStrategyPlanContent(db, admin, plan.id, plan.version + 1, "open")).toEqual(reopen);
  const [saved] = await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.id, plan.id));
  expect(saved).toMatchObject({ contentId: story!.id, everLinked: true, brief: "기획 브리프", version: plan.version + 1 });
  const events = await db.select().from(auditLog);
  expect(events.filter(event => event.action === "content.create" && event.targetId === story!.id)).toHaveLength(1);
  expect(events.filter(event => event.action === "seo.strategy.plan.link" && event.targetId === plan.id)).toHaveLength(1);
  await db.delete(contents).where(eq(contents.id, story!.id));
  await expect(openStrategyPlanContent(db, admin, plan.id, plan.version + 1, "create")).rejects.toThrow("연결된 글을 찾을 수 없습니다");
});

it("초안 활동 기록을 저장할 수 없으면 Story와 기획 연결을 함께 롤백한다", async () => {
  const candidate = await createStrategyCandidate(db, admin, { ...input, question: "초안 연결 롤백 확인" }, now);
  const plan = await createStrategyPlan(db, admin, candidate.id, candidate.version, "검증", now);
  const blocked = { ...admin, userId: "blocked-strategy-draft" };
  await db.execute(sql`alter table audit_log add constraint test_draft_audit_failure check (actor_id <> 'blocked-strategy-draft')`);
  try {
    await expect(openStrategyPlanContent(db, blocked, plan.id, plan.version, "create")).rejects.toThrow();
    expect(await db.select().from(contents).where(eq(contents.createdBy, blocked.userId))).toHaveLength(0);
    const [saved] = await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.id, plan.id));
    expect(saved).toMatchObject({ contentId: null, everLinked: false, version: plan.version });
  } finally {
    await db.execute(sql`alter table audit_log drop constraint test_draft_audit_failure`);
  }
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

it("공개·수정 반영 기록만 선택하고 기획에서 검토 대기 후보를 한 건만 등록한다", async () => {
  const publishedAt = new Date("2026-10-05T09:00Z");
  const [story] = await db.insert(contents).values({
    type: "story", slug: "test-followup", title: "보홀 교통편", body: {}, status: "published", publishedAt,
    createdBy: admin.userId, updatedBy: admin.userId,
  }).returning();
  const context = { id: story!.id, status: "published", publishedAt, publishAt: null };
  const plannedAt = new Date("2026-11-01T09:00Z");
  expect(await readStrategyPublicChange(db, context, plannedAt, now)).toBeNull();
  const savedDraftAt = new Date("2026-11-28T09:00Z");
  const modifiedAt = new Date("2026-11-15T09:00Z");
  await db.insert(auditLog).values([
    { actorId: admin.userId, action: "content.save", targetType: "content", targetId: story!.id, at: savedDraftAt, meta: { draft: true } },
    { actorId: admin.userId, action: "content.publish_draft", targetType: "content", targetId: story!.id, at: modifiedAt },
  ]);
  expect(await readStrategyPublicChange(db, context, plannedAt, now)).toEqual({ kind: "updated", at: modifiedAt, previous: publishedAt });
  const scheduled = { id: story!.id, status: "scheduled", publishedAt: null, publishAt: savedDraftAt };
  expect(await readStrategyPublicChange(db, scheduled, plannedAt, now)).toEqual({ kind: "published", at: savedDraftAt, previous: null });
  expect(await readStrategyPublicChange(db, { ...context, status: "archived" }, plannedAt, now)).toBeNull();

  const owner = await createStrategyCandidate(db, admin, {
    ...input, field: "freediving", question: "보홀 공항 이동은?", action: "improve", source: "public_review", targetContentId: story!.id,
  }, now);
  const reviewed = await reviewStrategyCandidate(db, admin, owner.id, owner.version, { status: "reviewed" });
  const plan = await createStrategyPlan(db, admin, owner.id, reviewed.version, "요금 비교", now);
  const next = { title: "저녁 교통편 점검", question: "늦은 도착에는?", evidence: "야간 요금 안내가 빠져 있다." };
  const allowed = new Set([story!.id]);
  await expect(createStrategyFollowUp(db, admin, plan.id, plan.version, next, new Set(), now)).rejects.toThrow("공개된");
  const results = await Promise.all(Array.from({ length: 4 }, () => createStrategyFollowUp(db, admin, plan.id, plan.version, next, allowed, now)));
  expect(results.filter(result => result.created)).toHaveLength(1);
  const id = results[0]!.id;
  expect(new Set(results.map(result => result.id))).toEqual(new Set([id]));
  const [followUp] = await db.select().from(seoStrategyCandidates).where(eq(seoStrategyCandidates.id, id));
  expect(followUp).toMatchObject({ action: "improve", targetContentId: story!.id, followUpPlanId: plan.id, status: "pending" });
  const held = await reviewStrategyCandidate(db, admin, id, followUp!.version, { status: "held", reason: "요금 확인 전" });
  await reviewStrategyCandidate(db, admin, id, held.version, { status: "pending" });
  const [earlier] = await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.id, plan.id));
  expect(earlier).toMatchObject({ brief: "요금 비교", version: plan.version });
});
