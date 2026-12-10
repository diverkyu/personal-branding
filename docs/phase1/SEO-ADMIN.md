# SEO 통합 관리 — Phase 1/2

## 현행 구현·검증 (2026-12-10)

- SEO Intelligence 1-1~1-5는 main에 통합됐다. Google/Bing 실제 성과 수집·저장은 11/30 확인했으며, Naver는 수동 기록이다.
- 파일 가져오기·진단 저장·Page Analysis·일지 연결·전용 인증 수신과 GitHub 주간/배포 후 진단·월간 기술 요약을 구현했다. 마이그레이션 0009~0012는 기존 적용 기록이며 재작성하지 않는다.
- PR #95~#98의 콘텐츠 연결·모아보기 수신·사이트맵·favicon 보완이 반영됐다. 12/10 배포 후 공개 25 URL 검사와 29개 보고서 수신을 확인했다. URL 수와 출처별 보고서 수는 다르다.
- [현재 계약](SEO-ADMIN.md), [자동화 경계](SEO-INTEGRATION.md), [운영 후속 현황과 실행 근거](../operations/README.md)를 따른다. 일간 성과 크론·실제 달력 일정 실행 관찰·검색엔진 색인 완료·2차 키워드 분석은 같은 완료 표시로 묶지 않는다.


2026-12-10 · 현재 구현 및 검증 기준 · PRD A-10, 화면 ADM-SEO

## 1-4·1-5 확장 (0.76.0)

Page Analysis·일지·Naver·정기 검사 세부 계약은 [구현·검증·운영 전환](../operations/2026-11-30-seo-analysis-automation.md)을 따른다. 아래 1-3의 "실행/일지 미구현" 설명은 당시 범위다. 새 보고서는 schemaVersion=2의 제한된 `analysis`와 coverage를 검증·저장하고, v1의 자료 없는 필드는 미확인으로 유지한다. 서비스 입력의 환경은 신뢰하지 않고 서버 설정으로 정한다. 서비스는 관리자 세션을 생성하지 않는다.

## 진단 보고서 가져오기 — Intelligence 1-3 (0.75.0)

- 관리자 파일 가져오기는 `requireAdmin`을 통과한다. 별도 서비스 수신은 `/api/seo/diagnostics`의 전용 인증을 사용한다. 기존 성과·수동 일지를 보존하며 검색엔진 제출 API로 사용하지 않는다.
- `diagnostics.json` 배열 또는 단일 schemaVersion=1/2 보고서. 파일 2 MiB, 300개 보고서, 총 검사 10,000개, 개별 보고서 128 KiB/100개 검사 제한. 파일명은 저장하지 않는다. 알 수 없는 필드는 버린다.
- 서버 `SITE_URL` origin과 `VERCEL_ENV`로 저장 범위를 결정한다. 업로더가 환경을 지정할 수 없다. production/preview/local의 보고서를 서로 혼합 조회하지 않는다. Preview에서는 Preview 주소로 검사한 파일을 사용한다.
- 공개 URL 형식 검사 이후 기존 CMS 공개 조회 규칙과 대조한다. Story/Films 시리즈 모아보기도 화면과 동일한 collectionsFor의 유효 공개 구성원 2개 이상 조건으로 허용한다. draft/삭제/없는 글/빈 목록/외부/API/admin/query URL을 거부한다. 제공된 URL로 네트워크 요청을 보내지 않는다.
- 신규 `0010_bitter_thunderball`: `seo_diagnostic_runs`, `seo_findings`, `seo_finding_observations`. 기존 `0009` 불변. 기존 테이블·데이터 삭제/변경 없음.
- 파일 전체의 실행/규칙/관찰/활동 기록을 한 매개변수화 SQL 문장으로 저장한다. Neon HTTP의 대화형 트랜잭션 제약을 피하면서 파일 단위 원자성을 보장한다.
- 중복 키는 `(site, environment, toolId, runId)`. 정규화한 시각·검사 정렬을 포함한 알려진 필드의 SHA-256 digest가 같으면 신규 관찰/활동을 만들지 않는다. 같은 키의 다른 내용은 파일 전체를 거부한다. 병렬 요청도 DB 고유 제약으로 보호한다.
- 규칙 fingerprint는 site/environment/tool/source/targetUrl/ruleId. HTML과 DOM, 다른 도구의 동명 규칙을 합치지 않는다. 문구·규칙 버전·시각은 식별자에 포함하지 않는다. 과거 관찰은 덮어쓰지 않고 실행별 규칙 버전을 보존한다.
- 최초/최근 관찰 시각은 수신 순서와 무관하게 min/max로 갱신한다. 통과/미확인도 보존하며 이를 최초 실패/해결 날짜로 해석하지 않는다. 중요도·재발·일지 연결은 1-4에 구현됐다. 같은 규칙·버전의 완전한 재검사 근거를 보고 관리자가 해결을 확인한다.
- v1 또는 범위 자료가 없는 보고서는 전체 검사 범위 `unknown`을 유지한다. v2는 검증된 analysis.coverage를 저장한다. 실행 완료·모든 규칙 통과·색인 완료를 구분하고 partial/failed 또는 누락을 해결 근거로 쓰지 않는다.
- 조회는 출처 필터/20개 페이지/실행 상세. 내용은 React 텍스트로 출력하고 링크는 다시 범위 검증한다. 기존 SEO 메뉴에는 새 테이블 오류가 전파되지 않는다.
- 0010~0012는 dev·운영 적용 기록이 있다. 향후 새 마이그레이션은 대상 DB와 기존 승인을 확인하고 dev 검증 → 운영 적용·db:status → PR 배포 → 운영 읽기 확인 순서로 진행한다.

