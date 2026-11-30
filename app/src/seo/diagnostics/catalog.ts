export const GROUPS = { page: "Page Analysis · 제목과 본문", images: "Images · 이미지", links: "Links · 내부 링크", technical: "Technical · 접근과 수집", sharing: "Schema & Sharing · 구조화 데이터와 공유", performance: "Performance · 성능", other: "추가 관찰" };
const rules: Record<string, [keyof typeof GROUPS, string, string]> = {
  "heading.h1": ["page", "H1 제목", "페이지의 핵심 제목이 명확한지 확인하세요. 개수만으로 색인 실패를 판단하지 않습니다."],
  "heading.hierarchy": ["page", "제목 계층", "본문을 H2 → H3 순서로 구성하고 제목 단계가 건너뛰는 부분을 확인하세요."],
  "meta.title": ["page", "검색 제목", "해당 페이지의 주제와 차별점을 보여주는 제목을 작성하세요."],
  "meta.description": ["page", "검색 설명", "이 페이지에서 얻을 정보와 다음 행동을 구체적으로 설명하세요."],
  "meta.description.length": ["page", "검색 설명 길이", "길이는 편집 참고입니다. 핵심 내용과 자연스러운 한국어를 먼저 확인하세요."],
  "meta.title.duplicate": ["page", "제목 중복", "각 페이지의 작품명·주제·서비스를 제목에 구체적으로 넣으세요."],
  "meta.description.duplicate": ["page", "설명 중복", "같은 기본 설명을 반복하지 않고 각 페이지의 목적을 요약하세요."],
  "image.alt": ["images", "ALT 속성", "정보를 전달하는 이미지에는 대체 설명을, 장식·중복 이미지에는 빈 alt를 사용하세요."],
  "image.alt.meaning": ["images", "ALT 의미 확인", "빈 alt 자체는 오류가 아닙니다. 이미지의 역할과 링크 이름을 함께 확인하세요."],
  "link.internal": ["links", "내부 링크 응답", "관측된 깨진 링크와 아직 검사하지 않은 링크를 구분해 확인하세요."],
  "link.canonical": ["technical", "대표 주소", "현재 페이지의 정규 URL을 canonical로 지정하세요."],
  "http.status": ["technical", "HTTP 응답", "공개 페이지의 응답 상태와 리디렉션을 확인하세요."],
  "indexing.directives": ["technical", "색인 허용 정책", "운영 공개 페이지의 noindex와 X-Robots-Tag를 확인하세요. 빈 목록·프리뷰 차단은 유지합니다."],
  "robots.access": ["technical", "로봇 접근", "robots.txt 규칙과 의도한 공개 범위를 대조하세요."],
  "document.read": ["technical", "HTML 읽기", "응답 실패·타임아웃이면 재검사하세요. 읽지 못한 문서를 메타데이터 누락으로 판단하지 않습니다."],
  "document.language": ["page", "문서 언어", "한국어 문서에는 lang=ko를 지정하세요."],
  "render.comparison": ["technical", "HTML·렌더링 비교", "서버 HTML 검사만으로 동적 DOM 일치 여부를 판단하지 않습니다."],
  "schema.syntax": ["sharing", "JSON-LD 문법", "JSON-LD 구문 오류를 수정하고 실제 표시 콘텐츠와 대조하세요."],
  "schema.fields": ["sharing", "구조화 데이터 필드", "사용 중인 유형의 필수 속성과 실제 콘텐츠를 확인하세요."],
  "schema.author": ["sharing", "작성자 연결", "작성자를 실제 프로필 페이지와 연결하세요."],
  "schema.visible-content": ["sharing", "본문과 구조화 데이터", "자격·후기·행사·영상 정보가 실제 페이지 내용과 일치하는지 검토하세요."],
  "field.inp": ["performance", "실사용자 INP", "실사용자 자료가 필요합니다. Lighthouse TBT를 INP로 해석하지 않습니다."],
};
export function ruleInfo(id: string) {
  const known = rules[id];
  if (known) return { group: known[0], label: known[1], recommendation: known[2] };
  if (id.startsWith("meta.og.")) return { group: "sharing" as const, label: `공유 ${id.slice(8)}`, recommendation: "페이지별 공유 제목·설명·이미지를 확인하세요." };
  if (id.startsWith("lighthouse.")) return { group: "performance" as const, label: id.replace("lighthouse.category.", "점수 · ").replace("lighthouse.metric.", "실험실 · ").replace("lighthouse.audit.", "개선 항목 · "), recommendation: "같은 모바일 환경에서 재측정하고 실제 리소스·렌더링 원인을 확인하세요." };
  if (/^(sitemap|robots)\./.test(id)) return { group: "technical" as const, label: id.replace("sitemap.", "사이트맵 · ").replace("robots.", "로봇 · "), recommendation: "공개 URL 목록과 사이트맵·robots.txt의 일치 여부를 확인하세요." };
  return { group: "other" as const, label: id, recommendation: "검사 근거와 원본 도구를 확인하세요." };
}
export function priority(ruleId: string, outcome: string, target: string, environment: string) {
  if (!["warn", "fail"].includes(outcome)) return null;
  let main = false;
  try { main = ["/", "/freediving", "/films"].includes(new URL(target).pathname); } catch { /* Invalid persisted URL never raises priority. */ }
  if (environment === "production" && main && outcome === "fail" && ["http.status", "indexing.directives", "robots.access"].includes(ruleId)) return "P0";
  if (outcome === "fail" && ["http.status", "indexing.directives", "robots.access", "link.canonical", "meta.title", "schema.syntax"].includes(ruleId)) return "P1";
  return "P2";
}
