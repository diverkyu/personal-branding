/** 화면 시험용 미디어. 실제 라이브러리·DB에 저장하지 않는다. */
export const HERO_FIXTURE_MEDIA = Array.from({ length: 26 }, (_, i) => ({
  id: `10000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
  url: `/images/kyu-share.png?fixture=${i + 1}`,
  alt: `시험 이미지 ${i + 1}`,
  width: 1200,
  height: 630,
}));
