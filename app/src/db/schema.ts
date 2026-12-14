/**
 * 데이터베이스 스키마 (Drizzle, PostgreSQL). 지금은 문의·소식 신청(Inquiry)만 있다.
 * 스토리·투어·장비·후기·관리자 계정 테이블은 어드민(CMS) 단계에서 추가한다 — 그때까지 콘텐츠는 data/fixtures 가 돌려준다.
 * 투어는 아직 DB 테이블이 아니므로 tour_slug 는 외래키 없이 문자열로만 둔다 (투어 테이블이 생기면 연결한다).
 */
import { sql } from "drizzle-orm";
import type { Snapshot } from "@/seo/model";
import type { Analysis } from "@/seo/diagnostics/analysis";
import { boolean, check, date, index, integer, jsonb, pgTable, text, timestamp, unique, uniqueIndex, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";

/** Imported observations are separate from search performance and human journal decisions. */
export const seoDiagnosticRuns = pgTable("seo_diagnostic_runs", {
  id: uuid("id").defaultRandom().primaryKey(), batchId: uuid("batch_id").notNull(),
  site: text("site").notNull(), environment: text("environment").notNull(),
  toolId: text("tool_id").notNull(), runId: text("run_id").notNull(), digest: text("digest").notNull(),
  targetUrl: text("target_url").notNull(), source: text("source").notNull(), ruleSetVersion: text("rule_set_version"),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).defaultNow().notNull(),
  receivedBy: text("received_by").notNull(), checkCount: integer("check_count").notNull(),
  coverage: text("coverage").notNull().default("unknown"),
  analysis: jsonb("analysis").$type<Analysis>(),
}, t => [unique("seo_diagnostic_run_key").on(t.site, t.environment, t.toolId, t.runId),
  check("seo_diagnostic_environment", sql`${t.environment} in ('production','preview','local')`),
  check("seo_diagnostic_coverage", sql`${t.coverage} in ('unknown','complete','partial','failed')`),
  index("seo_diagnostic_received").on(t.site, t.environment, t.receivedAt)]);

export const seoFindings = pgTable("seo_findings", {
  fingerprint: text("fingerprint").primaryKey(), site: text("site").notNull(), environment: text("environment").notNull(),
  targetUrl: text("target_url").notNull(), ruleId: text("rule_id").notNull(), source: text("source").notNull(), toolId: text("tool_id").notNull(),
  firstSeen: timestamp("first_seen", { withTimezone: true }).notNull(), lastSeen: timestamp("last_seen", { withTimezone: true }).notNull(),
});
export const seoFindingObservations = pgTable("seo_finding_observations", {
  id: uuid("id").defaultRandom().primaryKey(),
  runId: uuid("run_id").notNull().references(() => seoDiagnosticRuns.id),
  fingerprint: text("fingerprint").notNull().references(() => seoFindings.fingerprint),
  ruleId: text("rule_id").notNull(), outcome: text("outcome").notNull(), summary: text("summary").notNull(), evidenceUrl: text("evidence_url").notNull(),
}, t => [unique("seo_observation_run_rule").on(t.runId, t.ruleId),
  check("seo_observation_outcome", sql`${t.outcome} in ('pass','warn','fail','unknown')`),
  index("seo_observation_finding").on(t.fingerprint)]);

/** 엔진·속성별 마지막 성공 자료. API 수집 완료 후 한 행으로 교체하여 부분 실패를 격리한다. */
export const seoSync = pgTable("seo_sync", {
  scope: text("scope").primaryKey(),
  engine: text("engine").notNull(),
  snapshot: jsonb("snapshot").$type<Snapshot>(),
  attemptedAt: timestamp("attempted_at", { withTimezone: true }),
  succeededAt: timestamp("succeeded_at", { withTimezone: true }),
  errorCode: text("error_code"),
  lease: uuid("lease"),
  leaseUntil: timestamp("lease_until", { withTimezone: true }),
}, t => [check("seo_sync_engine", sql`${t.engine} in ('google','bing')`)]);

