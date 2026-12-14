import "server-only";
import { randomUUID } from "node:crypto";
import { and, desc, eq, sql, type SQL } from "drizzle-orm";
import type { AuditAction } from "@/data/admin/audit";
import { isUniqueViolation, LIMITS, prepareContentDraft } from "@/data/admin/contents";
import type { AdminDb } from "@/data/admin/db";
import { auditLog, contents, seoStrategyCandidates as candidates, seoStrategyPlans as plans, seoSync } from "@/db/schema";
import type { AdminSession } from "@/lib/auth/types";
import { AppError } from "@/lib/errors";
import { aggregate, dateRange, safeUrl, type Metric } from "@/seo/model";
import {
  assertStrategyVersion, cleanStrategyBrief, cleanStrategyCandidate, cleanStrategyReview,
  type StrategyCandidateInput, type StrategyReviewInput,
} from "@/seo/strategy/model";
import { connection } from "./providers";

interface Saved { id: string; version: number }
const conflict = () => new AppError("validation", "다른 곳에서 변경되었거나 저장할 수 없는 상태입니다. 새로고침해 주세요.");

/** Neon HTTP executes the mutation and its audit in the same PostgreSQL statement. */
async function writeWithAudit(
  db: AdminDb, admin: AdminSession, action: AuditAction,
  target: "seo_strategy_candidate" | "seo_strategy_plan", write: SQL, claim?: SQL,
) {
  const prefix = claim ? sql`claimed as (${claim}),` : sql.empty();
  const result = await db.execute(sql`with ${prefix} saved as (${write}),
    logged as (
      insert into ${auditLog} (actor_id, action, target_type, target_id, meta)
      select ${admin.userId}, ${action}, ${target}, id::text, jsonb_build_object('version', version)
      from saved returning id
    )
    select id, version from saved`) as { rows: Saved[] };
  return result.rows[0];
}

export async function createStrategyCandidate(db: AdminDb, admin: AdminSession, input: StrategyCandidateInput, now = new Date()) {
  return insertStrategyCandidate(db, admin, input, now);
}

async function insertStrategyCandidate(db: AdminDb, admin: AdminSession, input: StrategyCandidateInput, now: Date, followUp?: Saved) {
  const c = cleanStrategyCandidate(input, now);
  const claim = followUp && sql`select id from ${plans}
    where id = ${followUp.id} and version = ${followUp.version} and content_id = ${c.targetContentId}
      and ${liveContent(sql`${plans.contentId}`, now)}`;
  const origin = followUp ? sql`id from claimed where true` : sql`null::uuid`;
  const saved = await writeWithAudit(db, admin, "seo.strategy.candidate.create", "seo_strategy_candidate", sql`
    insert into ${candidates} (field, title, question, question_key, action, source, evidence, checked_on,
      target_content_id, related_content_id, created_by, updated_by, follow_up_plan_id)
    select ${c.field}, ${c.title}, ${c.question}, ${c.questionKey}, ${c.action}, ${c.source}, ${c.evidence}, ${c.checkedOn}::date,
      ${c.targetContentId}::uuid, ${c.relatedContentId}::uuid, ${admin.userId}, ${admin.userId}, ${origin}
    on conflict (field, question_key) do nothing
    returning id, version`, claim);
  if (saved) return { ...saved, created: true };
  // A competing INSERT can commit after the INSERT statement's read snapshot.
  const [existing] = await strategyCandidates(db)
    .where(and(eq(candidates.field, c.field), eq(candidates.questionKey, c.questionKey))).limit(1);
  if (!existing) throw conflict();
  return { id: existing.candidate.id, version: existing.candidate.version, created: false, existingPlanId: existing.planId };
}