후속 통합: #77 병합 main `313d643`에 `51eaeb0`의 구현을 가져왔다. 이 문서 제목의 Phase 1/2는 초기 어드민 개발 당시 명칭이며, 현재 SEO Intelligence 로드맵에서는 **1-1 기존 어드민 통합**에 해당한다. [초기 통합 검증 기록](../operations/2026-11-28-seo-admin-integration.md), [이후 구현 순서·2차 키워드 확장](SEO-INTELLIGENCE.md#6-구현-순서와-책임-파일)을 따른다. 원래 0009는 수정하지 않는다.

## 범위와 기존 구조

Next.js 16.4.5 App Router / React 19 / Better Auth TOTP / Neon HTTP + Drizzle / Vercel. 기존 관리자 console layout과 모든 서버 액션의 requireAdmin을 재사용한다. 공개 페이지, 검색 노출 스위치, 기존 발행·정리 크론은 변경하지 않는다. 새 작업은 최신 main의 분리된 작업 트리에서 시작한다.

메뉴는 종합 대시보드, 검색 성과, 수집 및 색인 관리, SEO 기술 진단, SEO 점검 일지, 검색엔진 연동 설정이다. 수집·진단 메뉴에는 현재 할 수 있는 수동 기록/공식 링크와 후속 구현 범위를 명시한다. 기술 진단 자동화는 구현·운영 확인됐으며, 검색엔진 자동 제출·GA4·키워드 기회 분석은 완료로 표시하지 않는다.

사용 빈도에 따라 관리자 그룹 순서는 홈 → 콘텐츠 → SEO 현황 → 운영이다(2026-11-28 사용자 요청). 모바일 접기 메뉴도 콘텐츠 다음에 둔다. 0.82.0부터 좌측에는 SEO 현황 하나만 두고, 6개 하위 항목은 제목 바로 아래 탐색 탭으로 제공한다. 현재 페이지를 남색 채움·굵기·라임 하단 선과 aria-current로 구분하며 오류 화면에서도 이동 가능하다. 기존 주소·성과/일지/진단 동작은 유지한다.

## 데이터 계약