export const seoJournal = pgTable("seo_journal", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(), engine: text("engine").notNull(), url: text("url").notNull(),
  observedOn: date("observed_on").notNull(), sourceUrl: text("source_url"), note: text("note").notNull().default(""),
  status: text("status").notNull().default("needed"), version: integer("version").notNull().default(1),
  periodStart: date("period_start"), periodEnd: date("period_end"),
  // JSONB numbers retain safe JS integers rather than overflowing PostgreSQL int4.
  clicks: jsonb("clicks").$type<number>(), impressions: jsonb("impressions").$type<number>(),
  updatedBy: text("updated_by").notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, t => [check("seo_journal_engine", sql`${t.engine} in ('google','bing','naver','technical')`), check("seo_journal_status", sql`${t.status} in ('needed','fixed','retest','resolved','further')`), index("seo_journal_updated").on(t.updatedAt)]);

export const seoFindingJournalLinks = pgTable("seo_finding_journal_links", {
  fingerprint: text("fingerprint").primaryKey().references(() => seoFindings.fingerprint),
  journalId: uuid("journal_id").notNull().references(() => seoJournal.id),
  observationId: uuid("observation_id").notNull().references(() => seoFindingObservations.id),
  linkedAt: timestamp("linked_at", { withTimezone: true }).defaultNow().notNull(), linkedBy: text("linked_by").notNull(),
}, t => [index("seo_finding_journal").on(t.journalId)]);

/** Manual console observations, not a simulated Naver API connection. */
export const seoNaverChecks = pgTable("seo_naver_checks", {
  scope: text("scope").primaryKey(), observedOn: date("observed_on").notNull(),
  registration: text("registration").notNull(), sitemap: text("sitemap").notNull(),
  collection: text("collection").notNull(), performance: text("performance").notNull(),
  note: text("note").notNull().default(""), version: integer("version").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(), updatedBy: text("updated_by").notNull(),
}, t => [check("seo_naver_registration", sql`${t.registration} in ('confirmed','missing','unknown')`),
  check("seo_naver_sitemap", sql`${t.sitemap} in ('submitted','missing','unknown')`),
  check("seo_naver_collection", sql`${t.collection} in ('requested','unknown')`),
  check("seo_naver_performance", sql`${t.performance} in ('available','empty','unknown')`)]);

/** Bounded CI runs. A missing finish remains visible as interrupted, never successful. */
export const seoDiagnosticJobs = pgTable("seo_diagnostic_jobs", {
  id: uuid("id").defaultRandom().primaryKey(), site: text("site").notNull(), environment: text("environment").notNull(),
  executionId: text("execution_id").notNull(), trigger: text("trigger").notNull(),
  status: text("status").notNull().default("running"), startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }), digest: text("digest"),
  reports: integer("reports").notNull().default(0), errorCode: text("error_code"),
}, t => [unique("seo_job_execution").on(t.site,t.environment,t.executionId),
  uniqueIndex("seo_job_running_key").on(t.site,t.environment).where(sql`${t.status} = 'running'`),
  check("seo_job_status", sql`${t.status} in ('running','complete','partial','failed')`),
  check("seo_job_trigger", sql`${t.trigger} in ('weekly','deployment','manual')`),
  check("seo_job_environment", sql`${t.environment} in ('production','preview','local')`),
  index("seo_job_started").on(t.site,t.environment,t.startedAt)]);

export const seoFields = pgTable("seo_fields", {
  path: text("path").primaryKey(), field: text("field").notNull(), updatedBy: text("updated_by").notNull(),
}, t => [check("seo_fields_field", sql`${t.field} in ('freediving','ai','brand','unknown')`)]);

