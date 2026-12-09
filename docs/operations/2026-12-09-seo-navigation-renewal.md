# SEO 연결 구조 개편 · 2026-12-09

## 범위와 근거

사용자가 제안서를 선별 적용하도록 승인했다. PRD W-3/W-4, S-1/S-5, STORY-D, FILMD 및 Google 공식 링크 가이드를 근거로 한다. 기존 URL, 콘텐츠 원문, DB, 인증과 신청 처리, 브랜드 토큰은 보존한다.

## 확인한 기준선

- 원격 main 4862f0f. 작업 브랜치 feat/design-seo-renewal.
- 공개 사이트맵 최초 응답 16 URL(영상 6편·Story 1편·투어 1편). 홈과 상세의 실제 링크를 따라가면 25개 URL, 영상 8편·보홀 글 5편을 확인했다. 모두 HTTP 200. 사이트맵 초기 응답과 차이가 있었으며 캐시 시차의 정확한 원인은 단정하지 않는다.
- 서버 HTML에서 Story 목록은 main 내 게시물 링크가 없고 Films 목록은 대표 작품 링크만 있었다. FilteredList의 useSearchParams + Suspense(null)가 정적 렌더링을 클라이언트로 넘기는 경계를 확인했다. 페이지 이동은 button이었다.
- 상세 페이지의 기존 이전/다음은 전체 목록의 공개 시각 순서였다. 시리즈 회차 순서와 다르다.
- 본문은 https만 허용하고 모든 링크에 새 탭/nofollow를 붙였다. eTravel 공식 출처에도 동일하게 적용됐다.
- 기본 메타데이터·요약 fallback·canonical·작성자·구조화 데이터는 기존 구현을 재사용한다. 이번에 중복 구축하지 않는다.
- 기준선 JSON/HTML 및 390/768/1440 전 화면은 app/artifacts/renewal에 보관(Git 제외).

## 선별한 구현

1. 목록은 요청 시 서버 렌더링, DB 조회 캐시는 유지. 페이지 이동은 실제 href 링크. Story/Films 2페이지 이상은 자체 canonical, 태그 필터는 noindex/follow.
2. 보홀 5편은 검토한 slug 목록으로 여행별 혼동을 막는다. 영상은 기존 시리즈 태그 + 정확한 제목 접두어 + 양수 EP 번호를 함께 확인해 회차 순서로 연결한다. EP8처럼 slug가 다른 회차도 지원한다.
3. 공개 글 2개 이상인 묶음만 모아보기 페이지를 제공한다. 비공개·삭제·미래 예약 글은 기존 data/ 공개 조회가 제외한다. 허브는 공개 목록과 동일한 캐시를 참조한다.
4. 상세의 화면 Breadcrumb과 JSON-LD 경로를 일치시킨다. 시리즈는 이전/다음 회차와 전체 목록을 제공한다. 일반 글은 기존 이전/다음을 유지하고 동일 분야의 태그 관련 글 최대 3개를 추가한다. 기존 이웃/시리즈 중복, 자기 자신, 무관한 글은 추천하지 않는다.
5. 본문 내부 링크(/경로)를 서버·편집기에서 허용하되 프로토콜 상대, 역슬래시, 제어문자 우회를 거부한다. SITE_URL과 같은 출처의 절대 링크도 같은 탭의 내부 경로로 렌더링한다.
6. eTravel 공식 출처를 보홀 모아보기에 설명과 함께 제공한다. 기존 eTravel 본문 링크도 follow로 처리한다. 분류되지 않은 외부 링크의 광고 여부를 추측하지 않고 기존 nofollow를 유지한다. 외부 링크의 opener 차단은 유지한다.
7. 사이트맵에 실제 존재하는 모아보기를 추가하고, 공개 변경·예약 발행 때 sitemap.xml을 명시적으로 무효화한다. 푸터에는 주요 영역 진입점만 추가한다.

## 보류한 제안과 이유

- 유료 AI/임베딩 추천, CMS 재구축, 신규 DB 필드: 현재 공개 데이터로 해결 가능하다.
- 무분별한 태그 허브, 제목만으로 여행 시리즈 자동 합치기: 중복·오분류 위험.
- 상시 우측 사이드바·과도한 CTA: 본문 및 영상 폭을 유지한다. 모아보기와 본문 아래 탐색을 우선한다.
- 콘텐츠 원문 자동 링크 삽입, 자동 줄거리·자격·이미지 alt 생성: 사실을 추측하지 않는다.
- 대규모 브랜드 디자인 및 의존성 업그레이드: 이번 연결 구조 변경과 분리한다. npm audit 20건은 이전 환경 준비에서 확인한 별도 점검 항목이다.

## 운영과 확장

