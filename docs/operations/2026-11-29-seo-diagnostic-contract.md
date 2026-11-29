# SEO Intelligence 1-2 — 검사 계약 통합

2026-11-29 KST. 사용자 구현·테스트·PR 요청. PR #79 병합 main `e2bcbdd`에서 `feat/seo-diagnostic-contract` 시작. 근거: PRD W-4/ADM-SEO, SEO-INTELLIGENCE §5~6. 기존 종료 기록 `3f5d13a`는 로컬 `docs/seo-handoff-2026-11-29` 브랜치에 보존했다.

## 문제와 변경

기존 `seo:audit`는 경고 표만 출력했고, DOM 검사는 테스트 통과 여부만 남겼다. 다음 어드민 저장 단계에서 재사용할 수 있도록 기존 공통 JSON 검증기·Lighthouse 출력을 유지하면서 두 검사 출력을 연결했다.

- `report.ts`: 기존 schemaVersion=1 필드는 보존. 선택 필드 source(server-html/rendered-dom/lighthouse-lab), ruleSetVersion을 검증하고 반환한다. 기존 보고서도 유효하다.
- `document.ts`, `html.ts`: 같은 문서 추출·규칙으로 서버 HTML과 렌더링 DOM을 비교한다. 검색 제목/설명/OG/canonical/robots, H1·heading 계층, alt, JSON-LD 기본 필드·작성자 연결, 중복 메타와 관측된 내부 링크를 기록한다. JSON-LD 오류가 다른 검사 결과를 지우지 않는다.
- `audit.ts`, `transport.ts`, `robots.ts`: 기존 CLI의 사이트맵 순회를 분리해 검사 가능한 구조로 만들었다. 별도 크롤러 서비스나 관리자 기능을 추가하지 않았다. 그룹별 일반 robots 규칙·Allow 우선순위·wildcard를 읽고, 정규식 실행 없이 경로를 비교한다.
- `seo-audit.mjs`: 기존 origin/expect-on/expect-off와 표 출력을 유지하며 검증된 diagnostics.json 및 summary.json을 추가한다. 실패/부분 검사/실제 fail 항목은 exit 1, 완전한 검사이고 fail이 없으면 exit 0. 실행 시작 시 이전 결과를 비워 과거 성공 자료를 현재 결과로 보이지 않게 한다.
- 기존 DOM E2E: 로컬 fixture의 SSR/DOM 결과와 차이를 보고서로 남긴다. 본문 첨부만으로는 list reporter가 파일을 남기지 않는 것을 확인해 outputPath에 JSON을 직접 저장하고 첨부한다.
- 기존 Lighthouse 결과에 출처·규칙 버전 추가. 기존 GitHub Actions 작업에 DOM 검사와 test-results 보관을 추가했으며 스케줄·새 크론은 만들지 않았다.
- npm 의존성 추가 없음. 기존 tsx/jsdom/Playwright 재사용. jsdom의 사용 범위에 대한 최소 로컬 타입 선언만 추가했다.

## 출력과 해석

| 검사 | 파일 | 범위 |
| --- | --- | --- |
| `npm run seo:audit -- https://www.diverkyu.com --expect-on --max-pages=20` | `app/artifacts/seo-audit/diagnostics.json`, `summary.json` | 실행 시점 운영 사이트맵의 허용된 공개 URL |
| `npm run test:e2e -- tests/e2e/seo.spec.ts` | `app/test-results/<시험별 경로>/seo-diagnostics.json`, `seo-summary.json` | 기존 로컬 fixture, 390/768/1440 폭 |
| 기존 `npm run seo:lhci -- local` | `app/artifacts/lighthouse/diagnostics.json`, `summary.json` | 별도 모바일 실험실 측정. 실사용자 INP 아님 |

보고서는 페이지별 `(toolId, runId)`가 구분된다. DOM/서버의 같은 관찰 묶음은 runId를 공유하고 toolId/source로 구분한다. 전체 범위·완료 여부는 요약 파일을 함께 읽는다. `complete`는 계획된 범위의 수집·파싱 완료이며 모든 SEO 규칙 통과나 실제 색인을 의미하지 않는다. 실제 관찰된 HTTP 오류는 fail, 통신/본문 크기/파싱 문제는 unknown과 부분 실패로 표현한다. 누락된 본문을 제목·설명 누락으로 단정하지 않는다.