export async function reviewStrategyCandidate(db: AdminDb, admin: AdminSession, id: string, version: number, input: StrategyReviewInput) {
  assertStrategyVersion(id, version);
  const review = cleanStrategyReview(input);
  const saved = await writeWithAudit(db, admin, "seo.strategy.candidate.review", "seo_strategy_candidate", sql`
    update ${candidates}
    set status = ${review.status}, review_reason = ${review.reviewReason}, revisit_on = ${review.revisitOn},
      version = version + 1, updated_at = now(), updated_by = ${admin.userId}
    where id = ${id} and version = ${version}
      and status <> ${review.status}
      and (status in ('pending','reviewed') or ${review.status} = 'pending')
      and not exists (select 1 from ${plans} where ${plans.candidateId} = ${id})
    returning id, version`);
  if (!saved) throw conflict();
  return saved;
}

export async function saveStrategyCandidate(db: AdminDb, admin: AdminSession, id: string, version: number, input: StrategyCandidateInput, now = new Date()) {
  assertStrategyVersion(id, version);
  const c = cleanStrategyCandidate(input, now);
  const saved = await writeWithAudit(db, admin, "seo.strategy.candidate.save", "seo_strategy_candidate", sql`
    update ${candidates}
    set field = ${c.field}, title = ${c.title}, question = ${c.question}, question_key = ${c.questionKey},
      action = ${c.action}, source = ${c.source}, evidence = ${c.evidence}, checked_on = ${c.checkedOn},
      target_content_id = ${c.targetContentId}, related_content_id = ${c.relatedContentId},
      status = 'pending', review_reason = null, revisit_on = null,
      version = version + 1, updated_at = now(), updated_by = ${admin.userId}
    where id = ${id} and version = ${version} and status in ('pending','reviewed')
      and not exists (select 1 from ${plans} where ${plans.candidateId} = ${id})
    returning id, version`);
  if (!saved) throw conflict();
  return saved;
}

/** Publication predicate shared by both content references in the adoption statement. */
function liveContent(ref: SQL, now: Date) {
  return sql`exists (select 1 from ${contents}
    where ${contents.id} = ${ref} and ${contents.deletedAt} is null
    and (${contents.status} = 'published' or
      (${contents.status} = 'scheduled' and ${contents.publishAt} <= ${now.toISOString()}::timestamptz)))`;
}

export async function createStrategyPlan(db: AdminDb, admin: AdminSession, candidateId: string, version: number, brief: string, now = new Date()) {
  assertStrategyVersion(candidateId, version);
  const content = cleanStrategyBrief(brief);
  const claim = sql`update ${candidates}
      set version = version + 1, updated_at = now(), updated_by = ${admin.userId}
      where id = ${candidateId} and version = ${version}
        and (
          (action = 'new' and status in ('pending','reviewed')) or
          (status = 'reviewed' and source = 'public_review' and ${liveContent(sql`${candidates.targetContentId}`, now)}
            and (action = 'improve' or (action = 'link' and ${liveContent(sql`${candidates.relatedContentId}`, now)})))
        )
        and not exists (select 1 from ${plans} where ${plans.candidateId} = ${candidateId})
      returning id, target_content_id, source, checked_on`;
  const saved = await writeWithAudit(db, admin, "seo.strategy.plan.create", "seo_strategy_plan", sql`
    insert into ${plans} (candidate_id, content_id, ever_linked, brief, evidence_source, evidence_checked_on, created_by, updated_by)
      select id, target_content_id, target_content_id is not null, ${content}, source, checked_on, ${admin.userId}, ${admin.userId} from claimed
    returning id, version`, claim);
  if (saved) return { ...saved, created: true };

  const [existing] = await db.select({ id: plans.id, version: plans.version }).from(plans)
    .where(eq(plans.candidateId, candidateId)).limit(1);
  if (!existing) throw conflict();
  return { ...existing, created: false };
}

export async function saveStrategyBrief(db: AdminDb, admin: AdminSession, id: string, version: number, brief: string) {
  assertStrategyVersion(id, version);
  const saved = await writeWithAudit(db, admin, "seo.strategy.plan.save", "seo_strategy_plan", sql`
    update ${plans} set brief = ${cleanStrategyBrief(brief)}, version = version + 1, updated_at = now(), updated_by = ${admin.userId}
    where id = ${id} and version = ${version}
    returning id, version`);
  if (!saved) throw conflict();
  return saved;
}

