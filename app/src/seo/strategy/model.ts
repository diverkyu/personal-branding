import { AppError } from "@/lib/errors";
import { validDate } from "@/seo/model";
import { isUuid } from "@/data/admin/inquiryQuery";

const FIELDS = ["freediving", "ai", "brand"] as const;
const ACTIONS = ["improve", "link", "new"] as const;
const SOURCES = ["public_review", "operator_question"] as const;
const STATUSES = ["pending", "reviewed", "held", "excluded"] as const;

export interface StrategyCandidateInput {
  field: string;
  title: string;
  question: string;
  action: string;
  source: string;
  evidence: string;
  checkedOn: string;
  targetContentId?: string | null;
  relatedContentId?: string | null;
}

export interface StrategyReviewInput {
  status: string;
  reason?: string;
  revisitOn?: string;
}

function pick<T extends string>(choices: readonly T[], value: string, label: string): T {
  const choice = choices.find(item => item === value);
  if (!choice) throw new AppError("validation", label + "을 확인해 주세요.");
  return choice;
}

function text(value: string, max: number, label: string) {
  const cleaned = typeof value === "string" ? value.trim() : "";
  if (!cleaned || cleaned.length > max || cleaned.includes("\0")) {
    throw new AppError("validation", label + "을(를) " + max + "자 이내로 입력해 주세요.");
  }
  return cleaned;
}

function contentId(value: string | null | undefined) {
  if (!value) return null;
  if (!isUuid(value)) throw new AppError("validation", "연결할 콘텐츠를 확인해 주세요.");
  return value.toLowerCase();
}

export function assertStrategyVersion(id: string, version: number) {
  if (!isUuid(id) || !Number.isSafeInteger(version) || version < 1 || version >= 2_147_483_647) {
    throw new AppError("validation", "항목 또는 저장 버전을 확인해 주세요.");
  }
}

export function cleanStrategyCandidate(input: StrategyCandidateInput, now = new Date()) {
  const field = pick(FIELDS, input.field, "콘텐츠 분야");
  const action = pick(ACTIONS, input.action, "콘텐츠 작업");
  const source = pick(SOURCES, input.source, "근거 출처");
  const title = text(input.title, 160, "제목");
  const question = text(input.question, 240, "독자 질문");
  const questionKey = text(question.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase(), 480, "독자 질문");
  const evidence = text(input.evidence, 2000, "확인한 근거");
  const checkedOn = input.checkedOn;
  const today = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
  if (!validDate(checkedOn) || checkedOn > today) throw new AppError("validation", "근거를 확인한 날짜를 확인해 주세요.");

  const targetContentId = contentId(input.targetContentId);
  const relatedContentId = contentId(input.relatedContentId);
  if ((action !== "new" && !targetContentId) || (action === "new" && targetContentId) ||
      (action === "link" && (!relatedContentId || relatedContentId === targetContentId)) ||
      (action === "improve" && relatedContentId)) {
    throw new AppError("validation", "작업 유형에 맞는 대상 글을 선택해 주세요.");
  }
  return { field, action, source, title, question, questionKey, evidence, checkedOn, targetContentId, relatedContentId };
}

export function cleanStrategyReview(input: StrategyReviewInput) {
  const status = pick(STATUSES, input.status, "검토 상태");
  const reviewReason = status === "held" || status === "excluded" ? text(input.reason ?? "", 500, "검토 사유") : null;
  const revisitOn = input.revisitOn || null;
  if (revisitOn && (status !== "held" || !validDate(revisitOn))) {
    throw new AppError("validation", "다시 볼 날짜를 확인해 주세요.");
  }
  return { status, reviewReason, revisitOn };
}

export function cleanStrategyBrief(value: string) {
  return text(value, 5000, "기획 브리프");
}
