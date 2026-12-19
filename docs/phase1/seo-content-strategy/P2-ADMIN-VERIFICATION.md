# P2 · 관리자 화면과 개발 검증

[프로젝트 홈](README.md) · [진행표](TRACKING.md) · [비교할 P0-03 시안](P0-03-FLOW.md)

2026-12-14 KST. 기존 관리자 ‘검색’ 그룹 아래 `/admin/seo-strategy`를 추가했다. P1 저장 기능에 ‘추천’, ‘확인·보류’, ‘콘텐츠 기획’ 세 화면을 연결했다. [P2 개발 커밋](https://github.com/diverkyu/personal-branding/commit/2fc61ce90b16ef4da3243f8dc7d5a1098522f755)

![Neon 개발 DB와 연결한 관리자 추천 화면, 1440px](p2-screens/p2-recommendation.png)

| 동선 | 실제 개발 DB에서 확인한 내용 |
| --- | --- |
| 보홀 교통편 | 공개 글과 보완 근거를 후보에 등록하고 검토 완료로 바꿨다. 추천을 채택해 기획을 만들고 브리프를 수정했다. 새로고침 후에 브리프가 유지됐고 기존 콘텐츠 행은 변경 전과 일치했다 |
| AI 영상 제작기 | ‘확인·보류’에서 사유와 날짜를 저장하고 새로고침으로 대조했다. 다시 검토한 뒤 수동 기획을 등록했다. 두 사례는 각각 한 건씩 저장됐고 CMS 초안은 생성하지 않았다 |
| 추천이 비는 경우 | Google 저장 자료가 없는 상태, 분야 필터로 추천이 없는 상태, 개발 시험용 동기화 오류를 확인했다. 시장 검색량은 ‘미확인’으로 표시했다 |
| 권한과 탐색 | 로그인 전 세 화면 접근 차단, 임시 관리자 로그인과 TOTP, 정상 저장, 기존 ‘SEO 현황’의 메뉴 회귀를 확인했다. 보류 창을 Esc로 닫으면 버튼으로 초점이 돌아갔다 |

[모바일 추천](p2-screens/p2-mobile.png) · [보류 상태](p2-screens/p2-held.png) · [등록한 기획](p2-screens/p2-plan.png) · [추천 0건](p2-screens/p2-empty.png) · [동기화 오류](p2-screens/p2-sync-error.png)

- 공통 검사에서 타입·린트·빌드와 Vitest 775건이 통과했다. Neon P1 시험 한 건은 일반 실행에서 건너뛰는 기존 방식이다. `TravelDetailView.tsx`의 기존 미사용 import 경고 한 건이 남았다.
- Playwright 회귀 검사 39건을 통과했다. 실제 인증된 추천 화면을 390·768·1440px에서 확인했고 가로 넘침은 없었다. 화면 캡처에는 P2 개발 시험용 자료를 썼다. 시험용 후보·기획·콘텐츠, Google 상태 행과 임시 계정을 정리했다.
- 서버 액션에서 관리자 확인과 공개 대상 검사를 다시 실행한다. 보안 점검은 Codex에서 직접 수행했다. 관리자 세션 검증, 서버 입력 검증, 동적 SQL의 기존 바인딩 경로, 로그의 입력 원문·비밀값 배제 여부를 확인했다. 플러그인 검사는 실행하지 않았다.

P2는 검증된 [P1 커밋](https://github.com/diverkyu/personal-branding/commit/9b68ff58598d3c93c5fd451f088b68cbce0da13a)을 기반으로 한 개발 브랜치에 있다. [P1 초안 PR](https://github.com/diverkyu/personal-branding/pull/125)이 열린 동안 별도 P2 PR은 만들지 않았다. 편집기 연결과 새 초안 생성은 P3 범위다. 운영 배포는 보류 상태다.
