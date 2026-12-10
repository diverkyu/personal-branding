# SEO 관리자와 자동화 도구의 연동 경계

2026-12-10 · 기존 관리자·검사기·서비스 수신의 현재 계약. 과거 접합 과정은 날짜별 운영 기록에 보존한다.

## 후속 통합 현황

SEO Intelligence 1-1~1-5는 main에 통합됐다. Google/Bing 성과 수집·저장, 관리자 파일 가져오기, 진단 상세·일지 연결, Naver 수동 기록, 전용 서비스 수신을 구현·검증했다. 최신 완료·미확인 상태는 [운영 후속 현황](../operations/README.md), 입력·저장 계약은 [SEO-ADMIN](SEO-ADMIN.md)을 따른다. 설치된 스킬이나 코드 존재만으로 외부 실행 완료를 주장하지 않는다.

## 현재 구현 — 그대로 재사용할 경계

| 소유 파일·경로 (`app/` 기준) | 책임 |
| --- | --- |
| `src/seo/model.ts` | 엔진·점검 상태·URL·분야 분류 |
| `src/data/seo/providers.ts`, `sync.ts`, `store.ts` | Google/Bing 읽기 성과·동기화 잠금·마지막 성공 보존·수동 일지 |
| `src/seo/diagnostics/report.ts`, `analysis.ts`, `import.ts` | v1/v2 입력·공개 URL 형식·제한된 분석·파일 한도 |
| `src/data/seo/diagnostics.ts` | 실제 CMS 공개 범위 대조, 원자 저장·중복/충돌·실행/관찰 조회 |
| `src/app/admin/(console)/seo/` | 관리자 requireAdmin, 진단·일지 UI/액션 |
| `src/app/api/seo/diagnostics/route.ts` | 전용 토큰으로 실행 시작·완료/실패 수신 및 월간 기술 요약. 관리자 세션 생성 없음 |
| `src/app/api/cron/seo/route.ts` | Google/Bing 성과 수집. 기술 진단 업로드 API 아님 |
| `scripts/seo-audit.mjs`, `seo-lighthouse.mjs`, `seo-scheduled.mjs` | 서버 HTML·실험실 검사와 CI 실행/수신 조정 |

마이그레이션 0009~0012와 기존 SQL/메타/이름은 불변이다. 새 스키마 변경은 최신 main에서 생성하고 AGENTS §8의 대상·승인·적용 검증을 따른다.

## 다른 세션에서 독립적으로 진행할 수 있는 작업

읽기 전용 진단·보고서 해석은 별도 작업 디렉터리에서 진행할 수 있다. 기존 관리자 파일을 동시에 수정하거나 다른 세션의 체크아웃에서 브랜치를 바꾸지 않는다. 두 번째 크롤러·제공자·대시보드·일간 크론을 만들지 않는다.

공유 경계는 `src/db/schema.ts`, `drizzle/meta/_journal.json`, `vercel.json`, 관리자 탐색·CSS, `data/admin/audit.ts`, `package.json`, PRD/CHANGELOG다. 최신 main과 열린 PR의 변경을 먼저 대조한다.

## 외부 진단 보고서 계약

- 보고서 필수 필드: `schemaVersion`, `toolId`, `runId`, `checkedAt`, `targetUrl`, `checks`. 검사 항목은 `ruleId`, `outcome(pass/warn/fail/unknown)`, `summary`, `evidenceUrl`이다.
- `source`와 `ruleSetVersion`은 선택 필드. v2의 선택 `analysis`는 제한된 공개 페이지 사실·실험실 지표·검사 범위를 담는다. v1 호환을 유지하고 없는 자료는 미확인으로 표시한다.
- 파일 배열/단일 보고서와 서비스 실행 요청의 바깥 형식은 다르다. 서비스 요청은 기존 실행·수신 파서를 재사용한다. 파일을 임의로 서비스 요청 본문으로 보내지 않는다.
- 파일은 2 MiB·300개 보고서·총 10,000개 검사, 개별 보고서는 128 KiB·100개 검사 한도다. 서비스 한도·필드는 `src/seo/diagnostics/service.ts`와 `src/data/seo/automation.ts`의 현재 파서를 따른다.
- 저장 중복 키는 site/environment/toolId/runId. 동일 키의 동일 정규화 내용은 재저장하지 않고 내용이 다르면 거부한다. 규칙 식별과 일지 연결 기준은 SEO-ADMIN을 따른다.
- 신뢰 origin과 저장 환경은 서버가 정한다. 형식 검사 뒤 실제 공개 콘텐츠와 대조하며 공개 구성원 조건을 충족한 Story/Films 모아보기도 허용한다. 외부·관리자·API·쿼리·초안·삭제·없는 URL은 거부한다.
- URL은 검증할 데이터이며 가져오기 중 서버가 임의 URL을 요청하지 않는다. 원시 HTML·쿠키·토큰·비공개 개인정보를 저장하지 않는다.
- complete는 검사 범위 완료다. 실패·생략·미측정과 색인 여부를 구분한다. 자동 관찰은 수동 일지나 해결 상태를 덮어쓰지 않는다.

## 자동화와 승인 경계

GitHub 기술 진단은 고정 SITE_URL과 `SEO_DIAGNOSTICS_TOKEN`을 사용한다. 운영 배포 이벤트는 정확한 환경 이름, Vercel bot 생성자/발신자와 최신 main SHA를 검증한다. 브라우저 검사는 CI에서 수행하며 요청 핸들러 안에서 돌리지 않는다.

주간 월요일 06:17 KST, 월간 1일 09:17 KST와 운영 배포 후 검사가 코드에 등록돼 있다. 실제 배포 후 실행·수신과 월간 집계 경로는 확인됐으며 달력 일정 실행 이력은 별도 관찰한다. Vercel 성과·발행·파기는 공용 CRON_SECRET을 사용하며 이 기술 진단의 성공으로 활성화 여부를 추정하지 않는다([INFRASTRUCTURE §12](INFRASTRUCTURE.md#12-자동-작업과-확인-경계-2026-12-10)).

맡긴 작업의 PR 병합·기존 자동 배포는 AGENTS §7의 지속 승인을 따른다. 운영 DB·데이터 변경, 검색엔진 실제 제출, 비용·발송은 기존 승인 범위를 확인한다. 일반 페이지 Indexing API·로그인 스크래핑·승인 없는 제출을 추가하지 않는다.

## 접합 순서

1. 최신 main과 열린 작업을 대조하고 해당 소유 계층을 수정한다.
2. v1 호환·v2 한도·공개 범위·중복/충돌·부분 실패·수동 일지 보존을 검증한다.
3. 새 마이그레이션이 있으면 dev와 승인된 운영 대상에 적용·검증한다. 기존 0009~0012를 재작성하지 않는다.
4. 변경에 필요한 검사와 PR 검토 후 검증한 head를 병합한다. 운영에서 해당 기능 결과를 확인한다.

과거 근거: [초기 통합](../operations/2026-11-28-seo-admin-integration.md), [진단 저장](../operations/2026-11-29-seo-diagnostic-production.md), [실제 성과 API](../operations/2026-11-30-search-api-production.md), [자동화 운영](../operations/2026-11-30-seo-analysis-production.md). 당시 미구현 표시는 현재 상태를 대신하지 않는다.