export const inquiries = pgTable(
  "inquiries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** reservation = 예약 문의, notice = 소식 받기 (SCREEN-SPEC ADM-INQ 유형) */
    kind: text("kind").notNull(),
    tourSlug: text("tour_slug").notNull(),
    name: text("name").notNull(),
    /** 소식 받기에는 없다 */
    phone: text("phone"),
    email: text("email").notNull(),
    people: integer("people"),
    experience: text("experience"),
    message: text("message"),
    /** 동의한 일시와 동의 문구 버전 (SECURITY §8) */
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
    consentVersion: text("consent_version").notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    /**
     * 처리 상태 (SCREEN-SPEC ADM-INQ). 어드민이 바꾼다.
     * 예약 문의: new(신규) / checked(확인) / confirmed(확정) / cancelled(취소). 소식 받기: new / notified(안내 완료).
     */
    status: text("status").notNull().default("new"),
    /** 운영자 메모 (어드민) */
    memo: text("memo"),
    /** 접수 알림 메일 결과: sent(보냄) / failed(실패 — 어드민에 표시). 비어 있으면 보내지 않았다(수신자·메일 서비스 미설정, 프리뷰) */
    notifyStatus: text("notify_status"),
  },
  (t) => [
    check("inquiries_notify_check", sql`${t.notifyStatus} is null or ${t.notifyStatus} in ('sent', 'failed')`),
    check("inquiries_kind_check", sql`${t.kind} in ('reservation', 'notice')`),
    check(
      "inquiries_status_check",
      sql`(${t.kind} = 'reservation' and ${t.status} in ('new', 'checked', 'confirmed', 'cancelled')) or (${t.kind} = 'notice' and ${t.status} in ('new', 'notified'))`,
    ),
    check("inquiries_people_check", sql`${t.people} is null or (${t.people} >= 1 and ${t.people} <= 10)`),
    index("inquiries_tour_kind_idx").on(t.tourSlug, t.kind),
    index("inquiries_received_idx").on(t.receivedAt),
  ],
);

/**
 * 활동 기록 (SECURITY §14, ADMIN-DESIGN §5.2). 누가 무엇을 했는지만 남기고 **개인정보는 남기지 않는다**(이름·연락처·메모 내용 금지).
 * actor_id 는 외래키가 아니다 — 계정을 지워도 기록은 남는다.
 */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
    actorId: text("actor_id").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id"),
    meta: jsonb("meta").$type<Record<string, string | number | boolean | null>>().notNull().default({}),
  },
  (t) => [index("audit_log_at_idx").on(t.at), index("audit_log_target_idx").on(t.targetType, t.targetId)],
);

/**
 * 사이트 설정 (SCREEN-SPEC §7.6). 키 목록·규칙·기본값은 코드(settings/registry.ts)에 있고 여기에는 바꾼 값만 둔다.
 * version 은 저장할 때마다 올라가며 동시 편집 충돌 확인에 쓴다 (ADMIN-DESIGN §7).
 */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  version: integer("version").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: text("updated_by").notNull(),
});

/**
 * 동의 문구·개인정보 처리방침의 버전 기록. 한 번 만든 버전은 고치거나 지우지 않는다(변경 이력 보존, SECURITY §8).
 * kind: reservation(예약 문의 동의), notice(소식 받기 동의), privacy(개인정보 처리방침).
 */
export const consentVersions = pgTable(
  "consent_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: text("kind").notNull(),
    version: integer("version").notNull(),
    body: text("body").notNull(),
    effectiveFrom: timestamp("effective_from", { withTimezone: true }).notNull().defaultNow(),
    createdBy: text("created_by").notNull(),
  },
  (t) => [
    unique("consent_versions_kind_version_uq").on(t.kind, t.version),
    check("consent_versions_kind_check", sql`${t.kind} in ('reservation', 'notice', 'privacy')`),
  ],
);

/**
 * 미디어 라이브러리 (ADMIN-DESIGN §9). 파일은 외부 객체 스토리지에 있고 여기에는 위치와 정보만 둔다.
 * 업로드된 이미지는 서버가 WebP 로 다시 만들어 저장하므로 mime 은 항상 image/webp 다 (SECURITY §7).
 * 원본 파일명은 저장하지 않는다. deleted_at 이 있으면 라이브러리에서 숨겨진 것이고 파일 정리는 휴지통 단계(AD-6)에서 한다.
 */
