/**
 * 활동 기록 (SECURITY §14). 개인정보는 남기지 않는다 — 대상은 id 와 종류로만 가리키고, meta 에는 숫자·상태 같은 값만 둔다.
 * 모든 함수는 첫 인자 뒤에 확인된 관리자(AdminSession)를 받는다.
 */
import { count, desc } from "drizzle-orm";
import { auditLog, type AuditRow } from "@/db/schema";
import type { AdminSession } from "@/lib/auth/types";
import { logger } from "@/lib/logger";
import type { AdminDb } from "./db";

export type AuditAction = "seo.diagnostic.import" | "seo.journal.create" | "seo.journal.save" | "seo.journal.delete" | "seo.field.save" | "inquiry.view" | "inquiry.status_change" | "inquiry.memo_update" | "inquiry.delete" | "inquiry.export" | "settings.update" | "consent.publish" | "media.upload" | "media.alt_update" | "media.delete" | "content.create" | "content.save" | "content.transition" | "content.discard_draft" | "content.publish_draft" | "content.recruit_status" | "review.create" | "review.save" | "review.status" | "review.withdraw" | "review.delete" | "content.delete" | "content.retry_job" | "content.publish_scheduled" | "trash.restore" | "trash.purge" | "about.save" | "about.publish" | "about.discard" | "about.unpublish" | "taxonomy.rename" | "taxonomy.remove" | "taxonomy.add" | "taxonomy.unregister" | "hero.save" | "hero.publish" | "hero.discard" | "hero.reset"
  | "seo.strategy.candidate.create" | "seo.strategy.candidate.review" | "seo.strategy.candidate.save"
  | "seo.strategy.plan.create" | "seo.strategy.plan.save" | "seo.strategy.plan.link";

export const AUDIT_LABELS: Record<AuditAction, string> = {
  "seo.strategy.candidate.create": "콘텐츠 전략 후보 등록",
  "seo.strategy.candidate.review": "콘텐츠 전략 후보 검토",
  "seo.strategy.candidate.save": "콘텐츠 전략 후보 수정",
  "seo.strategy.plan.create": "SEO 콘텐츠 기획 등록",
  "seo.strategy.plan.save": "SEO 콘텐츠 기획 수정",
  "seo.strategy.plan.link": "SEO 기획과 Story 초안 연결",
  "seo.diagnostic.import": "SEO 진단 가져오기",
  "seo.journal.create": "SEO 점검 등록", "seo.journal.save": "SEO 점검 수정", "seo.journal.delete": "SEO 점검 삭제", "seo.field.save": "SEO 분야 지정",
  "inquiry.view": "신청·문의 열람",
  "inquiry.status_change": "신청·문의 상태 변경",
  "inquiry.memo_update": "신청·문의 메모 수정",
  "inquiry.delete": "신청·문의 삭제(파기)",
  "inquiry.export": "신청·문의 CSV 내보내기",
  "settings.update": "사이트 설정 변경",
  "consent.publish": "동의 문구·방침 새 버전 게시",
  "media.upload": "이미지 업로드",
  "media.alt_update": "이미지 대체 텍스트 수정",
  "media.delete": "이미지 삭제",
  "content.create": "콘텐츠 만들기",
  "content.save": "콘텐츠 저장",
  "content.transition": "콘텐츠 발행 상태 변경",
  "content.discard_draft": "발행된 글의 수정 내용 버리기",
  "content.publish_draft": "발행된 글의 수정 내용 반영",
  "content.recruit_status": "투어 모집 상태 변경",
  "review.create": "후기 만들기",
  "review.save": "후기 수정",
  "review.status": "후기 공개 상태 변경",
  "review.withdraw": "후기 철회(즉시 비공개)",
  "review.delete": "후기 삭제",
  "content.delete": "콘텐츠 삭제",
  "content.retry_job": "예약 발행 다시 시도",
  "content.publish_scheduled": "예약 발행 실행(자동)",
  "trash.restore": "휴지통에서 복원",
  "trash.purge": "영구 삭제",
  "about.save": "About 저장(수정 중)",
  "about.publish": "About 공개 반영",
  "about.discard": "About 수정 내용 버리기",
  "about.unpublish": "About 공개 중단",
  "taxonomy.rename": "태그·카테고리 이름 바꾸기·합치기",
  "taxonomy.remove": "태그 지우기",
  "taxonomy.add": "태그·카테고리 미리 등록",
  "taxonomy.unregister": "태그·카테고리 등록 목록에서 지우기",
  "hero.save": "홈 히어로 이미지 저장(수정 중)",
  "hero.publish": "홈 히어로 이미지 공개 반영",
  "hero.discard": "홈 히어로 이미지 수정 내용 버리기",
  "hero.reset": "홈 히어로를 기본 일러스트로 되돌림",
};

export interface AuditEntry {
  action: AuditAction;
  targetType: string;
  targetId?: string;
  at?: Date;
  meta?: Record<string, string | number | boolean | null>;
}

const MAX_META_STRING = 60;

/** meta 의 문자열은 짧게 자른다 (실수로 긴 본문이 들어가는 것을 막는다) */
function safeMeta(meta: AuditEntry["meta"]): Record<string, string | number | boolean | null> {
  return Object.fromEntries(Object.entries(meta ?? {}).map(([k, v]) => [k, typeof v === "string" ? v.slice(0, MAX_META_STRING) : v]));
}

export async function recordAudit(db: AdminDb, admin: AdminSession, entry: AuditEntry): Promise<void> {
  await db.insert(auditLog).values({
    at: entry.at,
    actorId: admin.userId,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId ?? null,
    meta: safeMeta(entry.meta),
  });
  logger.info("admin.audit", { action: entry.action, targetType: entry.targetType, outcome: "recorded" });
}

export const AUDIT_PAGE_SIZE = 30;

export async function listAudit(db: AdminDb, admin: AdminSession, page: number): Promise<{ items: AuditRow[]; total: number; page: number; pageSize: number }> {
  void admin;
  const safePage = Math.max(1, Math.min(Math.floor(page) || 1, 1000));
  const [row] = await db.select({ value: count() }).from(auditLog);
  const items = await db
    .select()
    .from(auditLog)
    .orderBy(desc(auditLog.at))
    .limit(AUDIT_PAGE_SIZE)
    .offset((safePage - 1) * AUDIT_PAGE_SIZE);
  return { items, total: row?.value ?? 0, page: safePage, pageSize: AUDIT_PAGE_SIZE };
}