function strategyCandidates(db: AdminDb) {
  return db.select({ candidate: candidates, planId: plans.id }).from(candidates)
    .leftJoin(plans, eq(plans.candidateId, candidates.id));
}

export async function listStrategyCandidates(db: AdminDb, admin: AdminSession) {
  void admin;
  return strategyCandidates(db).orderBy(desc(candidates.checkedOn), candidates.id);
}

export async function getStrategyCandidate(db: AdminDb, admin: AdminSession, id: string) {
  void admin;
  assertStrategyVersion(id, 1);
  const [result] = await strategyCandidates(db).where(eq(candidates.id, id)).limit(1);
  return result ?? null;
}

function strategyPlans(db: AdminDb) {
  return db.select({
    plan: plans, title: candidates.title, field: candidates.field, action: candidates.action, question: candidates.question,
    linkedContent: {
      id: contents.id, title: contents.title, status: contents.status, deletedAt: contents.deletedAt,
      publishAt: contents.publishAt, publishedAt: contents.publishedAt,
    },
  }).from(plans)
    .innerJoin(candidates, eq(plans.candidateId, candidates.id))
    .leftJoin(contents, eq(plans.contentId, contents.id));
}

export async function listStrategyPlans(db: AdminDb, admin: AdminSession) {
  void admin;
  return strategyPlans(db).orderBy(desc(plans.updatedAt), plans.id);
}

async function planById(db: AdminDb, id: string) {
  const [row] = await strategyPlans(db).where(eq(plans.id, id)).limit(1);
  if (!row) throw new AppError("not_found", "기획을 찾을 수 없습니다.");
  return row;
}

export async function createStrategyFollowUp(
  db: AdminDb, admin: AdminSession, id: string, version: number,
  input: Pick<StrategyCandidateInput, "title" | "question" | "evidence">,
  publicIds: ReadonlySet<string>, now = new Date(),
) {
  assertStrategyVersion(id, version);
  const { plan, field } = await planById(db, id);
  if (plan.version !== version) throw conflict();
  if (!plan.contentId || !publicIds.has(plan.contentId)) throw new AppError("validation", "현재 공개된 연결 글이 있어야 개선 후보를 등록할 수 있습니다.");
  return insertStrategyCandidate(db, admin, {
    ...input, field, action: "improve", source: "public_review", targetContentId: plan.contentId,
    checkedOn: now.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" }),
  }, now, { id, version });
}

function attachedContent(row: Awaited<ReturnType<typeof planById>>) {
  if (row.linkedContent?.deletedAt) throw new AppError("validation", "연결된 글이 휴지통에 있습니다. 복원한 뒤 다시 열어 주세요.");
  if (row.linkedContent) return { contentId: row.linkedContent.id, created: false };
  if (row.plan.everLinked) throw new AppError("validation", "연결된 글을 찾을 수 없습니다.");
  return null;
}