export const media = pgTable(
  "media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** blob(Vercel Blob) | local(개발 전용) */
    storage: text("storage").notNull(),
    /** 스토리지 안의 경로. 서버가 무작위로 만든다 */
    storageKey: text("storage_key").notNull().unique(),
    url: text("url").notNull(),
    mime: text("mime").notNull(),
    bytes: integer("bytes").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    /** 대체 텍스트. 비어 있으면 공개 콘텐츠의 대표 이미지로 쓸 수 없다 */
    alt: text("alt"),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check("media_mime_check", sql`${t.mime} = 'image/webp'`),
    check("media_storage_check", sql`${t.storage} in ('blob', 'local')`),
    check("media_size_check", sql`${t.bytes} > 0 and ${t.width} > 0 and ${t.height} > 0`),
    index("media_created_idx").on(t.createdAt),
  ],
);

export type MediaRow = typeof media.$inferSelect;

/**
 * 발행형 콘텐츠 (ADMIN-DESIGN §5.0, §14). 스토리·영상·여행 추천 같은 유형을 한 테이블에 둔다.
 * - status: draft(임시저장) / review(검토 필요) / scheduled(예약) / published(발행) / archived(보관)
 * - 발행된 글을 고치는 중이면 수정 내용은 draft 칸에 두고, 다시 발행할 때 본문 칸으로 옮긴다 (공개 내용이 바로 바뀌지 않는다)
 * - version 은 저장마다 오르며 동시 편집 충돌 확인에 쓴다. deleted_at 이 있으면 삭제(휴지통)다.
 * - 유형별 항목은 fields(JSON)에 두고 유형 정의가 검증한다.
 */
export const contents = pgTable(
  "contents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: text("type").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    coverMediaId: uuid("cover_media_id").references(() => media.id),
    body: jsonb("body").$type<Record<string, unknown>>().notNull(),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    answers: text("answers").array().notNull().default(sql`'{}'::text[]`),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    fields: jsonb("fields").$type<Record<string, unknown>>().notNull().default({}),
    status: text("status").notNull().default("draft"),
    /** 예약 시각 (status 가 scheduled 일 때 필수) */
    publishAt: timestamp("publish_at", { withTimezone: true }),
    /** 실제로 공개된 시각 (서버가 기록) */
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** manual(직접) / ai_assisted(AI 도움) / automated(자동 입력) */
    origin: text("origin").notNull().default("manual"),
    /** 비공개 메모 (사용한 도구 등) */
    originNote: text("origin_note").notNull().default(""),
    /** 발행된 글의 수정 중인 내용 (제목·요약·본문 등). 없으면 null */
    draft: jsonb("draft").$type<Record<string, unknown>>(),
    version: integer("version").notNull().default(1),
    createdBy: text("created_by").notNull(),
    updatedBy: text("updated_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("contents_type_slug_uq").on(t.type, t.slug).where(sql`${t.deletedAt} is null`),
    check("contents_status_check", sql`${t.status} in ('draft', 'review', 'scheduled', 'published', 'archived')`),
    check("contents_origin_check", sql`${t.origin} in ('manual', 'ai_assisted', 'automated')`),
    check("contents_scheduled_check", sql`${t.status} <> 'scheduled' or ${t.publishAt} is not null`),
    check("contents_published_check", sql`${t.status} <> 'published' or ${t.publishedAt} is not null`),
    index("contents_status_updated_idx").on(t.status, t.updatedAt),
    index("contents_type_idx").on(t.type),
  ],
);

export const seoStrategyCandidates = pgTable("seo_strategy_candidates", {
  id: uuid("id").defaultRandom().primaryKey(),
  field: text("field").notNull(),
  title: text("title").notNull(),
  question: text("question").notNull(),
  questionKey: text("question_key").notNull(),
  action: text("action").notNull(),
  source: text("source").notNull(),
  evidence: text("evidence").notNull(),
  checkedOn: date("checked_on").notNull(),
  targetContentId: uuid("target_content_id").references(() => contents.id, { onDelete: "set null" }),
  relatedContentId: uuid("related_content_id").references(() => contents.id, { onDelete: "set null" }),
  followUpPlanId: uuid("follow_up_plan_id").references((): AnyPgColumn => seoStrategyPlans.id, { onDelete: "set null" }),
  status: text("status").notNull().default("pending"),
  reviewReason: text("review_reason"),
  revisitOn: date("revisit_on"),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  createdBy: text("created_by").notNull(),
  updatedBy: text("updated_by").notNull(),
}, t => [
  unique("seo_strategy_candidate_question").on(t.field, t.questionKey),
  check("seo_strategy_candidate_field", sql`${t.field} in ('freediving', 'ai', 'brand')`),
  check("seo_strategy_candidate_action", sql`${t.action} in ('improve', 'link', 'new')`),
  check("seo_strategy_candidate_source", sql`${t.source} in ('public_review', 'operator_question')`),
  check("seo_strategy_candidate_status", sql`${t.status} in ('pending', 'reviewed', 'held', 'excluded')`),
  check("seo_strategy_candidate_version", sql`${t.version} >= 1`),
  check("seo_strategy_candidate_review_reason", sql`(${t.status} in ('held','excluded')) = (${t.reviewReason} is not null) and (${t.revisitOn} is null or ${t.status} = 'held')`),
  index("seo_strategy_candidate_queue").on(t.status, t.checkedOn, t.id),
]);

