# 운영 기록과 후속 현황

최근 갱신 **2026-12-15**. 항목별 확인 시점은 연결한 근거를 따른다. 날짜별 기록은 당시 사실을 보존하며, 나중에 바뀐 상태는 이 파일의 후속 현황에 적는다. 시크릿·연결 문자열·쿠키·비공개 개인정보는 남기지 않는다.

## 후속 현황

| 항목 | 확인된 결과 | 근거·남은 확인 |
| --- | --- | --- |
| 운영/개발 환경 | Production은 Neon production, 로컬·Preview는 dev. 도메인·SITE_URL·옛 임시 주소 308 확인 | [11/14 환경](2026-11-14-admin-setup-handoff.md), [인프라 현행 설정](../phase1/INFRASTRUCTURE.md). 현재 비용·소유 이전은 별도 확인 |
| 관리자·콘텐츠 | 운영 로그인·TOTP, Blob 연결·운영 업로드, Story/Films 발행 확인 | [11/17 기록](2026-11-17-content-publishing-handoff.md). Preview의 실제 업로드와 저장소 분리 완료는 별도 미확인 |
| Travel 첫 글 | 12/15 발리카삭 공개 목록·상세 200, PC·모바일과 사이트맵 확인 | [첫 글 검수 기록](2026-12-13-travel-first-draft.md#공개-확인--2026-12-15). 두 지역의 글이 공개되면 필터 조합을 운영에서 검증 |
| Google/Bing API | 실제 성과 조회·저장·다시 읽기 확인 | [11/30 API 검증](2026-11-30-search-api-production.md). 소유 확인·OAuth 앱 게시와 인증 심사·일간 크론 성공은 다른 상태 |
| 진단 저장·자동화 | 0009~0012 적용, 파일 가져오기·분석·일지 연결·Naver 수동 기록·전용 수신 구현. 운영 배포 후 실제 실행 확인 | [11/29 저장](2026-11-29-seo-diagnostic-production.md), [11/30 자동화](2026-11-30-seo-analysis-production.md), [병합 후 확인](2026-11-30-pr-merge-delegation.md) |
| 관리자 탐색 | SEO 여섯 내부 탭·사이트 설정 페이지 탭 등 PR #94 반영 | [12/1 구현·검증](2026-12-01-admin-navigation.md). 운영 관리자 저장 조작의 미검증 항목은 자동 완료 처리하지 않음 |
| 콘텐츠 연결 | 서버 렌더링 목록·링크 페이지 이동·시리즈 모아보기·관련 글·본문 링크 정책, PR #95~#97 반영 | [12/9 구현·회귀](2026-12-09-seo-navigation-renewal.md). 새 디자인 시안 적용과 별개 |
| 사이트맵·favicon | PR #98 반영. XML 요청 시 생성·공개 데이터 5분 캐시 유지, favicon.ico 48px HTTP 200. 12/10 사이트맵 25 URL | [발견·검증 기록](2026-12-10-search-submissions.md), [PR #98 최종 결과](https://github.com/diverkyu/personal-branding/pull/98). 기존 로고 재사용이며 새 디자인 승인 아님 |
| 배포 후 진단 최종 확인 | 25 URL 검사, 실패/거부/생략 0, 29개 보고서 수신 complete | [진단 실행 48443869067](https://github.com/diverkyu/personal-branding/actions/runs/48443869067), [운영 Lighthouse 48443629706](https://github.com/diverkyu/personal-branding/actions/runs/48443629706). 보고서 수는 URL 수와 다름 |
| Google 제출 | 12/10 사이트맵 성공·발견 25, 우선 URL 6개 색인 요청 접수 | [PR #98](https://github.com/diverkyu/personal-branding/pull/98). 당시 색인 보고서 12/4 기준 16개 색인·의도한 빈 목록 2개 noindex. 전체 재색인 완료 아님 |
| Bing 제출 | 12/10 사이트맵 Success·25 URL 제출 접수, 최신 robots Tester Allowed | [PR #98](https://github.com/diverkyu/personal-branding/pull/98). 홈의 과거 robots 차단 기록과 Live URL 검사 로드 실패는 실제 재크롤링 완료로 처리하지 않음 |
| Naver 제출 | 기존 11/28 사이트맵 등록 유지, 12/10 총 25 URL 수집 요청 접수 | [PR #98](https://github.com/diverkyu/personal-branding/pull/98). 같은 사이트맵 재제출의 새 성공 확인은 없음. 당시 12/8 진단 색인 0; 수집 접수와 실제 색인 구분 |
| 개인정보 처리방침 | 11/28 시행본 게시, 기존 운영 기록 버전 2.0. 12/10 공개 본문 확인 | [법무 현황](../legal/README.md). 동의 문구별 게시 버전·전문가 검토 완료는 미확인 |

## 미실행·미확인 항목

| 항목 | 다음 확인과 경계 |
| --- | --- |
| 일간 성과·예약 발행·자동 파기 | 코드상 각각 13:00·09:00·03:30 KST, 공용 CRON_SECRET. 11/30에는 미활성 기록. 현재 인증 설정·실행 로그는 미확인. GitHub 기술 진단 성공이나 공개 글 존재로 추정하지 않음 |
| 주간·월간 달력 일정 실행 | 코드 등록·운영 설정과 배포 후 진단/월간 집계 경로 검증은 확인. 개별 정기 실행 이력은 해당 Actions run으로 확인 |
| Resend | 코드 구현. 발신 도메인·키·실제 수신 성공 확인 필요 |
| 개인정보 이행 | 미확정 문의·소식 받기 1년 정리, 확정 문의 게시 기준의 별도 보관·수동 파기, 동의 문구 버전과 법무 검토 확인 |
| 요금제·소유·도메인 | Pro 전환, Neon 약관·소유 이전, 도메인 자동 갱신의 현재 계정 증거 확인. 과금·이전은 별도 승인 범위 |
| Vercel 프로젝트 | PR #98에서 두 Production 배포 성공 확인. 별도 프로젝트의 유지 목적·정리 여부는 운영 결정이며 삭제하지 않음 |
| 보안·운영 복구 | 12/9 기록의 npm audit 20건에 대한 영향·해소 검토, 백업 복원·기타 SECURITY 미검증 항목. 검사 실행과 조치 완료를 구분 |
| 실제 사용자·콘텐츠 검증 | 실제 기기·보조기기·Instagram 재생, 작품 줄거리·제작 노트·투어 사진/주소 등 원본 사실 확인. 자동 검사 통과로 대체하지 않음 |
| 검색 성과·확장 | 실제 색인·유입·문의 성과, 키워드 기회 분석·장기 이력·GA4·IndexNow는 제출/진단 완료와 별도 |

권한·병합은 [AGENTS §7](../../AGENTS.md#7-git과-pr), 환경·일정은 [INFRASTRUCTURE](../phase1/INFRASTRUCTURE.md), 개인정보 게시/초안 구분은 [법무 README](../legal/README.md)를 따른다.

## 날짜별 기록

아래는 당시 작성된 근거다. 진행 중인 디자인 개편의 계획·기준선·에셋은 이번 문서 현행화 범위에서 제외했으며 저장소 루트 README의 기존 진입점을 유지한다.

| 날짜 | 기록 |
| --- | --- |
| 2026-12-13 | [Travel 첫 글 초안·미리보기와 발행 후 확인](2026-12-13-travel-first-draft.md) |
| 2026-12-10 | [리뉴얼 시안 여백·메뉴·About 사진 보완](2026-12-10-editorial-navigation-layout.md) |
| 2026-12-10 | [2026-12-10 검색엔진 제출 및 파비콘 보완](2026-12-10-search-submissions.md) |
| 2026-12-10 | [리뉴얼 시안 콘텐츠 바깥 실선 제거](2026-12-10-editorial-outline-fix.md) |
| 2026-12-09 | [SEO 연결 구조 개편 · 2026-12-09](2026-12-09-seo-navigation-renewal.md) |
| 2026-12-01 | [Story 목록 소개 문구 · 2026-12-01](2026-12-01-story-subtitle.md) |
| 2026-12-01 | [소셜·PC 레이아웃·히어로 관리 개선](2026-12-01-social-layout-hero.md) |
| 2026-12-01 | [홈 히어로 아래 문구 띠 가운데 정렬](2026-12-01-home-band-center.md) |
| 2026-12-01 | [관리자 탐색 정리 · 2026-12-01](2026-12-01-admin-navigation.md) |
| 2026-11-30 | [투어 카드의 갤러리 대표 사진 연결](2026-11-30-tour-card-cover.md) |
| 2026-11-30 | [SEO Page Analysis·Naver·정기 검사 운영 검증](2026-11-30-seo-analysis-production.md) |
| 2026-11-30 | [SEO Intelligence 1-4·1-5 구현 및 운영 전환](2026-11-30-seo-analysis-automation.md) |
| 2026-11-30 | [Google·Bing 검색 성과 운영 연결 검증](2026-11-30-search-api-production.md) |
| 2026-11-30 | [PR 병합 위임과 운영 확인](2026-11-30-pr-merge-delegation.md) |
| 2026-11-30 | [Lucia SEO 운영·개발 인수인계](2026-11-30-lucia-seo-handoff.md) |
| 2026-11-30 | [홈 Story 단일 글 배치 수정 · 2026-11-30](2026-11-30-home-story-layout.md) |
| 2026-11-29 | [SEO Intelligence 1-3 — 보고서 가져오기·진단 저장/조회](2026-11-29-seo-diagnostic-storage.md) |
| 2026-11-29 | [SEO Intelligence 1-3 운영 반영](2026-11-29-seo-diagnostic-production.md) |
| 2026-11-29 | [SEO Intelligence 1-2 — 검사 계약 통합](2026-11-29-seo-diagnostic-contract.md) |
| 2026-11-28 | [SEO Intelligence 도구 설치·검증 및 다음 세션 인수인계](2026-11-28-seo-intelligence-tooling.md) |
| 2026-11-28 | [SEO 개발 DB 실제 검증 결과](2026-11-28-seo-dev-verified.md) |
| 2026-11-28 | [SEO 메뉴 순서 변경과 개발 DB 검증 준비](2026-11-28-seo-dev-validation-pending.md) |
| 2026-11-28 | [전체 페이지 SEO 보완 · 문구 검토표](2026-11-28-seo-content-review.md) |
| 2026-11-28 | [SEO 어드민 1-1 운영 반영](2026-11-28-seo-admin-production.md) |
| 2026-11-28 | [SEO 통합 관리자 Phase 1/2 인수인계](2026-11-28-seo-admin-phase12.md) |
| 2026-11-28 | [SEO Intelligence 1-1 — 기존 어드민 통합](2026-11-28-seo-admin-integration.md) |
| 2026-11-28 | [검색엔진 등록 안내 — 구글 · 네이버 · 빙 (2026-11-28)](2026-11-28-search-engine-registration.md) |
| 2026-11-28 | [전체 홈페이지 리디자인 시안 인수인계](2026-11-28-editorial-redesign-handoff.md) |
| 2026-11-20 | [Story 썸네일 연결](2026-11-20-story-thumbnail.md) |
| 2026-11-17 | [이미지 저장소·콘텐츠 발행·문의 이메일 인수인계](2026-11-17-content-publishing-handoff.md) |
| 2026-11-14 | [관리자 설정 및 운영·개발 환경 인수인계](2026-11-14-admin-setup-handoff.md) |