- Google: web 검색, PT 날짜, final 데이터. 날짜 합계 / 날짜+검색어 / 날짜+페이지를 별도로 조회한다. 검색어 익명화·상위 행 제한 때문에 상세 합계가 총계와 같지 않다. 차원별 50,000행 수집 상한에 도달하면 제한 상태를 표시한다.
- Bing: JSON REST GetRankAndTrafficStats의 날짜별 clicks/impressions. 여러 검색 영역이 포함되므로 Google과 합산하지 않는다. 세부 검색어·페이지와 평균 순위는 이 단계에서 미지원으로 표시한다.
- Naver: 일반 공개 성과 API는 확인되지 않음. 로그인 스크래핑 없음. 점검 일지에 조회 기간·실제 수치(선택)·공식 원본 링크를 수동 저장한다. 기간이 겹칠 수 있어 자동 성과 합계에 더하지 않는다.
- 최근 7/28/90일은 어제(UTC 달력일)를 끝으로 한 조회 범위. Google의 원본 날짜는 PT, Bing은 응답 날짜를 보존한다. 동기화마다 최근 90일을 다시 가져와 지연·수정치를 반영한다. 최신 원본 날짜와 저장 시각은 별도 표시한다. 없는 행은 0으로 채우지 않는다.
- 엔진별 마지막 성공 스냅샷을 JSONB로 원자적 upsert한다. 조회 전체가 성공한 뒤에만 교체하여 부분 실패로 기존 자료를 잃지 않는다. 속성별 해시 키와 10분 임대 잠금, 하루 성공 중복 방지, 실패 재시도 간격을 둔다. 속성 변경 시 예전 속성 자료를 현재 자료로 표시하지 않는다.
- 분야: /freediving 및 하위(여행 포함)=프리다이빙, /films 및 하위=AI 영상, 홈/About/Contact=개인 브랜딩. /story는 혼합 콘텐츠이므로 자동 추측하지 않고 관리자가 URL별 분야를 지정한다. 나머지는 미분류. GA4 문의 전환=미확인.
- 점검 상태: 조치 필요 → 수정 완료 → 재검사 대기 → 해결 완료 또는 추가 조치 → 수정 완료. 제목/대상 URL/엔진/확인일/근거 링크/메모. 버전 충돌 검사, 삭제 확인과 소프트 삭제, 활동 기록.

## 보안·검증 기준

시크릿은 환경변수에만, UI는 존재 여부만 노출한다. Google OAuth refresh token은 webmasters.readonly로 발급한다. Bing 키는 계정 범위이므로 해당 사이트 전용 계정의 최소 권한을 권장하며 코드에는 조회 메서드만 허용한다. 외부 요청은 고정된 Google/Bing 호스트, 리디렉션 거부, 시간 제한, 오류 본문/키가 들어간 URL을 로그에 남기지 않는다. 사용자 입력 URL은 표시/분류용이며 서버가 요청하지 않는다.

검증: PGlite에 전체 마이그레이션 적용, 상태 전이·충돌·입력 검증·실패 후 보존·중복/잠금·속성 변경·0/미확인·기간/CTR/가중순위·Google 페이지네이션·API 오류·크론 인증 시험. 공통 타입/린트/단위/빌드, 390/768/1440 UI 캡처, 비로그인 라우트 차단을 확인한다. 실 API·Neon dev/production 적용·진단 수신·배포 후 자동 검사는 운영 기록에서 확인됐다. 달력 일정의 실제 실행과 일간 성과 크론은 별도 확인하며 [운영 후속 현황](../operations/README.md)에 근거를 남긴다.

## 공식 근거 (2026-11-28 확인)

- https://developers.google.com/webmaster-tools/v1/searchanalytics/query
- https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data
- https://learn.microsoft.com/en-us/bingwebmaster/api-protocols
- https://learn.microsoft.com/en-us/bingwebmaster/getting-access
- https://learn.microsoft.com/en-us/dotnet/api/microsoft.bing.webmaster.api.interfaces.iwebmasterapi.getrankandtrafficstats?view=bing-webmaster-dotnet
- https://searchadvisor.naver.com/guide/report-crawl-refine
- https://help.naver.com/service/30010/contents/17583?lang=ko&osType=PC
