# AGENTS.md — diverkyu.com 작업 규약

이 저장소에서 작업하는 **모든 AI 세션과 사람**이 가장 먼저 읽는 규약이다. 코드를 고치기 전에 여기서 말하는 것부터 따른다. 사용자의 최신 지시와 이미 승인된 범위를 우선한다. 작업 권한·PR 병합은 이 문서 §7·§8, 제품 요구사항은 아래 해당 명세, 현재 운영 확인 결과는 [운영 후속 현황](docs/operations/README.md)을 기준으로 삼는다. 날짜가 있는 과거 기록을 현재 지침으로 적용하지 않는다. 문서 간 충돌은 근거를 확인해 함께 바로잡으며, 문서 수정만으로 승인 범위를 넓히지 않는다.

## 1. 읽는 순서

**SEO 콘텐츠 전략(SEO 2차)** 작업은 [프로젝트 문서](docs/phase1/seo-content-strategy/README.md)와 [진행표](docs/phase1/seo-content-strategy/TRACKING.md)에서 다음 작업·승인 범위·근거를 확인한다. 같은 PR에서 결정 변경과 후속 작업을 기록한다. 기획안과 구현 승인을 구분한다.

**진행 중인 디자인 개편:** 공개 화면·리뉴얼 시안·파비콘 작업을 시작하거나 재개할 때 [EDITORIAL-REDESIGN-PLAN.md](docs/phase1/EDITORIAL-REDESIGN-PLAN.md)의 현재 단계·승인 기록·다음 행동을 먼저 확인한다. 최신 main·다른 PR과 대조하고, 종료 전 실제 완료 근거와 다음 행동을 갱신한다. **최종 시안 컴펌 전에는 새 디자인·새 파비콘을 운영 앱에 적용하지 않는다.** 계획 승인과 최종 디자인 승인을 구분한다(2026-12-10 규강 요청).

1. [docs/phase1/PRD.md](docs/phase1/PRD.md) — 무엇을 만드는가 (요구사항 ID)
2. [docs/phase1/DEVELOPMENT.md](docs/phase1/DEVELOPMENT.md) — 어떻게 만드는가 (변경 루프, 로그, 검증)
3. [docs/phase1/SECURITY.md](docs/phase1/SECURITY.md) — 인증·입력·업로드·개인정보 통제
4. [docs/phase1/SCREEN-SPEC.md](docs/phase1/SCREEN-SPEC.md) — 화면 요소(ID), 인터랙션, 어드민 필드
5. [docs/phase1/DESIGN-SYSTEM.md](docs/phase1/DESIGN-SYSTEM.md) — 토큰과 컴포넌트 (화면 작업 전 필독)
6. [docs/phase1/CONCEPT.md](docs/phase1/CONCEPT.md) — 톤·카피 (§7). 확정 카피는 [docs/COPY.md](docs/COPY.md)
7. 검색 노출 작업 전: [docs/phase1/SEO-GEO.md](docs/phase1/SEO-GEO.md)(정규 주소 규칙 `pageMeta`, 단계별 계획), [SEO-GEO-WORKGUIDE.md](docs/phase1/SEO-GEO-WORKGUIDE.md)(작업 방법·현재 상태·다음 순서)
8. 어드민·운영 작업 전: [docs/phase1/ADMIN-DESIGN.md](docs/phase1/ADMIN-DESIGN.md)(구조와 단계별 구현 기록), [docs/phase1/INFRASTRUCTURE.md](docs/phase1/INFRASTRUCTURE.md)(호스팅·DB·저장소 결정)

`docs/*.md`(DESIGN, COPY, BASELINE, PRODUCT-CONCEPT 등)는 규강의 기존 시안 문서이며 **수정하지 않는다.**

## 2. 저장소 구조와 경계

