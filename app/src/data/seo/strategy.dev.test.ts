/** Exercise strategy mutations against a confirmed Neon dev branch. Test records are tagged per run. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { it, vi } from "vitest";
import type { AdminDb } from "@/data/admin/db";
import { createStrategyCandidate, createStrategyFollowUp, createStrategyPlan, openStrategyPlanContent, readStrategyGooglePage, reviewStrategyCandidate, saveStrategyBrief } from "@/data/seo/strategy";
import { getDb } from "@/db/client";
import { EMPTY_BODY } from "@/content/body";
import { auditLog, contents, seoStrategyCandidates, seoStrategyPlans } from "@/db/schema";

async function allWrites<T>(writes: Promise<T>[]): Promise<T[]> {
  // Wait for all concurrent calls before cleanup, including on failure.
  const settled = await Promise.allSettled(writes);
  return settled.map(result => {
    if (result.status === "rejected") throw result.reason;
    return result.value;
  });
}

vi.mock("server-only", () => ({}));

it.runIf(process.env.SEO_STRATEGY_DEV_SMOKE === "1")("Neon dev 후보·기획·Story 저장과 동시 요청", async () => {
  const url = new URL(process.env.DATABASE_URL ?? "");
  const site = new URL(process.env.SITE_URL ?? "");
  if (process.env.SEO_TEST_DB_BRANCH !== "dev" || process.env.VERCEL_ENV === "production" ||
      !url.hostname.endsWith(".neon.tech") || !["127.0.0.1", "localhost"].includes(site.hostname)) {
    throw new Error("Neon dev only");
  }
  const db = getDb(url.href) as unknown as AdminDb;
  const actor = "seo-strategy-smoke-" + randomUUID();
  const admin = { userId: actor, name: "개발 검증", email: "strategy@example.test" };
  const input = {
    field: "ai", title: "P1 개발 시험", question: actor,
    action: "new", source: "operator_question", evidence: "개발용 가상 질문",
    checkedOn: new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }),
  };

  try {
    const candidates = await allWrites(Array.from({ length: 4 }, (_, index) =>
      createStrategyCandidate(db, admin, { ...input, question: index % 2 === 0 ? actor : actor.toUpperCase() })));
    assert.equal(new Set(candidates.map(candidate => candidate.id)).size, 1);
    assert.equal(candidates.filter(candidate => candidate.created).length, 1);
    const candidate = candidates[0]!;
    const attempts = await allWrites(Array.from({ length: 8 }, () =>
      createStrategyPlan(db, admin, candidate.id, candidate.version, "개발용 브리프")));
    assert.equal(new Set(attempts.map(plan => plan.id)).size, 1);
    assert.equal(attempts.filter(plan => plan.created).length, 1);
    const plan = attempts[0]!;
    await saveStrategyBrief(db, admin, plan.id, plan.version, "수정한 개발용 브리프");
    await assert.rejects(saveStrategyBrief(db, admin, plan.id, plan.version, "낡은 입력"), /새로고침/);
    const replay = await createStrategyPlan(db, admin, candidate.id, candidate.version, "이전 요청");
    assert.deepEqual(replay, { id: plan.id, version: plan.version + 1, created: false });
    const [persisted] = await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.id, plan.id));
    assert.equal(persisted?.brief, "수정한 개발용 브리프");

    await assert.rejects(openStrategyPlanContent(db, admin, plan.id, plan.version, "create"), /새로고침/);
    const draftVersion = plan.version + 1;
    const editorResults = await allWrites(Array.from({ length: 8 }, () =>
      openStrategyPlanContent(db, admin, plan.id, draftVersion, "create")));
    const draftId = editorResults[0]!.contentId;
    assert.deepEqual(new Set(editorResults.map(result => result.contentId)), new Set([draftId]));
    assert.equal(editorResults.filter(result => result.created).length, 1);
    assert.deepEqual(await openStrategyPlanContent(db, admin, plan.id, draftVersion, "create"), { contentId: draftId, created: false });
    const [linked] = await db.select().from(seoStrategyPlans).where(eq(seoStrategyPlans.id, plan.id));
    assert.equal(linked?.contentId, draftId);
    assert.equal(linked.version, draftVersion + 1);
    const [draft] = await db.select().from(contents).where(eq(contents.id, draftId));
    assert.equal(draft?.status, "draft");
    assert.equal(draft.type, "story");
    assert.equal(draft.publishAt, null);
    assert.equal(draft.publishedAt, null);
    assert.deepEqual(draft.body, EMPTY_BODY);

    const [existing] = await db.insert(contents).values({
      type: "story", slug: actor, title: "P3 개발 시험 · 보홀 교통편", status: "published",
      body: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "기존 보홀 Story" }] }] },
      draft: { title: "기존 수정 초안" }, createdBy: actor, updatedBy: actor, publishedAt: new Date(),
    }).returning();
    const bohol = await createStrategyCandidate(db, admin, {
      ...input, field: "freediving", action: "improve", title: "보홀 교통편 보완",
      question: actor + " 보홀", source: "public_review", targetContentId: existing!.id,
    });
    const reviewed = await reviewStrategyCandidate(db, admin, bohol.id, bohol.version, { status: "reviewed" });
    const boholPlan = await createStrategyPlan(db, admin, bohol.id, reviewed.version, "교통편 비교");
    assert.deepEqual(await openStrategyPlanContent(db, admin, boholPlan.id, boholPlan.version, "open"),
      { contentId: existing!.id, created: false });
    assert.deepEqual((await db.select().from(contents).where(eq(contents.id, existing!.id)))[0], existing);
    assert.equal((await db.select({ id: contents.id }).from(contents).where(eq(contents.createdBy, actor))).length, 2);

    const checked = new Set([existing!.id]);
    const next = { title: "P4 후속 검토", question: actor + " 보홀 후속", evidence: "야간 이용 조건 검증" };
    const followUps = await allWrites(Array.from({ length: 4 }, () =>
      createStrategyFollowUp(db, admin, boholPlan.id, boholPlan.version, next, checked)));
    assert.equal(new Set(followUps.map(item => item.id)).size, 1);
    assert.equal(followUps.filter(item => item.created).length, 1);
    const [followUp] = await db.select().from(seoStrategyCandidates).where(eq(seoStrategyCandidates.id, followUps[0]!.id));
    assert.equal(followUp?.followUpPlanId, boholPlan.id);
    assert.equal(followUp.status, "pending");
    const held = await reviewStrategyCandidate(db, admin, followUp.id, followUp.version, { status: "held", reason: "요금표 확인 전" });
    await reviewStrategyCandidate(db, admin, held.id, held.version, { status: "pending" });

    const race = await createStrategyCandidate(db, admin, { ...input, question: actor + " 검토" });
    const outcomes = await Promise.allSettled([
      reviewStrategyCandidate(db, admin, race.id, race.version, { status: "held", reason: "근거 확인" }),
      createStrategyPlan(db, admin, race.id, race.version, "충돌 확인"),
    ]);
    assert.equal(outcomes.filter(outcome => outcome.status === "fulfilled").length, 1);
    const loser = outcomes.find(outcome => outcome.status === "rejected");
    assert.ok(loser?.reason instanceof Error && /새로고침/.test(loser.reason.message));
    const racePlans = await db.select({ id: seoStrategyPlans.id }).from(seoStrategyPlans).where(eq(seoStrategyPlans.candidateId, race.id));
    assert.equal(racePlans.length, outcomes[1]?.status === "fulfilled" ? 1 : 0);
    const events = await db.select({ kind: auditLog.action, target: auditLog.targetId }).from(auditLog).where(eq(auditLog.actorId, actor));
    assert.equal(events.filter(event => event.kind === "seo.strategy.candidate.create" && event.target === candidate.id).length, 1);
    assert.equal(events.filter(event => event.kind === "seo.strategy.plan.create" && event.target === plan.id).length, 1);
    assert.equal(events.filter(event => event.kind === "content.create" && event.target === draftId).length, 1);
    assert.equal(events.filter(event => event.kind === "seo.strategy.plan.link" && event.target === plan.id).length, 1);
    const observed = await readStrategyGooglePage(db, admin, site.origin, "/");
    process.stdout.write("PASS: Neon dev 후보 4회 → 1건, 채택 8회 → 1건, 재요청, 낡은 저장 거부, 채택·보류 충돌, 활동 기록\n");
    process.stdout.write("PASS: Neon dev 보홀 기존 Story 보존, 생성 8회 → Story 초안 1건, 같은 Story 다시 열기, 활동 기록 각 1건\n");
    process.stdout.write("PASS: Neon dev 개선 후보 4회 → 1건, 이전 기획 연결, 보류 후 재검토\n");
    process.stdout.write("Google dev 저장본 있음: " + observed.hasSnapshot + "\n");
  } finally {
    await db.delete(seoStrategyPlans).where(eq(seoStrategyPlans.createdBy, actor));
    await db.delete(seoStrategyCandidates).where(eq(seoStrategyCandidates.createdBy, actor));
    await db.delete(contents).where(eq(contents.createdBy, actor));
    await db.delete(auditLog).where(eq(auditLog.actorId, actor));
    const leftovers = await Promise.all([
      db.select({ id: seoStrategyPlans.id }).from(seoStrategyPlans).where(eq(seoStrategyPlans.createdBy, actor)),
      db.select({ id: seoStrategyCandidates.id }).from(seoStrategyCandidates).where(eq(seoStrategyCandidates.createdBy, actor)),
      db.select({ id: contents.id }).from(contents).where(eq(contents.createdBy, actor)),
      db.select({ id: auditLog.id }).from(auditLog).where(eq(auditLog.actorId, actor)),
    ]);
    assert.ok(leftovers.every(rows => rows.length === 0));
    process.stdout.write("PASS: 이 실행에서 생성한 개발 시험 행 정리\n");
  }
}, 60_000);