export const seoStrategyPlans = pgTable("seo_strategy_plans", {
  id: uuid("id").defaultRandom().primaryKey(),
  candidateId: uuid("candidate_id").notNull().references(() => seoStrategyCandidates.id),
  contentId: uuid("content_id").references(() => contents.id, { onDelete: "set null" }),
  everLinked: boolean("ever_linked").notNull().default(false),
  brief: text("brief").notNull(),
  evidenceSource: text("evidence_source").notNull(),
  evidenceCheckedOn: date("evidence_checked_on").notNull(),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  createdBy: text("created_by").notNull(),
  updatedBy: text("updated_by").notNull(),
}, t => [
  unique("seo_strategy_plan_candidate").on(t.candidateId),
  check("seo_strategy_plan_reference", sql`${t.contentId} is null or ${t.everLinked}`),
  check("seo_strategy_plan_version", sql`${t.version} >= 1`),
]);

/**
 * 예약 발행 작업 (ADMIN-DESIGN §14.3). 예약한 콘텐츠마다 활성 작업이 하나다.
 * 실행은 멱등이다: 선점(pending→running)을 조건부 갱신으로 하고, 이미 발행된 것은 건너뛴다.
 * last_error_kind 에는 오류 종류만 남긴다 (원문 메시지·개인정보 제외).
 */
export const publishJobs = pgTable(
  "publish_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    contentId: uuid("content_id")
      .notNull()
      .references(() => contents.id, { onDelete: "cascade" }),
    runAt: timestamp("run_at", { withTimezone: true }).notNull(),
    state: text("state").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    lastErrorKind: text("last_error_kind"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    /** 실행을 시작한 시각. 오래 running 으로 남은 작업을 다시 시도하는 기준이다 */
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    check("publish_jobs_state_check", sql`${t.state} in ('pending', 'running', 'done', 'failed', 'cancelled')`),
    uniqueIndex("publish_jobs_active_uq").on(t.contentId).where(sql`${t.state} in ('pending', 'running')`),
    index("publish_jobs_due_idx").on(t.state, t.runAt),
  ],
);