| 경로 | 내용 | 규칙 |
| --- | --- | --- |
| `app/` | 새 사이트(Next.js)와 어드민 코드 | 모든 새 코드는 여기에. 자체 `package.json`, 사용법은 [app/README.md](app/README.md) |
| `docs/phase1/` | 기획·설계 문서 (버전 관리: [CHANGELOG.md](docs/phase1/CHANGELOG.md)) | 코드가 명세를 바꾸면 같은 PR에서 문서와 버전 표를 고친다 |
| `docs/operations/` | 운영·인수인계 기록 (날짜별) | 사실만 적는다. 비밀번호·연결 주소·키는 쓰지 않는다 |
| `docs/legal/` | 개인정보 게시 현황·법무 검토 초안 | README에서 게시본·초안·전문가 검토를 구분. 초안을 현행 게시본으로 간주하지 않음. 새 게시 전 전문가 확인 |
| `docs/content/` | 어드민에 붙여넣어 발행할 **콘텐츠 원고**(예: AI 영상 제작 가이드) | 사실·문장은 규강의 것을 따른다. 사이트 한도에 맞는지 시험이 확인한다 |
| `dist/`, `scripts/`, 루트 `package.json`·`CHANGELOG.md`, `.openai/` | 규강의 기존 정적 시안 | **건드리지 않는다.** 충돌의 원인이다 |
| 루트 `README.md` | 저장소 소개 | 현재 상태가 바뀌면 같은 PR에서 고친다 (2026-11-09 개정, 규강과 협의함) |

## 3. 스택

Next.js 16.4(App Router) + React 19 + TypeScript strict + CSS 변수·CSS Modules(스타일 라이브러리 없음) + Vitest + Playwright. 아이콘 Lucide(ISC), 글꼴 DM Sans·Noto Sans KR·Lora(OFL, 빌드 시 자체 호스팅).

**서비스 결정** (자세한 조건은 [INFRASTRUCTURE](docs/phase1/INFRASTRUCTURE.md)):

