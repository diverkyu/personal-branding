# personal-branding

**[SEO 콘텐츠 전략 프로젝트](docs/phase1/seo-content-strategy/README.md)** · [진행 현황과 다음 작업](docs/phase1/seo-content-strategy/TRACKING.md) · [제품 기획](docs/phase1/seo-content-strategy/PRODUCT.md) · [개발 설계](docs/phase1/seo-content-strategy/DESIGN.md)

## 최신 운영 요약 (2026-12-10)

- Story/Films의 서버 렌더링 목록·페이지 이동·시리즈 모아보기·관련 콘텐츠·본문 링크 정책을 반영했습니다.
- 사이트맵은 요청 시 생성하고 공개 데이터의 5분 캐시를 유지합니다. 확인 당시 25 URL, 기존 KYU 로고의 favicon.ico는 HTTP 200입니다.
- Google·Bing 사이트맵 성공, Naver 기존 등록 유지와 25 URL 수집 요청을 확인했습니다. 제출 접수는 전체 색인 완료를 뜻하지 않습니다.
- 배포 후 자동 진단은 25 URL 검사·29 보고서 수신을 확인했습니다. [PR #98 최종 결과](https://github.com/diverkyu/personal-branding/pull/98).
- 개인정보 처리방침은 게시돼 있습니다. 법무 검토·동의 문구 버전·공용 크론·Resend·요금제 등은 [확인된 결과와 남은 항목](docs/operations/README.md)을 구분합니다.

아래 날짜별 설명은 구현 과정의 기준선입니다. 새 작업은 최신 운영 현황과 현재 명세에서 시작합니다.

**KYU — Dive deeper. Create beyond.**

프리다이빙 강사이자 AI 크리에이터 **이동규 · KYU**의 개인 브랜딩 사이트(diverkyu.com)와, 규강이 코드 없이 글과 신청을 관리하는 **CMS 어드민**을 만드는 저장소입니다.

- **GitHub:** [diverkyu/personal-branding](https://github.com/diverkyu/personal-branding)
- **현재 단계:** **[www.diverkyu.com](https://www.diverkyu.com)** 운영 중입니다. 12/10 기준 콘텐츠 연결 개편, SEO 진단 자동화, 사이트맵·favicon 보완과 검색엔진 제출을 반영했습니다. 실제 색인·유입과 운영 미확인 항목은 [운영 후속 현황](docs/operations/README.md), 변경 내역은 [CHANGELOG](docs/phase1/CHANGELOG.md)를 따릅니다.
- **도메인:** `diverkyu.com`(가비아 등록, 규강 소유). 사이트 주소는 `SITE_URL` 설정 하나로 정하므로 바뀌어도 코드 수정이 필요 없습니다. 상태와 남은 일은 [INFRASTRUCTURE §11](docs/phase1/INFRASTRUCTURE.md).

## SEO 어드민 통합 (2026-11-29)

[SEO Intelligence 1-1 운영 반영](docs/operations/2026-11-28-seo-admin-production.md): PR #78의 운영 배포와 운영 DB 0009 적용을 확인했으며, 6개 SEO 화면이 정상적으로 열립니다. [dev 일지·로그인 검증](docs/operations/2026-11-28-seo-admin-integration.md)과 운영 읽기 검증을 구분합니다. 당시 Google/Bing 성과 API는 미연동이었으며, [11/30 실제 운영 수집·저장 검증](docs/operations/2026-11-30-search-api-production.md)을 완료했습니다. 진단 보고서 → 저장 → 일지 연결 → 정기 자동화까지 구현·운영 반영됐으며 [후속 확장](docs/phase1/SEO-INTELLIGENCE.md)은 키워드 기회·장기 이력 등을 구분합니다.

[1-2 검사 계약 통합](docs/operations/2026-11-29-seo-diagnostic-contract.md): 서버 HTML·렌더링 DOM·Lighthouse의 공통 JSON 출력과 출처/범위 검증을 구현했습니다. [1-3 진단 가져오기·저장/조회](docs/operations/2026-11-29-seo-diagnostic-storage.md)는 dev 검증 후 PR #81로 병합됐습니다. [운영 반영 기록](docs/operations/2026-11-29-seo-diagnostic-production.md): 운영 배포 Ready, DB 0010 적용 및 개발·운영 이력 11/11, 공개 URL 14개 정상 응답을 확인했습니다. 운영 로그인 상태의 가져오기·조회 화면 조작은 미검증입니다. 후속 1-4·1-5 구현 상태는 아래 기록을 따릅니다.

## SEO Page Analysis와 정기 검사 (2026-11-30, 운영 반영)

PR #84를 운영에 반영했습니다. 항목별 분석·네이버 수동 기록을 운영 화면에서 확인했고, GitHub에서 공개 16페이지와 Lighthouse 3페이지를 검사해 새 보고서 20개를 자동 저장했습니다. Lucia의 네이버 소유확인도 사용자 확인으로 완료 기록했습니다. PR #86 이후 실제 **운영 배포 이벤트→검사→20개 추가 저장**과 어드민 총 60개 조회까지 확인했습니다. [운영 검증·일정](docs/operations/2026-11-30-seo-analysis-production.md)과 [후속 확인·AI 병합 위임](docs/operations/2026-11-30-pr-merge-delegation.md)을 참고하세요. 주간·월간 예약은 활성화했으며 미래 예약 실행은 별도 관찰합니다. 기존 Google/Bing 일간 성과 크론은 당시 미활성이었으며 현재 실제 실행 여부는 별도 확인 대상입니다.

## 전체 페이지 SEO 보완 (2026-11-28)

[18개 URL의 제목·설명과 항목별 처리 결과](docs/operations/2026-11-28-seo-content-review.md)를 정리했습니다. 기존 영문 메뉴를 유지하면서 목적별 검색 문구, 공유 이미지, 작성자·확인된 자격, 빈 목록 검색 정책을 보완했습니다. 이 보완과 후속 콘텐츠 연결 개편은 운영 반영됐습니다. 최신 결과는 [운영 현황](docs/operations/README.md)을 따릅니다.

## 전체 홈페이지 새 시안 검토 (2026-11-28)

**현재 작업 기준(2026-12-10): [디자인 개편 작업 계획·진행 체크리스트](docs/phase1/EDITORIAL-REDESIGN-PLAN.md).** 운영 대비 점검 → 시안·파비콘 보완 → 최종 컴펌 → 재료 명세 → 구현·검증 순서로 진행합니다. 작업을 시작할 때마다 계획의 현재 단계와 다음 행동을 확인합니다. [운영·시안 비교 기준선](docs/operations/2026-12-10-editorial-redesign-baseline.md)에서 실제 점검 범위와 미확인 항목을 구분합니다. 현 시안은 Sites v6로 동결했습니다. 구현 시 [디자인 재료](docs/phase1/DESIGN-SYSTEM.md)와 [화면 동작·CMS 기준](docs/phase1/SCREEN-SPEC.md)의 첫 리뉴얼 절을 확인합니다. 파비콘과 홈 화면 아이콘은 승인한 A안을 사용합니다. 포스터 배치 재검토는 보류합니다.

홈·Story에서 시작해 Freediving·Tours·Films·About·Contact로 확장한 **18개 화면의 독립 시안**을 [시안 폴더](docs/phase1/mockup/editorial-2026-11-28/README.md)에 보관했습니다. 이미지와 글꼴을 포함하므로 공동개발자가 내려받아 볼 수 있습니다. [완료한 내용·남은 작업·검증 기록](docs/operations/2026-11-28-editorial-redesign-handoff.md)을 함께 확인해 주세요. 운영 앱에 적용하기 전의 검토안입니다.

Travel 목록·상세가 운영 중이며 규강이 첫 글 발리카삭을 발행했습니다. PC·모바일 공개 화면과 사이트맵을 확인했습니다. [발리카삭 글](https://www.diverkyu.com/freediving/travel/bohol-balicasag-freediving) · [첫 글 검수 기록과 다음 순서](docs/operations/2026-12-13-travel-first-draft.md#공개-확인--2026-12-15)

## 지금 있는 것

### 공개 사이트

| 화면 | 상태 |
| --- | --- |
| Home · About · Contact · 개인정보 처리방침 | 구현됨. 연락처·문구·동의 문구는 어드민 설정에서 바꿉니다 |
| **Story** (목록·상세·태그) | **어드민에서 발행한 글이 그대로 나옵니다** (DB 연결, 예약 발행 포함) |
| **투어** (목록·상세·모집 상태) | **어드민에서 만든 투어가 그대로 나옵니다** (일정·장소·모집 상태·갤러리·스케치 영상, 마감하면 바로 반영) |
| **장비** (목록·상세·구매 링크) | **어드민에서 만든 장비가 그대로 나옵니다** (카테고리·이미지·가격대·구매 링크·제휴 표시·노출 순서) |
| **수강 후기** (후기 전체·홈·허브·투어 상세) | **어드민에서 등록한 후기가 나옵니다.** 공개 동의를 확인해야 공개할 수 있고, 철회하면 즉시 내려가며, 원문은 고치지 않고 그대로 보여 줍니다 |
| Freediving 허브 | 투어·장비·후기·여행 추천 모두 어드민 콘텐츠로 나옵니다 (여행 추천은 글을 공개한 뒤부터) |
| 투어 예약 문의 · 소식 받기 | 구현됨. 접수된 신청은 DB에 저장되고 어드민에서 처리합니다 |
| **Films** (AI 영상 목록·작품 상세) | **어드민에서 올린 영상이 나옵니다.** 제작 노트·AI 제작 표기를 함께 보여 주고, 첫 작품을 공개하면 메뉴·홈 구역도 나타납니다 |
| **여행 추천** (목록·상세) | **어드민에서 올린 글이 나옵니다** (지역·난이도 필터, 정보 확인일이 오래되면 표시). 첫 글을 공개하면 Freediving 하위 메뉴·허브 구역이 나타납니다 |
| 휴대폰 홈 화면 추가 | 스토어 없이 앱처럼 설치합니다. 안드로이드 크롬은 "앱 설치", iPhone은 사파리 공유 → "홈 화면에 추가". 설치하면 주소창 없이 열립니다(오프라인 보기는 없음) |

### 어드민 (`/admin`)

| 기능 | 내용 |
| --- | --- |
| 로그인 | 이메일·비밀번호 + **TOTP 2차 인증 필수**, 가입 화면 없음(계정은 운영자가 스크립트로 생성) |
| 대시보드 | 새 신청·알림 메일 실패 집계, **공개 전 점검 카드**(연락 이메일·처리방침·동의 문구·알림 메일·이미지 저장소·예약 발행·사이트 주소·검색 노출이 끝났는지) |
| 신청·문의 | 목록·상세·상태 처리·CSV 내보내기·개인정보 파기. 미확정 문의·소식 받기의 365일 경과 정리 코드가 있습니다. 확정 문의는 자동 파기에서 제외하고 게시된 별도 보관·수동 파기 기준을 따릅니다. 실제 크론 실행은 미확인 |
| 활동 기록 | 누가 무엇을 했는지 남기는 기록(개인정보는 담지 않음) |
| 사이트 설정 · 동의·방침 | 공개 메뉴 순서의 탭(Home/About/Story/Freediving/Films/Contact/푸터/검색·공유), Story 소개 비우면 숨김, 연락처·SNS(Instagram 최대 3개 +/−·계정명 표시, Facebook·LinkedIn·YouTube 선택 입력)·문구·검색 기본 제목/설명, 동의 문구·처리방침 버전 게시 |
| 미디어 | 이미지 업로드(WebP 변환, 위치정보 제거), 대체 텍스트, 사용 중 삭제 방지 |
| 영상 · 여행 추천 | 어드민에서 만들고 발행 절차(임시저장·예약·발행·휴지통)를 쓸 수 있습니다. 영상에는 포스터·표시 문구·대표 작품·제작 노트(3칸) 입력이 있습니다. 영상은 발행하면 **Films 화면(`/films`)**에 나타나고, 첫 작품을 공개하면 메뉴·홈 구역·Contact 특강 링크도 함께 나타납니다. 소개 문구와 AI 제작 표기는 사이트 설정 > Films에서 고칩니다. 여행 추천은 발행하면 **여행 추천 화면(`/freediving/travel`)**에 나타나고, 첫 글을 공개하면 Freediving 하위 메뉴·허브 구역도 함께 나타납니다. 제목·부제는 사이트 설정 > Freediving > 여행 추천에서 고칩니다 |
| About | 헤드라인·본문·서명·프로필 사진 편집. 저장해도 공개되지 않고 **“공개 반영”을 눌러야** 공개됩니다 |
| 태그·카테고리 | 스토리 태그와 장비 카테고리를 한곳에서 **미리 등록**하고 **이름 바꾸기·합치기** (태그는 지우기도). 글 편집에서 칩으로 골라 넣기 |
| 홈 히어로 이미지 | 후보 최대 5장 추가/제거·순서·대표 선택, 설명 검색·12장씩 페이지 탐색, 선택적 6초 전환. **저장 → 미리보기 → 공개 반영**, 기본 일러스트로 복귀. 후보 제거는 원본 파일을 지우지 않음 |
| 휴지통 | 삭제한 콘텐츠·후기·이미지 **복원(비공개로 돌아옴)**, **영구 삭제**, 30일 지나면 자동 삭제 |
| 수강 후기 | 후기 등록(원문·표기·출처·연결 투어·대표 후기), **공개 동의 확인**, 공개·철회(즉시 비공개), **수정 이력** |
| 콘텐츠 | **스토리·투어·장비 작성(리치 텍스트 편집기, 이미지·영상 삽입, 스토리 대표 이미지, 투어 갤러리, 장비 이미지·구매 링크)**, 미리보기, 임시저장·검토·발행·보관, **예약 발행**, 발행된 글 수정 시 별도 초안, 투어 모집 상태 바로 바꾸기 |

접수 알림 메일은 만들어져 있으며, 메일 서비스(Resend) 연결과 수신 주소 입력이 끝나야 실제로 보내집니다. 아직 없는 것: 자동 입력(설계만 있음). 순서와 범위는 [ADMIN-DESIGN §11](docs/phase1/ADMIN-DESIGN.md)에 있습니다.

## 기술 스택

| 영역 | 선택 |
| --- | --- |
| 프레임워크 | Next.js 16 (App Router) · React 19 · TypeScript strict |
| 스타일 | CSS 변수 + CSS Modules (스타일 라이브러리 없음) |
| 데이터베이스 | Neon Postgres + Drizzle ORM |
| 인증 | Better Auth (이메일·비밀번호 + TOTP) |
| 편집기 | Tiptap |
| 이미지 저장소 | Vercel Blob |
| 호스팅 | Vercel (운영 전 요금제 조건은 [INFRASTRUCTURE §2](docs/phase1/INFRASTRUCTURE.md)) |
| 시험 | Vitest(단위·통합, PGlite) · Playwright(E2E, 실제 Chrome) |

모든 의존성은 상업적 사용이 가능한 라이선스만 씁니다. 목록과 고지는 [app/THIRD-PARTY-NOTICES.md](app/THIRD-PARTY-NOTICES.md)에 있습니다.

## 저장소 구조

```text
app/                  # 새 사이트와 어드민 (Next.js). 모든 새 코드는 여기에
  src/app/            #   라우트 — 공개 화면, /admin, /api
  src/data/           #   화면이 데이터를 읽는 유일한 입구 (DB 직접 접근 금지)
  src/content/        #   콘텐츠 유형·본문 검사기·렌더러·발행 규칙
  src/editor/         #   Tiptap 편집기
  drizzle/            #   DB 마이그레이션 SQL
  tests/e2e/          #   Playwright E2E
docs/phase1/          # 기획·설계 문서 세트 (PRD, 화면 설계, 보안, 어드민 설계 등)
docs/operations/      # 운영·인수인계 기록 (날짜별)
docs/legal/           # 개인정보 처리방침·동의 문구·법무 검토 의뢰서 초안 (전문가 확인 전, 먼저 PRIVACY-OVERVIEW.md)
docs/content/         # 어드민에 붙여넣어 발행할 콘텐츠 원고 (AI 영상 제작 가이드 등)
docs/*.md             # 초기 시안의 디자인·카피 문서 (수정하지 않음)
dist/ scripts/        # 초기 정적 시안 (보존용, 수정하지 않음)
AGENTS.md             # 이 저장소에서 작업하는 사람·AI의 작업 규약
```

## 개발 환경 시작하기

Node.js 24 이상이 필요합니다.

```sh
git clone https://github.com/diverkyu/personal-branding.git
cd personal-branding/app
npm install
cp .env.example .env.local   # 값을 채웁니다 (커밋 금지)
npm run dev                  # http://localhost:3000
```

- **DB 없이도 실행됩니다.** `DATABASE_URL`이 없으면 공개 화면은 예시 데이터로 열리고, 어드민은 "설정되지 않음"으로 닫혀 있습니다. 실제 사이트(Vercel)에서는 예시 글이 나오지 않습니다.
- 어드민과 글 발행을 시험하려면 Neon **`dev` 브랜치**의 연결 문자열을 `.env.local`에 넣고 `npm run db:migrate`를 실행합니다. 로컬과 프리뷰에서 **운영(production) 브랜치를 쓰지 않습니다.**
- 환경변수는 이름과 용도만 [app/.env.example](app/.env.example)에 있습니다. 값(비밀번호·키·토큰)은 어디에도 커밋하지 않습니다.
- 전체 명령(검사·시험·마이그레이션)은 [app/README.md](app/README.md)에 있습니다. 변경 전에 `npm run check`(타입·린트·시험·빌드)를 통과시킵니다.

어드민 계정은 가입 화면이 없으므로 운영자가 터미널에서 만듭니다. 비밀번호는 화면에 보이지 않게 직접 입력하며 인자나 환경변수로 받지 않습니다.

```sh
npm run admin:create           # 새 관리자
npm run admin:reset-password   # 비밀번호 재설정
npm run admin:reset-2fa        # 2차 인증 초기화
```

## 배포와 운영

- **Vercel**에 배포하며 데이터베이스는 Neon, 이미지는 Vercel Blob입니다. 결정과 조건은 [INFRASTRUCTURE.md](docs/phase1/INFRASTRUCTURE.md)에 있습니다.
- **마이그레이션은 배포와 별개입니다.** 새 마이그레이션이 들어간 변경을 운영에 올리기 전에 운영 DB와 Preview가 쓰는 `dev` DB 모두에 먼저 적용해야 하며, 빠지면 어드민이 오류를 냅니다. `npm run db:status`(읽기 전용)로 빠진 마이그레이션을 확인합니다.
- Vercel 코드 일정은 성과 수집 `/api/cron/seo` 13:00, 예약 발행 `/api/cron/publish` 09:00, 휴지통·보유기간 정리 `/api/cron/cleanup` 03:30 KST입니다. 세 작업이 CRON_SECRET을 공유하며 실제 실행 성공은 미확인입니다. 확정 예약 문의는 365일 정리에서 제외합니다. GitHub 기술 진단은 별도 토큰·일정이며 [운영 현황](docs/operations/README.md)을 따릅니다.
- 시크릿은 Vercel 환경변수에만 두고, 환경(로컬·프리뷰·운영)마다 다른 값을 씁니다.

## 최근 운영 작업

- 2026-11-24 도메인 `diverkyu.com` 구매·연결 — [INFRASTRUCTURE §11](docs/phase1/INFRASTRUCTURE.md)에 기록.
- [2026-11-20 Story 썸네일 연결](docs/operations/2026-11-20-story-thumbnail.md) — 기능 변경 및 배포 후 이미지 지정 절차.
- [2026-11-17 이미지 저장소·Story/Films 발행·문의 이메일 인수인계](docs/operations/2026-11-17-content-publishing-handoff.md) — 완료 항목, 확인 범위, 남은 작업.
- [2026-11-14 관리자 설정·운영/개발 환경 인수인계](docs/operations/2026-11-14-admin-setup-handoff.md) — 운영·개발 DB 분리, 관리자 2차 인증.

## 문서

작업 전에 [AGENTS.md](AGENTS.md)를 먼저 읽고, 아래 순서로 봅니다.

1. [PRD](docs/phase1/PRD.md) — 무엇을 만드는가
2. [개발 설계 지침](docs/phase1/DEVELOPMENT.md) — 어떻게 만드는가
3. [보안 설계 지침](docs/phase1/SECURITY.md) — 인증·입력·업로드·개인정보
4. [화면 설계서](docs/phase1/SCREEN-SPEC.md) · [디자인 시스템](docs/phase1/DESIGN-SYSTEM.md) · [컨셉·카피](docs/phase1/CONCEPT.md)
5. [어드민 설계](docs/phase1/ADMIN-DESIGN.md) — 어드민 구조와 단계별 구현 기록
6. [인프라 결정](docs/phase1/INFRASTRUCTURE.md)(호스팅·DB·도메인) · [사용자 테스트](docs/phase1/USER-TEST.md) · [상표 확인](docs/phase1/TRADEMARK-CHECK.md) · [검색 노출 계획](docs/phase1/SEO-GEO.md) · [SEO·GEO 작업 가이드](docs/phase1/SEO-GEO-WORKGUIDE.md)
7. [개인정보 게시 현황·법무 초안](docs/legal/README.md) — 현행 게시본과 검토 후보·전문가 검토 여부 구분 (먼저 [PRIVACY-OVERVIEW](docs/legal/PRIVACY-OVERVIEW.md))
8. [운영 기록](docs/operations/README.md) · [콘텐츠 원고](docs/content/ai-video-guide/README.md)

PRD·CONCEPT만 하나의 세트 버전을 공유합니다. 다른 명세는 실제 변경 시 버전·수정일을 갱신하며 날짜별 운영 기록과 초안의 원래 버전은 보존합니다. 코드가 명세를 바꾸면 같은 PR에서 문서와 [변경 이력](docs/phase1/CHANGELOG.md)을 함께 고칩니다.

## 작업 방식

- `main`에 직접 푸시하지 않습니다. 기능 브랜치에서 작업하고, 단계마다 PR 하나를 열어 검증·검토 후 병합합니다. 맡긴 작업의 커밋·푸시·PR 병합·기존 자동 배포 확인은 AI에 지속 위임돼 있으며 [AGENTS §7](AGENTS.md#7-git과-pr)을 따릅니다.
- 커밋 하나에는 논리적 변경 하나를 담고 `feat` `fix` `docs` `chore` `refactor` `test` 접두어를 씁니다.
- 로그·시험 데이터·캡처에 개인정보를 넣지 않습니다. 가상 데이터만 씁니다.

## 초기 시안 (v0.1.0, 보존)

`dist/`의 HTML·CSS·JavaScript는 2026-10-31에 사용자가 선택한 **초기 정적 시안**이며, 새 사이트의 디자인 기준점으로 보존합니다. 새 사이트(`app/`)와 서로 영향을 주지 않으므로 수정하지 않습니다. `v0.1.0` 태그로 언제든 되돌아가 볼 수 있습니다.

```sh
npm run dev        # 저장소 루트에서 시안 실행 (http://127.0.0.1:5173)
```

시안의 디자인·카피·스타일 기록은 [DESIGN](docs/DESIGN.md) · [COPY](docs/COPY.md) · [STYLE-INVENTORY](docs/STYLE-INVENTORY.md) · [BASELINE](docs/BASELINE.md)에 있고, 시안의 변경 이력은 루트 [CHANGELOG.md](CHANGELOG.md)에 있습니다. 시안의 포트폴리오 카드 세 개는 실제 실적이 아닌 **디자인용 콘셉트 미리보기**입니다. `.openai/hosting.json`은 기존 Sites 프로젝트를 가리키는 식별자이며 비밀값은 없습니다.

## 연락처

- 이름 / 활동명: 이동규 / KYU
- 이메일: [energizer629@gmail.com](mailto:energizer629@gmail.com)
- Instagram: [@hiitskyu](https://www.instagram.com/hiitskyu/), [@kyureative](https://www.instagram.com/kyureative/)

## 이용 및 권리

별도의 오픈소스 라이선스는 지정하지 않았습니다. 브랜드·콘텐츠의 재사용 조건은 소유자가 정합니다. 화면의 `KYU®`는 초기 시안에 포함된 표기를 그대로 보존한 것으로, 상표 등록 여부를 검증한 표시는 아닙니다. 공개 배포 전에 [상표 확인](docs/phase1/TRADEMARK-CHECK.md)에서 적절성을 검토합니다.

## SEO 통합 관리자 (운영 반영)

6개 관리 메뉴, 점검 일지, Google/Bing 성과 수집 코드와 네이버 수동 기록을 추가했습니다. 운영 배포·DB 적용은 완료했고, Google/Bing API의 실제 운영 수집·저장도 [11/30 검증](docs/operations/2026-11-30-search-api-production.md)을 완료했습니다. [설계 및 검증 기준](docs/phase1/SEO-ADMIN.md) · [운영 검증 기록](docs/operations/2026-11-28-seo-admin-production.md).