/**
 * 수강 후기 (ADMIN-DESIGN §5.2, §24). 원문을 가공하지 않고 보관하며 평점은 없다.
 * - status: private(비공개) / public(공개). **동의 확인(consent_confirmed)이 없으면 public 이 될 수 없다** — 서버 검사와 별개로 DB 제약이 막는다.
 * - tour_slug 는 투어 콘텐츠의 주소 이름이다 (외래키 없음: 투어는 contents 의 한 유형이다).
 * - 고칠 때마다 review_revisions 에 그 시점의 내용을 남긴다. deleted_at 이 있으면 삭제(휴지통)다.
 */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** 후기 원문 (1~1,000자). 가공하지 않는다 */
    body: text("body").notNull(),
    /** 수강생 표기 (동의받은 방식: 실명·이니셜·닉네임) */
    authorLabel: text("author_label").notNull(),
    /** real(실명) / initial(이니셜) / nick(닉네임) — 기록용 */
    labelKind: text("label_kind").notNull(),
    writtenOn: date("written_on", { mode: "string" }).notNull(),
    /** bluepebble / instagram / direct / other / 빈 문자열 — 기록용, 공개하지 않음 */
    sourceKind: text("source_kind").notNull().default(""),
    sourceNote: text("source_note").notNull().default(""),
    tourSlug: text("tour_slug"),
    isFeatured: boolean("is_featured").notNull().default(false),
    featuredOrder: integer("featured_order").notNull().default(100),
    consentConfirmed: boolean("consent_confirmed").notNull().default(false),
    /** 동의 방법과 일자 메모 — 기록용, 공개하지 않음 */
    consentNote: text("consent_note").notNull().default(""),
    status: text("status").notNull().default("private"),
    version: integer("version").notNull().default(1),
    createdBy: text("created_by").notNull(),
    updatedBy: text("updated_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check("reviews_body_check", sql`char_length(${t.body}) between 1 and 1000`),
    check("reviews_author_check", sql`char_length(${t.authorLabel}) between 1 and 40`),
    check("reviews_label_kind_check", sql`${t.labelKind} in ('real', 'initial', 'nick')`),
    check("reviews_source_kind_check", sql`${t.sourceKind} in ('', 'bluepebble', 'instagram', 'direct', 'other')`),
    check("reviews_status_check", sql`${t.status} in ('private', 'public')`),
    check("reviews_consent_check", sql`${t.status} <> 'public' or ${t.consentConfirmed}`),
    check("reviews_featured_order_check", sql`${t.featuredOrder} between 0 and 9999`),
    index("reviews_status_written_idx").on(t.status, t.writtenOn),
    index("reviews_tour_idx").on(t.tourSlug),
  ],
);

/** 후기 수정 이력. 만들기·고치기·공개 전환·철회·삭제 때마다 그 시점의 내용을 통째로 남긴다 (SCREEN-SPEC ADM-REV) */
export const reviewRevisions = pgTable(
  "review_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => reviews.id),
    /** 그 시점의 reviews.version */
    version: integer("version").notNull(),
    /** create / edit / status / withdraw / delete */
    reason: text("reason").notNull(),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    changedBy: text("changed_by").notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("review_revisions_reason_check", sql`${t.reason} in ('create', 'edit', 'status', 'withdraw', 'delete')`),
    index("review_revisions_review_idx").on(t.reviewId, t.version),
  ],
);

/**
 * About(규강 소개) 페이지 (ADMIN-DESIGN §5.2, §26). 행은 하나뿐이다(id 는 항상 'main').
 * - 공개 내용은 headline·body·signature·photo_media_id 이고, 고치는 중인 내용은 draft 칸에 쌓인다. "공개 반영"을 눌러야 공개 내용이 바뀐다.
 * - status: draft(공개 중이 아님 → 공개 화면은 기본 문구를 보여 준다) / published(공개 중).
 */
export const about = pgTable(
  "about",
  {
    id: text("id").primaryKey().default("main"),
    headline: text("headline").notNull().default(""),
    body: jsonb("body").$type<Record<string, unknown>>().notNull().default({ type: "doc", content: [] }),
    signature: text("signature").notNull().default(""),
    photoMediaId: uuid("photo_media_id").references(() => media.id),
    status: text("status").notNull().default("draft"),
    /** 고치는 중인 내용 (headline·body·signature·photoMediaId). 없으면 null */
    draft: jsonb("draft").$type<Record<string, unknown>>(),
    version: integer("version").notNull().default(1),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    updatedBy: text("updated_by").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("about_status_check", sql`${t.status} in ('draft', 'published')`), check("about_single_check", sql`${t.id} = 'main'`)],
);

export type AboutRow = typeof about.$inferSelect;

export type ReviewRow = typeof reviews.$inferSelect;
export type ReviewRevisionRow = typeof reviewRevisions.$inferSelect;

export type ContentRow = typeof contents.$inferSelect;
export type PublishJobRow = typeof publishJobs.$inferSelect;

export type SiteSettingRow = typeof siteSettings.$inferSelect;
export type ConsentVersionRow = typeof consentVersions.$inferSelect;

export type AuditRow = typeof auditLog.$inferSelect;

export type InquiryRow = typeof inquiries.$inferSelect;
export type NewInquiryRow = typeof inquiries.$inferInsert;

export * from "./auth-schema";
