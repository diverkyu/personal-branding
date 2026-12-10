# app — diverkyu.com 사이트

Next.js 16 기반의 공개 사이트와 CMS 어드민. 규약은 저장소 루트의 [AGENTS.md](../AGENTS.md), 설계는 [docs/phase1/](../docs/phase1/)를 본다.

기존 정적 시안(`../dist`, `../scripts`)과는 **별개**이며 서로 영향을 주지 않는다.

## 시작하기

Node.js 24 이상(LTS)이 필요하다.

```bash
cd app
npm ci
cp .env.example .env.local   # 값을 채운다 (커밋 금지)
npm run dev                  # http://localhost:3000
```

## 명령

SEO 진단 파일은 관리자 > SEO 현황 > SEO 기술 진단에서 가져옵니다. 현재 환경의 `SITE_URL`로 검사한 `diagnostics.json`을 선택하세요. 서버 HTML/DOM/Lighthouse 관찰을 구분합니다. v2의 검증된 범위를 표시하고 v1 또는 자료가 없는 범위는 미확인으로 유지합니다. [입력·저장 계약](../docs/phase1/SEO-ADMIN.md#진단-보고서-가져오기--intelligence-1-3-0750).

`npm run seo:diagnostics-dev`는 확인된 Neon dev 전용 실제 DB·브라우저 검증입니다. 기존 `SEO_TEST_DB_BRANCH=dev` 확인 후 사용하며, 필요한 경우 `-- --migrate`로 검토된 0010~0012 중 미적용분만 적용합니다. 기존 계정·키 대신 프로세스 내부 임시 인증 키와 로컬 시험 계정을 사용합니다. 테스트 후 해당 계정·진단·활동 기록만 정리하고 기존 데이터 건수를 확인합니다. 결과/캡처는 Git에서 제외된 `artifacts/seo-diagnostics-dev/`에 둡니다. 운영 DB에는 실행하지 않습니다.

| 명령 | 하는 일 |
| --- | --- |
| `npm run seo:audit -- https://www.diverkyu.com --expect-on` | 공개 서버 HTML 검사·JSON 출력. 기본 100 URL 상한; 운영 데이터 변경 없음 |
| `npm run seo:lhci -- local` | 로컬 fixture Lighthouse 기준선 |
| `npm run seo:scheduled -- manual` | 설정된 공개 사이트 진단 후 인증 수신 API에 결과 저장. 단순 파일 검사와 구분, 설정된 자동화 범위에서 사용 |
| `npm run test:seo-tools` | 공통 진단 계약·배포 이벤트 검증 시험 |
| `npm run seo:dev-smoke` | dev 전용 분석·일지·서비스 수신 통합 검증. dev 대상과 기존 설정 먼저 확인 |
| `npm run typecheck` | TypeScript strict 검사 |
| `npm run lint` | ESLint (`console.log`, 빈 `catch` 금지 포함) |
| `npm run test` | Vitest 단위 시험 |
| `npm run build` | 운영 빌드 (글꼴을 내려받아 자체 호스팅하므로 인터넷 연결 필요) |
| `npm run check` | 위 네 가지를 차례로 |
| `npm run db:generate` | 스키마(`src/db/schema.ts`) 변경으로 마이그레이션 SQL 생성 (DB 접속 불필요) |
| `npm run db:migrate` | `DATABASE_URL`의 DB에 마이그레이션 적용 |
| `npm run db:status` | 코드와 DB의 마이그레이션 차이를 **읽기만** 해서 보여 줌 (배포 전 dev·운영 모두 확인) |
| `npm run admin:create` | 어드민 계정 생성 (`admin:reset-password`, `admin:reset-2fa`도 있음). 비밀번호는 터미널에서 직접 입력 |
| `npm run test:remote` | 배포된 주소 스모크 시험 (`REMOTE_URL=… npm run test:remote`, 절차는 INFRASTRUCTURE §10) |
| `npm run db:cleanup-smoke` | dev DB에서 원격 스모크 시험의 가짜 문의만 정리. 운영 대상 사용 금지 |
| `npm run dev:seed` · `dev:seed-clean` | **개발 DB 전용** 전체 시험 데이터(Story·Films·장비·여행·투어·신청·후기·About·처리방침·이미지)를 넣고/지움. 개발 서버가 이미지를 보여 주려면 `.env.local`에 `MEDIA_STORE=local`. 시험이 아닌 발행 콘텐츠가 있으면 멈춤 |
| `node scripts/make-app-icons.mjs` | 홈 화면 추가 PNG(192·512·maskable·iPhone 180)와 기존 로고의 48px favicon.ico 생성. 새 디자인 적용은 별도 승인 경계 |
| `npm run test:e2e` | 운영 빌드를 3100 포트(`E2E_PORT`로 변경 가능)로 띄워 Chrome에서 390 / 768 / 1440 폭으로 시험. Playwright 결과는 `test-results/`, 별도 운영 캡처는 `artifacts/`에 저장 |

E2E는 설치된 Chrome을 쓴다. 번들 Chromium을 쓰려면 `PW_CHANNEL= npx playwright install chromium` 후 `PW_CHANNEL= npm run test:e2e`.

## 구조

```text
src/
├── app/          # 라우트 (얇게 유지) — 공개 화면, admin/ (어드민), api/ (auth, cron/seo·publish·cleanup, seo/diagnostics), manifest.ts
├── components/   # ui/ (기본 요소), site/ (카드 등), layout/ (헤더·푸터) — 쇼케이스: /dev/components
├── config/       # 상수·환경변수 해석 (단일 출처)
├── data/         # 콘텐츠를 읽는 유일한 입구 — 공개 조회(*.ts·*Queries.ts), 어드민 조회·변경(admin/)
├── content/      # 콘텐츠 유형 정의·본문 검사기·렌더러·발행 규칙
├── editor/       # Tiptap 편집기
├── db/           # 스키마(Drizzle), 운영 DB 연결 (마이그레이션은 ../drizzle)
├── seo/          # 성과 모델·진단 계약·분석/검사 규칙
├── settings/     # 사이트 설정 목록·읽기·연락처/SNS·동의 문구
├── about/ home/ reviews/ media/   # 영역별 순수 규칙 (About 필드, 홈 히어로, 후기, 이미지 처리)
├── mail/         # 접수 알림 메일 어댑터 (Resend)
├── lib/          # 공통 로직·로거·오류·인증·구조화 데이터·SEO 메타(seo.ts) (순수 함수 위주)
├── styles/       # 디자인 토큰 (DESIGN-SYSTEM.md §2)
├── types/        # 콘텐츠 스키마
└── instrumentation.ts   # 서버 시작 시 설정 점검 로그
public/icons/     # 홈 화면 추가 아이콘 (scripts/make-app-icons.mjs 로 생성)
scripts/          # 계정·시드·마이그레이션 점검·아이콘 생성 스크립트
tests/e2e/        # Playwright 시나리오
```

`data/`는 콘텐츠를 읽는 유일한 입구다. `DATABASE_URL`이 있으면 Neon DB의 공개 콘텐츠(태그 캐시 최대 5분)를, 없으면 로컬 개발·시험 전용 가상 데이터(`fixtures.ts`)를 돌려준다(배포 환경에서는 가상 데이터를 쓰지 않는다). 어드민 코드는 `data/admin/`, 콘텐츠 유형·본문 검사기는 `content/`, 사이트 설정·동의는 `settings/`, 알림 메일은 `mail/`, 어드민 화면은 `app/admin/`에 있다. `types/`는 콘텐츠 스키마다.

## SEO 진단 파일·자동 수신 (현행)

`npm run seo:audit -- https://www.diverkyu.com --expect-on`은 공개 사이트맵의 서버 HTML을 읽고 `artifacts/seo-audit/diagnostics.json`(보고서 배열)과 `summary.json`(실행 범위)을 생성한다. 기존 표 출력과 실패 종료 코드를 유지한다. 기본 최대 100개, 문서 2 MiB, 요청 20초·전체 10분, 리디렉션·재시도 0회다. `--expect-off`는 로컬/Preview 차단 기대값이며 HTTPS 외에는 명시한 loopback만 허용한다. 사이트 루트 주소만 입력하고 비밀 값·쿠키를 전달하지 않는다.

`npm run test:e2e -- tests/e2e/seo.spec.ts`는 DB 없는 기존 로컬 fixture에서 서버 HTML과 렌더링 DOM을 같은 규칙으로 비교한다. 각 화면 폭의 `test-results/.../seo-diagnostics.json`, `seo-summary.json`과 첨부 파일이 남는다. `npm run seo:lhci -- local`의 별도 실험실 보고서는 기존 `artifacts/lighthouse/`에 남는다. CI의 기존 Lighthouse 작업에 DOM 검사와 결과 파일 보관을 추가했다. 별도 seo-scheduled 워크플로가 주간·운영 배포 후 검사와 월간 기술 요약·전용 수신을 담당한다.

세 출처는 `parseDiagnosticReport` 계약을 공유한다. `source`와 `ruleSetVersion`은 새 출력에 포함되며 기존 필드만 있는 보고서도 읽는다. `complete`는 계획한 범위의 검사 완료이지 SEO 오류 없음·색인 완료가 아니다. `partial`/`failed`, 실패/생략 수와 개별 `unknown`을 함께 읽는다. 파일 가져오기·DB 저장·일지 연결·자동 수신은 구현·운영 확인됐다. 현재 v1/v2 계약은 [SEO-ADMIN](../docs/phase1/SEO-ADMIN.md), 실행 근거와 미확인은 [운영 현황](../docs/operations/README.md)을 따른다.

## 환경변수 설정

[.env.example](.env.example) 참고. 문의·소식 신청 저장소(`INQUIRY_STORE`)는 운영·프리뷰에서 `postgres`로 둔다(비어 있으면 폼은 저장하지 않고 실패 안내를 보여 준다). 핵심은 `SITE_URL`(사이트 주소 단일 출처)과 `SITE_INDEXING`이다. 보통 비워 두고 운영 배포·실제 도메인·관리자 seo.indexing=on 조건을 따른다. off는 강제 차단, on은 환경 가드보다 우선하는 강제 허용이므로 로컬·Preview에 쓰지 않는다.

**주의**: 정적 페이지에는 `SITE_URL`, `SITE_INDEXING`, `ENABLE_COMPONENT_SHOWCASE`가 **빌드 때** 반영된다. 값을 바꾸면 다시 빌드해야 한다 (도메인이 바뀔 때도 마찬가지).