/** The guarded plan, new draft and both audit entries commit together on Neon HTTP. */
export async function openStrategyPlanContent(db: AdminDb, admin: AdminSession, id: string, version: number, intent: "open" | "create") {
  assertStrategyVersion(id, version);
  const row = await planById(db, id);
  const linked = attachedContent(row);
  if (linked) return linked;
  if (intent !== "create" || row.action !== "new") {
    throw new AppError("validation", "이 기획에 연결된 글을 찾을 수 없습니다.");
  }
  if (row.plan.version !== version) throw conflict();

  // Strategy titles allow more characters than Story titles. Keep the planning title intact.
  const title = row.title.replace(/\s+/g, " ").trim().slice(0, LIMITS.title).replace(/[\uD800-\uDBFF]$/, "");
  const contentId = randomUUID();
  for (let attempt = 0; attempt < 3; attempt++) {
    const draft = await prepareContentDraft(db, admin, { type: "story", title });
    try {
      const result = await db.execute(sql`
        with claimed as (
          update ${plans}
          set content_id = ${contentId}, ever_linked = true, version = version + 1, updated_at = now(), updated_by = ${admin.userId}
          where id = ${id} and version = ${version} and content_id is null and not ever_linked
            and exists (select 1 from ${candidates} where ${candidates.id} = ${plans.candidateId} and ${candidates.action} = 'new')
          returning id, content_id, version
        ), draft as (
          insert into ${contents} (id, type, slug, title, body, fields, status, created_by, updated_by)
          select content_id, ${draft.type}, ${draft.slug}, ${draft.title}, ${JSON.stringify(draft.body)}::jsonb,
            ${JSON.stringify(draft.fields)}::jsonb, 'draft', ${draft.createdBy}, ${draft.updatedBy}
          from claimed returning id
        ), content_audit as (
          insert into ${auditLog} (actor_id, action, target_type, target_id, meta)
          select ${admin.userId}, 'content.create', 'content', draft.id::text, jsonb_build_object('type', 'story')
          from draft
        ), plan_audit as (
          insert into ${auditLog} (actor_id, action, target_type, target_id, meta)
          select ${admin.userId}, 'seo.strategy.plan.link', 'seo_strategy_plan', claimed.id::text,
            jsonb_build_object('version', claimed.version)
          from claimed join draft on draft.id = claimed.content_id
        )
        select id as "contentId" from draft`) as { rows: { contentId: string }[] };
      if (result.rows[0]) return { contentId: result.rows[0].contentId, created: true };
      const current = attachedContent(await planById(db, id));
      if (current) return current;
      throw conflict();
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      const current = attachedContent(await planById(db, id));
      if (current) return current;
      // Another draft can claim the same slug. The failed statement left this plan unchanged.
    }
  }
  throw new AppError("validation", "초안 주소가 겹쳤습니다. 잠시 뒤 다시 시도해 주세요.");
}

function pageKey(url: string, origin: string) {
  const address = new URL(safeUrl(url, origin));
  address.pathname = address.pathname.replace(/\/+$/, "") || "/";
  return address.href;
}

/** Google page rows only. Keep the saved scope, coverage dates and error independent of the aggregate. */
export async function readStrategyGooglePage(
  db: AdminDb, admin: AdminSession, origin: string, url: string, days: 7 | 28 | 90 = 28,
  now = new Date(), env: Record<string, string | undefined> = process.env,
) {
  const google = await readStrategyGoogleSnapshot(db, admin, days, now, env);
  return { ...google.state, ...google.page(url, origin) };
}

export async function readStrategyGoogleSnapshot(
  db: AdminDb, admin: AdminSession, days: 7 | 28 | 90 = 28,
  now = new Date(), env: Record<string, string | undefined> = process.env,
) {
  void admin;
  const config = connection("google", env);
  const [stored] = config.property ? await db.select().from(seoSync)
    .where(and(eq(seoSync.scope, config.scope), eq(seoSync.engine, "google"))).limit(1) : [];
  const snapshot = stored?.snapshot;
  const period = dateRange(days, now);
  let latestDate: string | null = null;
  for (const row of snapshot?.rows ?? []) {
    if (latestDate === null || row.date > latestDate) latestDate = row.date;
  }
  const state = {
    configured: config.configured, hasSnapshot: !!snapshot, errorCode: stored?.errorCode ?? null,
    lastAttempt: stored?.attemptedAt ?? null, lastSuccess: stored?.succeededAt ?? null,
    latestDate, requestedPeriod: period,
    snapshotPeriod: snapshot ? { start: snapshot.start, end: snapshot.end } : null,
    truncated: snapshot?.truncated ?? false,
  };
  const page = (url: string, origin: string) => {
    const key = pageKey(url, origin);
    const rows: Metric[] = [];
    let latestPageDate: string | null = null;
    for (const row of snapshot?.rows ?? []) {
      if (row.dimension !== "page" || row.date < period.start || row.date > period.end) continue;
      try {
        if (pageKey(row.key, origin) !== key) continue;
      } catch {
        // Saved rows from other origins cannot be attached to this site.
        continue;
      }
      rows.push(row);
      if (latestPageDate === null || row.date > latestPageDate) latestPageDate = row.date;
    }
    return { latestPageDate, metrics: aggregate(rows) };
  };
  return { state, page, snapshot };
}