제한: 기본/최대 100페이지, 한 문서 2 MiB(스트림 실측 포함), 요청 20초, 전체 10분, 순차 요청, 리디렉션·재시도 0회. robots/sitemap 2회 외의 추가 링크 수집은 없다. 외부 도메인·인증정보·쿼리/fragment·관리자/API/개발 경로와 허용 목록 밖의 주소는 거부한다. 거부 주소 원문과 원시 HTML·쿠키는 출력하지 않는다. XML DTD·sitemapindex 재귀는 지원하지 않는다.

H1 개수·설명 길이는 권장사항(warn), 빈 alt는 의미 확인(unknown)이다. 내부 링크는 이미 관측한 페이지의 HTTP 상태만 대조하며 사이트맵에 없는 링크는 미검사로 남긴다. 고립 페이지·외부 이미지/영상 접근·실제 공개 여부와 CMS 대조·엔진별 robots 전체 규칙·구조화 데이터의 의미 일치·리치 결과 자격·실제 색인·실사용자 CWV는 이 단계에서 완료로 표시하지 않는다.

## 실제 검증

- 타입 검사·ESLint 통과.
- 전체 단위 테스트 **71파일 / 669건 통과**. 진단 집중 검사에는 기존 계약 호환, origin/범위 제한, 중복/상한/부분 검사, robots 그룹·경로, HTTP 오류·타임아웃·본문 상한, JSON-LD 오류, SSR/DOM 차이를 포함한다.
- 기존 SEO·콘텐츠 SEO·SEO 관리자 비로그인 차단/크론 인증 E2E **30건 통과**, skip 0. 390/768/1440에서 각각 실행. 기존 DB 없는 fixture 설정으로 Next 운영 빌드·실제 Chrome 실행을 완료했다. 인증된 dev CRUD를 다시 실행한 것은 아니다.
- 로컬 fixture **36 URL × 3폭**, 각 폭마다 서버 HTML 36개 + 렌더링 DOM 36개 = 보고서 72개를 파일에서 재확인했다. 각 요약 complete, 생략 0, 검색 정보 비교 차이 0. Chrome `158.0.8127.37`, 로컬 Node `26.13.1`; CI 설정은 기존 Node 24 유지.
- 운영 공개 검사: **2026-11-29 20:50 KST**, max-pages=20. 발견/허용/검사 14개, 실패·거부·중복·생략 0, complete, exit 0. 보고서는 사이트 발견 결과 1개 + 페이지 14개. 관찰 pass 322, unknown 62, warn/fail 0. unknown을 성공으로 합산하지 않는다. 실제 검색 순위나 색인 완료를 검증한 결과는 아니다.
- 초기 샌드박스 빌드는 Windows junction 권한 문제로 중단되어 허용된 실행 환경에서 재검증했다. 첫 브라우저 연결의 타입·모듈 호환 문제와 JSON 파일 미보존을 수정하고 최종 E2E를 다시 통과했다.
- Lighthouse 측정 알고리즘은 유지했다. 해당 계약 단위 검사는 실행했으며 새 로컬 Lighthouse 실측은 이번에 반복하지 않았다. PR의 원격 CI 실행 결과는 GitHub 검사 기록을 별도 확인한다.

원시 산출물은 기존 git 무시 경로에만 남긴다. 문서/PR에는 위의 집계와 검증 범위만 공유한다.

## 보존·보안·다음 단계

공개 페이지·브랜드 디자인·카피·관리자 메뉴/인증·DB 스키마·0009·성과 동기화와 기존 크론은 변경하지 않았다. 운영 DB 변경·시크릿 조회·검색엔진 제출·운영 배포·유료 호출 없음. 스킬/MCP 재설치 없음. Playwright MCP 기본 보류 유지.

보안 점검(security-guidance): Codex에서 플러그인 미실행, AGENTS §9.4에 따른 직접 검토. 요청은 사용자 지정 origin의 허용된 공개 경로와 고정 robots/sitemap만, redirect manual·credentials omit. HTML 파서는 스크립트/리소스를 실행하지 않고 브라우저 테스트는 별도 로컬 fixture를 사용한다. 결과에 HTML·쿠키·헤더 값·거부 URL 원문을 남기지 않는다. 파일 업로드 API나 관리자 권한 우회 경로가 없다.

**다음은 1-3:** 이 PR의 사람 병합 후 최신 main에서 requireAdmin 기반 파일 가져오기와 진단 실행/관찰 저장·조회, 중복 수신·트랜잭션 검증을 구현한다. 실제 CMS 공개 URL 대조를 추가하며 0009는 재생성하지 않는다. 이후 1-4 일지 연결, 1-5 정기 자동화와 실제 성과 API 연결, 2차 키워드 제안 순서다.
