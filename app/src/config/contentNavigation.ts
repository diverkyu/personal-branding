/** 공개 콘텐츠로 확인한 묶음만 등록한다. URL/원문/DB는 변경하지 않는다. */
export const CONTENT_COLLECTIONS = [
  { id: "bohol-freediving", section: "story", title: "보홀 프리다이빙 여행 기록", description: "팡라오 입국부터 트레이닝, 나팔링과 발리카삭까지. 여행기를 일정 순서로 읽고 교통편을 함께 확인해 보세요.", slugs: ["bohol-freediving-tour-day-1-panglao", "bohol-freediving-tour-day-2", "bohol-freediving-tour-day-3", "bohol-freediving-tour-day-4", "bohol-travel-tips-transport"] },
  { id: "brilliant-ordinary-days", section: "films", title: "찬란한 보통의 날들", description: "이동규(KYU)의 AI 숏드라마. 공개된 에피소드를 회차 순서대로 감상할 수 있습니다.", tag: "찬란한 보통의 날들" },
] as const;
export const NAVIGATION_LIMITS = { related: 3, minimumCollection: 2 } as const;
/** 직접 확인한 공식 참고 자료. 링크를 늘리기 위해 무관한 페이지에 붙이지 않는다. */
export const PHILIPPINES_REFERENCE = { href: "https://etravel.gov.ph/", title: "필리핀 eTravel 공식 안내", description: "여행 기록과 별도로, 출발 전 입국 신고 안내는 공식 사이트에서 확인하세요." };

export const NAVIGATION_COPY = { series: "이어서 보기", related: "함께 읽으면 좋은 콘텐츠", references: "여행 전 확인할 공식 안내", previous: "이전 편", next: "다음 편" };