| 영역 | 선택 | 비고 |
| --- | --- | --- |
| 호스팅 | Vercel | 개인 비상업 운영 중 Hobby 유지. 상업화 전 약관과 Pro 전환 재검토 (#139) |
| 데이터베이스 | Neon Postgres + Drizzle | 로컬·프리뷰는 `dev` 브랜치, 운영만 `production` 브랜치 |
| 어드민 인증 | Better Auth + TOTP 2차 인증 | 가입 화면 없음, 계정은 스크립트로 생성 |
| 편집기 | Tiptap | 허용 목록 밖의 서식은 서버가 거른다 |
| 이미지 | Vercel Blob | 업로드는 서버가 WebP로 다시 만들며 메타데이터를 버린다 |
| 접수 알림 메일 | Resend | 구현됨(0.39.0). 실제 발송은 키·발신 도메인 연결 후(규강) |
| 도메인 | `diverkyu.com` (가비아, 규강 소유) | 2026-11-24 연결, 대표 주소 `https://www.diverkyu.com`. 코드에는 쓰지 않고 `SITE_URL` 만 따른다 |

호스팅 전용 기능에 직접 기대는 코드를 넣지 않는다 — 데이터 접근은 `data/` 어댑터 뒤에 둔다. 의존성은 **상업적 사용이 명확한 라이선스만** 추가하고 [THIRD-PARTY-NOTICES](app/THIRD-PARTY-NOTICES.md)에 적는다. 버전을 올릴 때는 [DEVELOPMENT §10](docs/phase1/DEVELOPMENT.md) 규칙(안정판, 한 번에 하나, `chore:` 커밋)을 따른다.

## 4. 명령 (`app/` 안에서)

```bash
npm run dev          # 개발 서버
npm run typecheck && npm run lint && npm run test && npm run build   # 공통 게이트 (= npm run check)
npm run test:e2e     # 실제 Chrome, 화면 폭 390/768/1440, 운영 빌드를 별도 포트(3100)로 실행
npm run db:generate  # 스키마 변경으로 마이그레이션 SQL 생성 (DB 접속 불필요)
npm run db:migrate   # DATABASE_URL 의 DB 에 마이그레이션 적용 — 대상 DB 를 먼저 확인한다 (§8)
npm run db:status    # 코드와 DB 의 마이그레이션 차이를 읽기만 해서 보여 줌 — 배포 전 dev·운영 모두 OK 인지 본다 (§8)
npm run dev:seed       # 개발 DB 전용: 모든 영역의 가상 시험 데이터 넣기 (dev:seed-clean 으로 지움)
npm run admin:create # 어드민 계정 생성·재설정 (admin:reset-password, admin:reset-2fa). 비밀번호는 사람이 터미널에서 입력
```

E2E 캡처는 `app/artifacts/`에 저장된다 (git 무시). 캡처는 **파일을 열어서 읽는다.**
컴포넌트 모양은 개발 서버의 `/dev/components`(쇼케이스)에서 확인한다. 운영에서는 기본 404다.

## 5. 변경 루프 ([DEVELOPMENT §2](docs/phase1/DEVELOPMENT.md))

1. 근거 명세(PRD ID, 화면 설계서 요소 ID), 바꾸지 않을 조건, 영향 파일을 적는다.
2. **고치기 전에 재현한다.** 화면은 실제 캡처, 서버·데이터는 구조화 로그로 증거를 모은다. 관측과 가설을 분리한다.
3. 원인 경계를 특정하고 작게 고친다. 통신 실패를 CSS로 가리지 않는다.
4. 회귀 테스트와 공통 게이트를 실행한다. 화면은 수정 전후를 같은 조건으로 캡처한다.
5. 통과 / 실패 / 미검증 / 대기를 구분해 보고한다. 실행하지 않은 검증을 통과라고 쓰지 않는다.

## 6. 금지

- 빈 `catch`, 흩어진 `console.log` — 로거(`app/src/lib/logger.ts`)를 쓴다.
- 코드에 시크릿·매직 넘버·색상·사이트 주소 — `.env`, `src/config/`, 디자인 토큰, `SITE_URL`.
- 로그·캡처·테스트 데이터에 개인정보 — 가상 데이터만 쓴다.
- 화면에서 DB·스토리지 직접 접근 — `data/` 계층을 거친다.
- 명세와 어긋난 침묵의 구현 — 코드를 고치거나 문서를 개정한다.
- 요청 범위 밖의 "겸사겸사" 변경 — 기록해 두고 별도 요청으로 처리한다.
- 학습용 키트·타인 코드 복사, 상업 이용이 불명확한 리소스(폰트·아이콘·이미지) 추가.
- 비밀번호·연결 문자열·토큰·인증 키 같은 **시크릿을 코드·로그·PR·대화에 쓰는 것** — 이름만 적고 값은 쓰지 않는다. 화면에서 값을 확인해야 하면 사람이 직접 한다.
- AI 가 비밀번호·2차 인증 코드를 입력하거나 계정을 만드는 것 (사람이 터미널에서 입력한다. 자신이 만드는 앱의 로컬 시험용 계정은 예외이며 끝나면 지운다).

## 7. git과 PR

- `main`에 직접 푸시하지 않는다. 기능 브랜치 → PR → 검증·검토 → 병합. 단계마다 PR 하나.
- 커밋 하나 = 논리적 변경 하나. 접두어 `feat` `fix` `docs` `chore` `refactor` `test`.
- 사용자의 결정이 필요한 것(범위, 선택지, 비가역 작업)은 선택지를 제시해 묻고 답을 받은 뒤 진행한다.
- **AI의 PR 병합을 사전 승인한다 (2026-11-30 규강 요청).** 이 저장소에서 사용자가 맡긴 작업 범위의 PR은 AI가 커밋·푸시·검증·검토 후 직접 병합한다. 매번 병합 허락을 다시 묻지 않는다. 해당 병합에 연결된 기존 Vercel 자동 배포와 결과 확인도 포함한다. 사용자가 검토만 요청했거나 병합을 보류한 PR은 그 지시를 따른다.
- 병합 직전에 최신 main과 최종 PR head를 확인한다. 충돌은 양쪽 변경을 보존해 해결하고 영향받는 검사를 다시 수행한다. 변경에 필요한 로컬 검사·보안 검토·필수 CI·관련 Preview 검증이 통과하고, 해결되지 않은 변경 요청이 없어야 한다. 문서만 변경한 PR은 내용·링크·규약 정합성과 해당 원격 검사를 확인한다. 실행하지 않은 검사와 의도된 skip은 통과와 구분한다.
- 검증한 head SHA를 지정해 GitHub PR 병합 기능을 사용한다. head가 바뀌면 새 변경을 검토하고 필요한 검증을 갱신한다. 브랜치 보호·필수 리뷰/검사를 우회하거나 실패한 검사를 끄지 않는다. 해결할 수 있는 실패는 직접 수정하고, 사용자 판단·외부 인증이 필요한 경우에만 구체적인 이유와 함께 질문한다.
- PR 본문·댓글에 통과 / 실패 / 미검증 / 대기와 보안 검토를 남긴다. 병합 뒤 main 커밋·운영 배포·변경의 핵심 동작을 확인하고 결과를 보고한다. 이 위임은 별도 서버에서 모든 PR을 상시 병합하는 봇 설치를 의미하지 않으며, 작업을 수행하는 AI가 적용하는 지속적인 승인이다.
- 운영 DB 변경·기존 데이터 삭제·유료 서비스·검색엔진 실제 제출 등 별도 승인이 필요한 작업은 기존 승인 범위를 확인한다. PR 병합 위임만으로 그 범위를 확대하지 않으며, 이미 승인받은 동일 작업은 재승인을 요구하지 않는다.
- 한 단계 위에 다음 단계를 쌓지 않는다. 앞 PR 이 병합되면 최신 `main` 에서 새 브랜치를 판다.

## 8. 운영 데이터와 배포

- **로컬·프리뷰·시험은 Neon `dev` 브랜치만 쓴다.** `production` 브랜치는 사용자가 확인한 작업(마이그레이션, 계정 생성)에만 쓰고, 그때만 쓰는 연결 문자열은 별도 임시 파일에 두었다가 끝나면 **바로 지운다** (`.env.*` 는 Git 이 무시한다).
- **마이그레이션은 배포와 별개다.** 새 마이그레이션이 들어간 코드를 운영에 올리기 전에 운영 DB 에 먼저 적용한다. 빠지면 어드민이 오류를 낸다. **Preview 가 쓰는 dev 브랜치도 똑같이** 적용하고, 두 DB 에서 `npm run db:status` 가 OK 인지 확인한다([INFRASTRUCTURE §10.5](docs/phase1/INFRASTRUCTURE.md)). 적용 전에는 대상이 운영인지 개발인지 연결 주소의 종류로 확인하되, 주소 값을 출력하지 않는다.
- 운영 DB 를 바꾸는 작업은 **무엇이 바뀌는지 설명하고 확인을 받은 뒤** 한다. 기존 데이터를 지우거나 바꾸는 작업은 하지 않는다.
- 시험으로 만든 데이터(계정, 글, 신청)는 시험이 끝나면 지운다. 정리 스크립트는 `dev` 브랜치에서만 돌린다.
- 새 환경변수는 `app/.env.example` 에 이름과 용도만 추가하고, 값은 Vercel 환경변수에 사람이 넣는다.

## 9. 보안 점검 플러그인 (Security Guidance)

이 저장소에서 코드를 쓰는 AI 는 Anthropic 공식 플러그인 **`security-guidance@claude-plugins-official`** 을 켜고 작업한다. 저장소의 [`.claude/settings.json`](.claude/settings.json) 이 이 저장소에서 플러그인을 켠다. 플러그인은 세 겹으로 본다: 편집할 때 위험한 코드 모양 경고(시크릿 하드코딩, `innerHTML` 등), 응답을 마칠 때 바뀐 코드 검토, `git commit`·`git push` 때 관련 파일까지 따라가는 검토(주입·XSS·SSRF·IDOR·인증 우회 등). 기준 문서는 여전히 [SECURITY.md](docs/phase1/SECURITY.md)다.

1. **작업을 시작할 때 켜져 있는지 확인한다.** `claude plugin list` 에서 `security-guidance` 의 상태가 `enabled` 인지 본다. 꺼져 있거나 설치되어 있지 않으면 코드를 고치기 전에 사용자에게 알리고, 켤지 그대로 진행할지 답을 받는다.
2. **경고와 검토 결과를 PR 에 적는다.** PR 본문 "검증"에 `보안 점검(security-guidance)` 줄을 두고, 나온 경고·발견마다 고쳤는지, 왜 문제가 아닌지를 적는다. 아무것도 나오지 않았으면 "발견 없음"이라고 적는다. 검토가 돌지 않았으면(꺼짐·인증 없음) "미검증"으로 적는다.
3. **경고를 끄거나 피해 가지 않는다.** `SECURITY_GUIDANCE_DISABLE`·`ENABLE_*=0` 같은 환경변수, 설정 변경, 경고에 걸리지 않게 코드 모양만 바꾸기를 하지 않는다. 잘못된 경고라고 판단하면 그 근거를 PR 에 적고 사람의 판단을 받는다.
4. **플러그인이 없는 다른 AI 는 같은 관점으로 직접 점검한다.** Codex 등 플러그인을 쓸 수 없는 도구는 커밋 전에 바뀐 코드를 위 항목(시크릿, 주입, XSS, SSRF, 경로 조작, 인증·권한 우회, 안전하지 않은 역직렬화)과 [SECURITY.md](docs/phase1/SECURITY.md) 통제 기준으로 직접 검토하고, 같은 형식으로 PR 에 적는다.

## 10. 디자인 플러그인 (frontend-design)

화면을 새로 만들거나 크게 바꿀 때 AI 는 Anthropic 공식 플러그인 **`frontend-design@claude-plugins-official`** 의 같은 이름 스킬을 쓴다. 저장소의 [`.claude/settings.json`](.claude/settings.json) 이 켠다. 이 스킬은 사이트의 주제에서 디자인을 끌어내고 흔한 "AI 가 만든 티"(필요 없는 번호 표시, 대문자 라벨, 섹션마다 떠오르는 애니메이션 등)를 피하게 돕는다. 반면 기본적으로 새 글꼴·새 색을 과감하게 권하므로, 이 저장소에서는 아래 규칙이 스킬보다 앞선다.

1. **새 화면·큰 개편·디자인 점검에만 쓴다.** 여백·넘침 같은 버그성 화면 수정에는 쓰지 않는다(§5 변경 루프로 작게 고친다). 작업을 시작할 때 `claude plugin list` 에서 켜져 있는지 확인하고, 꺼져 있으면 사용자에게 알린다.
2. **디자인 시스템이 이긴다.** [DESIGN-SYSTEM](docs/phase1/DESIGN-SYSTEM.md)의 토큰·컴포넌트를 먼저 쓴다. 새 색·글꼴·컴포넌트가 필요하면 시안으로 제안하고, 규강의 결정을 받아 DESIGN-SYSTEM 에 넣은 뒤 쓴다. 브랜드(남색·라임, KYU 로고)는 규강의 것이다.
3. **글꼴은 상업 이용이 명확하고 자체 호스팅할 수 있는 것만** 쓴다(OFL 등, §3·§6). 외부 CDN 글꼴을 불러오지 않는다.
4. **수정 전후를 같은 조건으로 캡처해 PR 에 붙인다.** 화면 폭 390/768/1440, 같은 데이터. 스킬의 제안 중 따르지 않은 것은 이유와 함께 PR 에 적는다.

플러그인이 없는 다른 AI 는 위 1~4 와 DESIGN-SYSTEM 만 따른다.