- 공개 목록의 기존 태그를 입력하면 일반 관련 글 추천에 사용된다. 새 시리즈 추가는 config/contentNavigation.ts의 검토된 정의로 관리한다. 보홀의 다른 여행을 기존 여행에 자동 합치지 않는다.
- 탐색 라벨은 기존 사이트 설정 > 검색·공유 navigation.* 에서 관리한다. 새 관리 화면·테이블은 만들지 않는다.
- 개발 전용 /dev/content-navigation은 가상 회차로 반응형/접기 상태를 시험한다. 운영에서는 showcase 설정이 꺼져 있으면 404다.
- 되돌리기는 이 변경 커밋을 revert하고 재배포한다. DB 마이그레이션이나 데이터 복원이 필요하지 않다.

## 검증

npm run check 통과(타입·린트·단위 750개·빌드). JavaScript 없는 Story 목록 및 페이지 이동 검증 통과. 전체 E2E 438개 통과, 화면 조건 비적용 21개 skip. PR #95 병합(f2edd62) 및 두 Vercel 운영 배포 완료. 운영 27개 경로 검증에서 예상 밖 HTTP·canonical·noindex 오류 0, sitemap 24개 URL 고립 0. 보홀 5편/영상 8편과 회차 이동을 운영 화면에서 확인했다. 검색 순위·유입 개선은 아직 측정하지 않았다.

## 보안 검토

Codex에서는 Claude security-guidance 플러그인을 실행할 수 없어 AGENTS §9.4의 직접 검토를 적용한다. 입력은 React text로 escape하고 기존 공개 조회 경계를 사용한다. 임의 HTML·SQL·서버 측 외부 URL fetch·새 인증 경로를 추가하지 않는다. 링크 스킴/프로토콜 상대/역슬래시/인증정보·오인 호스트를 회귀 시험한다. 사용자 데이터·시크릿을 기록하지 않는다.

## 참고

- https://developers.google.com/search/docs/crawling-indexing/links-crawlable
- https://etravel.gov.ph/


## 화면 증거 (로컬 가상 데이터)

- 390px: [Story 변경 전](assets/2026-12-09-navigation/before-story-390.png) · [변경 후](assets/2026-12-09-navigation/after-story-390.png), [Films 변경 전](assets/2026-12-09-navigation/before-film-390.png) · [변경 후](assets/2026-12-09-navigation/after-film-390.png)
- 768px: [Story 변경 전](assets/2026-12-09-navigation/before-story-768.png) · [변경 후](assets/2026-12-09-navigation/after-story-768.png), [Films 변경 전](assets/2026-12-09-navigation/before-film-768.png) · [변경 후](assets/2026-12-09-navigation/after-film-768.png)
- 1440px: [Story 변경 전](assets/2026-12-09-navigation/before-story-1440.png) · [변경 후](assets/2026-12-09-navigation/after-story-1440.png), [Films 변경 전](assets/2026-12-09-navigation/before-film-1440.png) · [변경 후](assets/2026-12-09-navigation/after-film-1440.png)


## 배포 후 자동 감사 수정

자동 감사 run 48329037481의 sitemap.scope가 새 모아보기 2개를 허용 경로 밖으로 판정해 실패했다(24개 발견, 22개 검사, 거부 2개). 실제 페이지는 정상이고 Lighthouse는 통과했다. shared publicReportUrl의 기존 규칙이 Story/Films 한 단계 상세만 허용한 것이 원인이다.

`/story/series/[slug]`, `/films/series/[slug]`만 추가한다. 일반 다단계 경로, 관리자/API, query·인증정보·외부 출처·인코딩 우회 차단은 유지한다. 자동 검사 제외나 실패 무시는 하지 않는다. UI/DB 변경은 없으며 별도 화면 재검사는 해당하지 않는다. 수정의 최종 검사·배포 결과는 후속 PR에 기록한다.

후속 수정 로컬 검증: npm run check 통과(752개·타입·린트·빌드). 수정한 도구의 운영 공개 감사는 24개 발견·24개 검사·거부 0·실패 0으로 complete. 보안 직접 검토에서 새 미해결 발견 없음; 인증 수신·외부 출처·관리자/API 차단을 유지한다.


### 2026-12-10 진단 수신 단계 보완

PR #96 후 run 48332097356은 사이트맵 24개 전체 검사·실패 0이지만 진단 수신에서 실패했다. 제출본은 28개 보고서, 191,633바이트로 크기 제한 이내였다. 경로 형식 검사 뒤 diagnosticPublicScope의 실제 DB 공개 URL 집합에 모아보기가 없는 누락을 확인했고 DB 통합 시험으로 재현했다.

화면과 같은 collectionsFor를 재사용해 공개 구성원으로 존재하는 모아보기만 수신 허용한다. 공개 전/미존재/포스터 삭제로 사라진 모아보기는 거부한다. 새 테이블·운영 데이터 변경·인증 변경은 없다. 기존 실행이 running 상태로 남은 경우 30분 lease가 지난 뒤 기존 자동 만료 처리와 재실행을 사용한다.

수신 보완 공통 검사: 753개·타입·린트·빌드 통과. 실제 DB 통합 시험에서 두 모아보기 보고서 저장과 같은 제출의 중복 방지를 확인했다. 미공개 구성원/존재하지 않는 시리즈/포스터 삭제 경계를 유지하며 보안 직접 검토의 새 미해결 발견은 없다.
