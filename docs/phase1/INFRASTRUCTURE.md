# diverkyu.com 인프라 결정 (호스팅·저장소·메일·인증)

> **현행 운영 기준 (2026-12-19):** Production DB는 `production`, 로컬·Preview·시험은 `dev`다. 도메인·검색 노출·처리방침 게시와 SEO 진단 수신은 확인됐으나 요금제·서비스 소유 이전·Resend·공용 크론 실행은 별도 미확인이다. [운영 후속 현황](../operations/README.md)을 따른다. 아래 가격·계정 이전 설명은 표기된 조사 당시 기록이며 현재 요금·약관 확인을 대신하지 않는다.

| 문서 버전 | 최종 수정 | 상태 | 작성 |
| --- | --- | --- | --- |
| **0.83.8 · 운영 보충** | 2026-12-19 | 비상업 운영과 빌드 절감 초안 #139 | Codex |
| 0.83.3 | 2026-12-10 | 결정 기록 (일부 조건부·확인 대기) | 규강 공동 작업자 + Claude |

변경 이력: [CHANGELOG.md](CHANGELOG.md) · 짝 문서: [PRD.md §12](PRD.md) · [SECURITY.md §16](SECURITY.md) · [DEVELOPMENT.md](DEVELOPMENT.md)

> 가격·한도는 자주 바뀐다. 아래 숫자 중 **공식 문서로 확인한 것과 제3자 글에서만 본 것을 구분**해 적었고, 결제 전에 각 서비스의 공식 가격·약관 페이지를 다시 확인한다. 법률 자문이 아니다.

## 1. 결정 요약

| 항목 | 결정 | 상태 | 비고 |
| --- | --- | --- | --- |
| 호스팅 | **Vercel** | 확정 (**비상업 개인 운영 중 Hobby 유지, 상업화 전 재검토**) | §2 |
| 데이터베이스 | **Neon Postgres** (무료 플랜으로 시작) | **잠정 — 확인 대기** | §3. 상업 사용 가능 여부를 약관으로 확인해야 함 |
| 접수 알림 메일 | **Resend** | 확정. 코드 구현(0.39.0), **발송은 아직 꺼져 있음** | §4. 도메인이 생겼으므로(2026-11-24) 규강이 Resend 가입·`diverkyu.com` 발신 인증을 하면 켤 수 있다 |
| 어드민 인증 | **Better Auth + TOTP 2차 인증** | 확정 (0.20.0) | §5 |
| 이미지 스토리지 | **Vercel Blob** | 확정 (0.20.0). 코드 구현(0.25.0), **운영·프리뷰 연결 완료(2026-11-16, 공개 스토어 `kyu-media`)** | §6.1, [운영 기록 2026-11-17](../operations/2026-11-17-content-publishing-handoff.md) |
| ORM·마이그레이션 | **Drizzle** (+ drizzle-kit) | 확정 (0.18.0 구현) | §3 아래 "구현 현황" |
| 도메인 | **`diverkyu.com`** (가비아 등록, 규강 소유) | **구매·연결 완료(2026-11-24)**. DNS 는 가비아 네임서버에서 Vercel 로, 대표 주소 `https://www.diverkyu.com`(루트는 www 로 308) | §11. SITE_URL·옛 주소 308은 2026-11-28 확인 완료. 메일 발신 인증·자동 갱신은 미확인 |

## 2. 호스팅: Vercel (Hobby로 시작, 조건부)

**2026-11-08 결정**: "당장은 상업용 용도가 아니니 Vercel Hobby로 시작한다."

**알아야 할 제한 (공식 [fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines)에서 확인)**
- Hobby는 **비상업적 개인 용도 전용**이고, 상업적 사용에는 Pro 또는 Enterprise가 필요하다.
- 커뮤니티 운영자 답변은 "프로젝트에 관여한 누구라도 금전적 이득을 얻을 목적으로 쓰는 배포"를 상업적 사용으로 본다고 인용한다. 이 사이트는 **투어 모집, 장비 구매 링크(제휴 수수료), 향후 상품 판매**가 목적이라 공개 운영 단계에서는 상업적 사용에 해당할 가능성이 높다. 경계가 애매한 경우의 판단은 Vercel만이 할 수 있다.
- Pro의 월 가격은 제3자 글에서 약 $20로만 확인했다 (공식 가격 페이지 재확인 필요).

**이 결정이 유효한 범위 (조건)**
1. 2026-12-19 결정에 따라 개인 비상업 운영을 전제로 Hobby를 유지한다. 실제 계정 플랜과 약관 충족 여부는 소유자가 확인한다. [자원 점검과 확인 순서](../operations/2026-12-19-cicd-resources.md)
2. 공개 여부와 별개로 유료 투어 모집·제휴 수익 등 상업 활동을 시작하기 전에 약관을 재검토하고 필요한 플랜으로 전환한다.
3. 전환 시점의 판단이 애매하면 Vercel에 직접 문의한다.
4. 계정(팀) 소유자는 **규강**(Vercel `diverkyu` 계정, 2026-11-14 운영 기록). 요금제 결제 주체와 Pro 전환 시점은 남은 결정이다.

**호스팅에 묶이지 않기 위한 원칙 유지**: 호스팅 전용 기능에 직접 기대는 코드를 넣지 않는다. 데이터 접근은 `data/` 어댑터 뒤에 둔다 (AGENTS §3, DEVELOPMENT §10 교체 가능한 경계).

## 3. 데이터베이스: Neon Postgres (잠정)

**질문(2026-11-08)**: "Neon Postgres가 유료로 사용하는 거야?" → **무료 플랜이 있고, 한도를 넘기면 사용량 기반 유료 플랜을 쓴다.**

| 플랜 | 내용 (Neon 공식 [plans 문서](https://neon.com/docs/introduction/plans)·[pricing](https://neon.com/pricing) 검색 결과 기준) |
| --- | --- |
| Free | 월 $0, 신용카드 불필요. 프로젝트당 Postgres 저장 1GB(전체 최대 20GB), 프로젝트당 100 CU-시간, 외부 전송 5GB. 호출이 없으면 5분 뒤 자동으로 잠들고 요청 때 몇백 ms 안에 깨어난다 |
| Launch | 최소 요금 없는 사용량 기반. 저장 $0.35/GB-월, 연산 $0.106/CU-시간 |
| Scale | 같은 방식, 연산 $0.222/CU-시간, 프로젝트·브랜치 한도 더 큼 |

- 이 사이트의 데이터(신청·문의, 글, 투어, 장비, 후기)는 작아서 **무료 플랜 한도 안에 들어갈 가능성이 크다**. 이 판단은 구현 후 실제 사용량으로 다시 확인한다.
- **확인 대기**: 무료 플랜을 **상업 서비스에 써도 되는지**는 이번 조사에서 확인하지 못했다. 공개 운영 전에 Neon 약관으로 확인하고, 안 되면 Launch(사용량 기반)로 올린다. 비용은 월 몇 달러 수준에서 시작하지만 실제 청구는 사용량에 따른다.
- 대체안: Supabase(DB·인증·파일을 묶음, 무료 플랜은 1주일 비활동 시 프로젝트 일시정지, 제3자 글 기준), SQLite 계열(Turso 등).
- 환경 분리: **프리뷰·개발 DB는 운영 DB와 분리**한다 (PRD §12.1). Neon의 브랜치 기능을 쓸 수 있다.

**구현 현황 (0.18.0)**
- 구현: `inquiries` 표 스키마·마이그레이션, Postgres 저장 어댑터(`INQUIRY_STORE=postgres` + `DATABASE_URL`), Neon HTTP 드라이버. PGlite(실제 Postgres 엔진)로 마이그레이션·저장·제약을 시험했다.
- **확인함(2026-11-08, 0.18.1): 실제 Neon 서버 연결·마이그레이션·폼 저장·되읽기.** 프로젝트 `diverkyu`(AWS 싱가포르, Postgres만 사용)의 운영 브랜치에서 확인했다. 아래 절차는 새 개발·프리뷰 DB의 설정 절차다. 현재 운영 DB에 시험 신청을 넣는 지침이 아니다.
- 소유자가 할 일(비밀번호·연결 문자열은 코드·대화·저장소에 넣지 않는다):
  1. Neon 계정에서 프로젝트를 만든다. **운영용과 개발·프리뷰용을 따로** 만들거나 브랜치로 나눈다.
  2. **개발용 `dev` 연결 문자열만** `app/.env.local`의 `DATABASE_URL`에 넣고 `INQUIRY_STORE=postgres`로 둔다 (Vercel에는 환경별 환경변수로).
  3. `cd app && npm run db:migrate`로 표를 만든다.
  4. 개발 서버에서 폼을 제출해 Neon 콘솔의 `inquiries` 표에 행이 생기는지 확인한다.
- 신청 데이터는 개인정보(이름·연락처·이메일)다. 게시본은 미확정 문의·소식 받기 최대 1년, 참가 확정 문의 최대 5년 후 수동 파기를 구분한다. 365일 정리 코드는 확정 예약을 제외하며 실제 실행은 미확인이다([법무 현황](../legal/README.md)). DB 콘솔 접근은 필요한 최소 권한으로 제한한다.

**환경 분리 (0.18.2)**

| 환경 | Neon 브랜치 | 설정 위치 |
| --- | --- | --- |
| 로컬 개발 | `dev` | `app/.env.local` (git 제외) |
| Vercel Preview·Development | `dev` | Vercel 환경변수 (Preview·Development) |
| Vercel Production | `production` | Vercel 환경변수 (**Production에만**) |

- 운영 연결 문자열은 Production 환경에만 넣는다. 로컬과 프리뷰에는 `dev` 문자열만 둔다.
- `dev`는 `production`의 자식 브랜치다. 운영에 실제 신청 데이터가 쌓인 뒤에 `dev`를 다시 만들거나 갱신할 때는 **개인정보가 복사되지 않도록 "스키마만" 또는 익명화 옵션**을 쓴다 (현재 운영 데이터가 없다고 가정하지 않는다).
- 스키마를 바꾸는 마이그레이션은 `dev`에서 먼저 적용해 확인하고, 운영에는 배포 전에 적용한다.

**함수 지역 (0.18.2)**: `app/vercel.json`의 `regions: ["sin1"]`(싱가포르). Neon과 같은 AWS 지역이라 함수↔DB 왕복이 짧다. 사용자(한국)는 정적 파일을 가까운 CDN에서 받고, 함수는 폼·어드민에서만 쓴다. 지역 변경은 이 파일 한 줄이다(서울 `icn1` 등).

## 4. 접수 알림 메일: Resend

- 제3자 글 기준 무료 플랜은 월 3,000통·일 100통, 검증된 발신 도메인 1개 (공식 가격 재확인 필요). 투어 문의 규모에는 충분할 것으로 본다.
- 발신 도메인 인증(SPF·DKIM)이 필요하다. **도메인 `diverkyu.com` 이 생겼으므로(2026-11-24) 이제 연결할 수 있다.** 인증용 DNS 값은 가비아 DNS 관리에 넣는다(Resend 가 알려 주는 값). 발신 주소 예: `noreply@diverkyu.com`(`MAIL_FROM`).
- SECURITY §8 유지: 알림 실패해도 신청은 저장하고 어드민에 실패를 표시한다. 수신자·제목에 사용자 입력을 넣지 않는다. 프리뷰에서는 실제 발송을 끈다.
- 메일은 `data/` 어댑터 뒤에 두어 서비스를 바꿀 수 있게 한다.
- **구현됨(0.39.0, [ADMIN-DESIGN §32](ADMIN-DESIGN.md))**: `mail/mail.ts` 어댑터(Resend REST, 새 의존성 없음). 환경변수 `RESEND_API_KEY`·`MAIL_FROM`, 받는 주소는 사이트 설정. 키·발신 도메인 인증이 끝나기 전에는 보내지 않는다(신청 저장에는 영향 없음). **규강이 Resend 가입·키 발급·도메인 인증·Vercel 환경변수 입력을 해야 켜진다.**

## 5. 어드민 인증: 인증 라이브러리 + TOTP

- 검증된 라이브러리(Better Auth 또는 Auth.js)를 DB에 연결하고 TOTP(인증 앱) 2차 인증을 켠다. 직접 구현하지 않는다 (SECURITY §2·§16).
- **Better Auth로 확정(0.20.0).** 상세는 [ADMIN-DESIGN §4](ADMIN-DESIGN.md). 구현 시작 때 현재 버전과 Next.js 16 호환을 다시 확인한다.
- 비밀번호 재설정(이메일 링크 vs 운영자 수동)과 편집자 역할 도입 시점은 SECURITY §16 대기 항목으로 남는다.

## 6. 이미지 스토리지: Vercel Blob (0.20.0 결정)

Vercel 서버리스 환경에서는 서버 디스크에 업로드 파일을 둘 수 없어 **외부 객체 스토리지**가 필요하다 (PRD §12). 후보: Vercel Blob(같은 플랫폼, 설정 단순) / Cloudflare R2(S3 호환, 외부 전송 요금 없음으로 알려짐, 제3자 글 기준). **어드민 이미지 업로드를 만들기 전에** 가격·한도를 공식 문서로 비교해 정한다. 어떤 경우든 `data/` 스토리지 어댑터 뒤에 둔다.

### 6.1 연결 절차 (AD-4 구현 기준, 0.25.0)

코드는 이미지 저장소 어댑터를 환경변수로 고른다. **연결 전에는 어드민 미디어 화면이 "저장소가 연결되지 않아 올릴 수 없음"으로 닫혀 있다** (저장하지 못한 파일을 저장됐다고 말하지 않는다).

| 이름 | 값 | 적용 환경 | 비고 |
| --- | --- | --- | --- |
| `MEDIA_STORE` | `blob` | Production, Preview | 로컬 개발은 `local`(app/.media-dev 폴더, 운영에서는 무시됨) |
| `BLOB_READ_WRITE_TOKEN` | Vercel이 Blob 스토어를 연결하면 자동 생성 | Production, Preview | 비밀 값. 작업자가 대신 만들거나 입력하지 않는다 |

1. **소유자(규강) 계정의 Vercel 프로젝트**에서 Storage → Blob 스토어 생성(공개 접근) → 프로젝트에 연결하면 `BLOB_READ_WRITE_TOKEN`이 환경변수로 들어간다. Production과 Preview에 **서로 다른 스토어**를 쓰는 것을 권장한다(프리뷰 시험 이미지가 운영과 섞이지 않게).
2. `MEDIA_STORE=blob`을 추가하고 재배포한다.
3. 어드민 > 미디어에서 시험 이미지를 올려 주소(`...public.blob.vercel-storage.com/media/...`)가 열리는지 확인한다. 시험 이미지는 삭제한다.

**연결 완료(2026-11-16)**: 공개 스토어 `kyu-media` 를 Production·Preview 에 연결하고 운영에서 업로드·표시를 확인했다([운영 기록 2026-11-17](../operations/2026-11-17-content-publishing-handoff.md)). Production·Preview 가 **같은 스토어**를 쓰므로 프리뷰 시험 이미지는 시험 뒤 지운다. 미확인: Preview 실제 업로드, Hobby 플랜의 Blob 무료 한도와 상업 사용 조건, 요금 — **공개 전에 확인한다.**

## 7. 다음 단계에 미치는 영향

| 단계 | 내용 | 막히는 것 |
| --- | --- | --- |
| A. DB 연결 | **완료(0.18.1)**: 신청 저장을 실제 Neon에서 확인. 개발·프리뷰/운영 분리와 콘텐츠 DB 전환 완료. Neon 약관·소유 이전은 별도 확인 | 계정 생성은 **소유자가 직접** (비밀번호·카드 정보는 코드·대화에 넣지 않는다) |
| B. 메일 | **구현(0.39.0)**: Resend 어댑터, 접수 알림, 실패 표시. 발송은 꺼져 있음 | 규강의 Resend 가입·`diverkyu.com` 발신 인증·환경변수 입력 |
| C. 어드민 | **AD-1~AD-9 구현 완료**(0.22.0~0.46.0, 이후 기능 추가는 [ADMIN-DESIGN §11](ADMIN-DESIGN.md)·CHANGELOG). 운영·프리뷰 로그인·2차 인증 확인(2026-11-14) | 자동 입력(`/api/ingest`)은 설계만(ADMIN-DESIGN §33) |
| D. 첫 배포(R1) | **완료**: 규강 계정의 Vercel 프로젝트 `personal-branding-l1sr`(Hobby), Root Directory `app/`, 프리뷰 배포 동작 | — |
| E. 공개 운영 후 남은 확인 | 도메인·SITE_URL·옛 주소 308·처리방침 게시 완료. Pro 전환은 상업화 전 재검토. Neon 약관·소유 이전, 전문가 검토 완료 여부는 미확인 | 규강 |

## 8. 열린 질문

1. Neon 무료 플랜의 상업 사용 가능 여부 (약관 확인 — **소유자가 공개 운영 전에 다시 확인하기로 함**)
2. ~~Vercel 팀(계정) 소유자~~ → **규강 계정**(`diverkyu`). Pro 결제 주체·전환 시점은 남음
3. ~~이미지 스토리지 선택~~ → **Vercel Blob(0.20.0)**
4. ~~개발·프리뷰·운영 환경의 DB 분리 방식~~ → **정함(0.18.2)**: Neon 브랜치 `dev` / `production`

출처(2026-11-08 조회): [Vercel fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines) · [Neon plans](https://neon.com/docs/introduction/plans) · [Neon pricing](https://neon.com/pricing). Resend·Supabase·Cloudflare 수치는 제3자 글 기준이라 공식 페이지 확인 전까지 참고용이다.

## 9. 계정 소유와 인수인계 (규강이 소유자, 작업자가 진행)

**질문(2026-11-08)**: 작업자가 Vercel·Neon 계정을 만들어 진행하고 나중에 규강에게 넘길 수 있는가? 과금은 규강이 해야 한다.

### 9.1 확인한 사실 (공식 문서, 2026-11-08 조회)

| 서비스 | 사실 |
| --- | --- |
| GitHub + Vercel | 저장소 `diverkyu/personal-branding`은 **규강의 개인 계정 소유**이고 작업자는 Collaborator다. Vercel 문서: 개인 계정 저장소는 **저장소 Owner만** Vercel 프로젝트로 가져오거나 연결할 수 있고, **Collaborator는 새 프로젝트를 만들거나 기존 프로젝트에 연결할 수 없다**([Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github)). 따라서 Git 연결은 **규강의 GitHub 로그인으로** 해야 한다 |
| Vercel Hobby | 비공개 저장소는 커밋 작성자가 Hobby 팀 소유자여야 배포된다(그 문서의 제한은 "비공개 저장소" 기준)([Git](https://vercel.com/docs/git)). 지금 저장소는 **공개**라 이 제한이 적용되는지는 **첫 배포에서 확인**해야 한다(미확인). 비공개로 바꾸면 작업자의 커밋은 Hobby에서 배포되지 않는다 |
| Vercel 프로젝트 이전 | 원래 팀의 Owner이고 받는 팀의 멤버여야 한다. 코드(24시간 유효)로 받는 방식도 있다([Transferring a project](https://vercel.com/docs/projects/transferring-projects)). 이전하면 **Git 연결은 다시 해야** 한다 |
| Vercel Pro 요금 | 플랫폼 월 $20(배포 가능 자리 1개 + $20 사용 크레딧 포함), 배포·설정 권한이 있는 추가 멤버는 1명당 월 $20, **Viewer(읽기 전용)는 무료**([Pro plan](https://vercel.com/docs/plans/pro-plan)) |
| Neon 프로젝트 이전 | 콘솔 Settings에서 조직 간 이전, 또는 **받는 사람이 수락하는 링크(기본 24시간 유효)**. **연결 문자열은 유지**돼 앱 설정을 바꿀 필요가 없고, 청구·사용량은 받는 조직으로 넘어간다. 받는 쪽 플랜이 같거나 높아야 하고, 이전 전에 GitHub·Vercel 연동은 해제해야 한다([Transfer projects](https://neon.com/docs/manage/orgs-project-transfer)) |

### 9.2 선택지

| 선택지 | Neon | Vercel | 평가 |
| --- | --- | --- | --- |
| **A. 처음부터 규강 소유** (작업자는 초대받은 멤버) | 규강 계정으로 프로젝트 | 규강이 GitHub로 로그인해 프로젝트 생성·저장소 연결, 작업자는 나중에 멤버/Viewer로 초대 | 인수인계가 필요 없고 권한이 처음부터 맞다. **규강이 한 번 같이 앉아야 한다**(화면 공유 가능, 약 15~30분) |
| **B. 작업자가 만들고 나중에 이전** | 쉬움: 수락 링크로 이전, 연결 문자열 유지 | **불리함**: 작업자는 규강 저장소를 Vercel에 연결할 수 없어 Git 연동 없이 CLI로 배포해야 하고, 이전 뒤 규강이 Git을 다시 연결해야 한다. 이전 자체도 작업자가 규강 팀의 멤버여야 한다 | 일이 두 번이다 |
| **C. 혼합 (권장)** | **지금은 작업자 계정 유지, 공개 운영 전에 규강에게 수락 링크로 이전**(연결 문자열이 그대로라 코드·환경변수 변경 없음) | **처음부터 규강 계정으로** (Git 연결 때문에) | 규강이 해야 할 일이 가장 적고 안전하다 |

### 9.3 권장 절차 (C)

1. **규강**(화면 공유로 작업자와 함께): GitHub 계정으로 Vercel에 가입 → `personal-branding` 저장소 가져오기 → Root Directory `app`. 가입·로그인·카드 입력은 규강이 직접 한다.
2. **규강**: Preview 환경변수에 Neon `dev` 연결 문자열 입력 (`INQUIRY_STORE=postgres`, `DATABASE_URL`). 비밀 값이라 작업자가 대신 입력하지 않는다. 작업자는 연결 문자열을 안전한 방법(대면·비밀번호 관리자 공유 기능)으로 전달하고, **메신저·이슈·문서에 붙이지 않는다**.
3. 첫 프리뷰 배포에서 확인: 빌드, 함수 지역 `sin1`, 폼 저장, `noindex`, 작업자 커밋이 Hobby에서 배포되는지.
4. 사용자 테스트([USER-TEST.md](USER-TEST.md)) 진행.
5. **상업화 전**에 Vercel Pro 전환을 재검토하고(§2), 필요하면 작업자를 멤버로 초대한다. 작업자가 설정을 바꿀 일이 없으면 **Viewer(무료)** 로 충분하다. 멤버(배포·설정 권한)는 1명당 월 $20.
6. **Neon 이전**: 규강이 Neon 계정을 만들고 작업자가 수락 링크로 프로젝트를 보낸다 → 연결 문자열 유지 확인 → 이후 청구는 규강. 운영 전 Neon 무료 플랜 상업 사용 약관을 확인한다(§3).

### 9.4 소유·보안 원칙

- **모든 서비스의 소유자(Owner)는 규강**, 복구 이메일과 2단계 인증도 규강 소유 수단으로 둔다. 작업자는 필요한 최소 권한의 멤버로 초대한다. **비밀번호·세션을 공유하지 않는다.**
- 결제 수단은 규강의 것. 작업자 개인 카드로 시작했다면 이전 전에 규강 카드로 바꾼다.
- 작업자 계정이 일시적으로 소유자인 서비스(예: 지금의 Neon)는 인수인계 시점을 정해 두고, 이전 후 작업자 쪽에서 연동·키를 정리한다.
- 인수인계 체크리스트: ① 소유자 변경 확인 ② 연결 문자열·환경변수 동작 확인(`npm run db:migrate` 또는 폼 저장 확인) ③ 이전 소유자의 API 키·토큰 폐기 ④ 결제 수단과 알림 이메일 ⑤ 2단계 인증 ⑥ 복구 방법 문서화.

### 9.5 아직 확인하지 못한 것

- 공개 저장소에서 협업자 커밋이 **Hobby**에서 배포되는지, 그리고 **Pro 팀**에서 협업자가 팀 멤버가 아닐 때 배포되는지 (첫 배포에서 확인)
- Hobby에서 Pro로 **올릴 때 기존 프로젝트·환경변수가 그대로 유지되는지** (공식 문서로 확인하지 않음)
- Neon 이전 시 `dev`·`production` 브랜치와 마이그레이션 기록이 그대로 유지되는지 (이전 후 확인)

## 10. 첫 프리뷰 배포 절차 (규강 + 작업자, 화면 공유)

**준비물**: 규강의 GitHub 로그인, Vercel 가입에 쓸 규강 이메일, Neon `dev` 연결 문자열(작업자가 대면·화면 공유 중 직접 복사해서 규강이 입력 칸에 붙여넣거나, 규강이 Neon 화면의 Connect에서 직접 복사). **연결 문자열을 메신저·문서에 붙이지 않는다.**

### 10.1 단계

1. 규강이 [vercel.com](https://vercel.com)에서 **Continue with GitHub**로 가입한다(무료 Hobby). 플랜 선택은 Hobby.
2. **Add New → Project**에서 저장소 `diverkyu/personal-branding`을 **Import**한다. (GitHub 권한 창에서 Vercel 앱에 이 저장소 접근을 허용)
3. 설정 화면에서 아래처럼 맞춘다.

| 항목 | 값 |
| --- | --- |
| Framework Preset | Next.js (자동 인식) |
| **Root Directory** | **`app`** (Edit을 눌러 선택) |
| Build·Install·Output | 기본값 그대로 (`npm run build` 등) |
| Node.js 버전 | 24.x (프로젝트 Settings → General에서 확인, 저장소는 24 이상 필요 — [app/README](../../app/README.md)) |

4. **Environment Variables** (첫 배포 전에 입력):

| 이름 | 값 | 적용 환경 | 비고 |
| --- | --- | --- | --- |
| `INQUIRY_STORE` | `postgres` | Production, Preview | |
| `DATABASE_URL` | Production은 **`production`**, Preview·Development는 **`dev`** 연결 문자열 | 환경별로 분리 | 운영/개발 분리는 2026-11-14 완료. Production에 dev 문자열을 넣지 않는다. Sensitive 옵션을 사용하고 값을 출력하지 않는다 |
| `BETTER_AUTH_SECRET` | 32자 이상 임의 문자열 | Production, Preview (**환경마다 다른 값**) | 어드민 인증 서명 키. 비밀 값이라 **규강이 직접** 만들어 입력한다. 화면에 출력하지 않는 방법: 터미널에서 `openssl rand -base64 32 \| pbcopy` 후 붙여넣기. 없으면 어드민은 "설정되지 않음"으로 닫혀 있다 (사이트·빌드는 영향 없음). Sensitive 표시를 켠다. 바꾸면 모든 로그인이 풀린다 |
| `MEDIA_STORE` | `blob` (이미지 저장소를 연결한 뒤) | Production, Preview | §6.1. 비워 두면 어드민 이미지 업로드가 닫혀 있다 |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob 연결 시 자동 | Production, Preview | §6.1. 비밀 값 |
| `CRON_SECRET` | 16자 이상 임의 문자열 | Production | 성과 수집·예약 발행·영구 파기 세 크론이 공유한다. 설정 시 세 작업에 영향을 주므로 기존 승인 범위와 실행 대상을 먼저 확인한다. 키가 없으면 인증된 크론 실행은 닫힌다. GitHub 기술 진단의 SEO_DIAGNOSTICS_TOKEN과 별개다 |
| `SITE_URL` | Production: **`https://www.diverkyu.com`**(도메인 연결 후, 2026-11-24~). 그 전에는 `https://….vercel.app` | Production, Preview | 주소는 빌드 때 반영되므로 바꾼 뒤 **다시 배포**한다(app/README). 정규 주소·사이트맵·로그인 출처 확인이 이 값을 따른다. Preview 는 운영 주소를 넣지 않는다(운영 기록 2026-11-14 후속) |
| `SITE_INDEXING` | 보통 비워 두고 어드민의 검색 노출 설정 사용 | 환경별 | 비어 있으면 운영 배포·실제 도메인·어드민 seo.indexing=on 조건으로 결정된다. off는 강제 차단, on은 환경 가드보다 우선하는 강제 허용이므로 Preview에 쓰지 않는다 |
| `ENABLE_COMPONENT_SHOWCASE` | **설정하지 않는다** | — | 개발용 쇼케이스가 열리지 않게 |

5. **Deploy**를 누른다. 빌드가 끝나면 주소가 나온다. `app/vercel.json`의 `sin1`이 함수 지역으로 쓰인다.
6. **접근 보호**: Project Settings → Deployment Protection에서 현재 설정을 확인한다. 테스트 참가자가 열려면 임시 공유 링크를 만들거나 테스트 기간만 보호를 끈다([USER-TEST §3.1](USER-TEST.md)). 끈 경우 끝나면 다시 켠다.
7. 작업자 초대는 지금은 하지 않는다(Hobby는 멤버를 둘 수 없다). Pro 전환 때 Viewer 또는 Member로 초대한다(§9.3).

### 10.2 배포 확인 (작업자가 실행)

주소(접근 보호 중이면 공유 링크 전체)를 알려 주면 작업자가 아래 시험을 돌린다.

```bash
cd app
REMOTE_URL="https://주소" REMOTE_EXPECT_REGION=sin1 npm run test:remote
npm run db:cleanup-smoke   # 시험이 남긴 가짜 문의(smoke-*@example.com)를 dev DB에서 삭제
```

확인 내용: 홈과 주요 화면 열림, noindex·보안 헤더, robots.txt 전체 차단, 개발용 쇼케이스 404, **예약 문의 제출이 접수되고(= Vercel → Neon 연결 동작)**, 폼을 처리한 **함수 지역이 `sin1`인지**(응답 헤더 `x-vercel-id`). 이 시험은 모바일 폭(390px)에서 실행한다.

### 10.3 자주 막히는 곳

| 증상 | 원인·조치 |
| --- | --- |
| 저장소가 목록에 안 보임 | Vercel 앱의 GitHub 접근 권한 설정에서 저장소를 허용 |
| 빌드 실패: 폴더를 못 찾음 | Root Directory가 `app`인지 확인 |
| 접수 때 "전송하지 못했습니다" | `INQUIRY_STORE`·`DATABASE_URL` 누락 또는 오타, 환경 선택(Production/Preview) 확인. 환경변수를 바꾼 뒤에는 **다시 배포**해야 반영된다 |
| 열리지 않고 로그인 화면이 뜸 | 접근 보호(Vercel Authentication). 공유 링크 사용 |
| 주소·메타 정보가 localhost | `SITE_URL`을 넣고 다시 배포 |

### 10.4 운영 설정 확인 현황 (2026-12-10 문서 대조)

- [x] Production의 `DATABASE_URL`을 `production` 브랜치 문자열로 교체하고 Preview는 `dev` 유지 (2026-11-14, [운영 기록](../operations/2026-11-14-admin-setup-handoff.md))
- [x] 실제 도메인 SITE_URL·옛 임시 주소 308 (2026-11-28 운영 확인)
- [x] 운영 검색 노출 허용 확인 (2026-11-30 및 12-10 robots/HTML 확인). 환경변수 on 설정 여부를 뜻하지 않으며 새로 설정할 필요 없음
- [ ] 상업화 전 Pro 재검토, Neon 이전은 별도 확인 (§9.3)

### 10.5 배포 전 마이그레이션 점검 (0.43.0)

배경: 새 코드가 새 DB 칸을 쓰는데 그 DB 에 마이그레이션이 안 들어가 있으면 어드민·접수가 오류를 낸다. 코드 배포와 DB 변경은 **서로 다른 일**이라 따로 챙긴다. 환경마다 DB 가 다르다(운영 = `production` 브랜치, 프리뷰·로컬 = `dev` 브랜치).

1. 새 마이그레이션(`app/drizzle/`)이 든 PR 은 본문에 "마이그레이션 NNNN 있음"을 적는다.
2. **병합 전에** 두 DB 에 적용한다: dev 먼저, 그다음 운영(운영은 무엇이 바뀌는지 설명하고 확인 후 — AGENTS §8).
3. 각 DB 에서 `npm run db:status` 를 실행해 `OK: 빠진 마이그레이션이 없습니다.` 가 나오는지 본다. 빠진 게 있으면 이름이 나온다. 읽기 전용이라 안전하다.
4. 프리뷰 배포가 `column … does not exist`(Postgres `42703`) 로 실패하면 먼저 개발 DB 의 `db:status` 를 본다.

## 11. 도메인 (2026-11-24 연결)

| 항목 | 상태 (2026-11-25 확인) |
| --- | --- |
| 등록 | `diverkyu.com`, 가비아(Gabia) 등록, 2026-11-24 생성 · **만료 2027-11-24**. 이전 잠금(transfer prohibited) 켜짐. 자동 갱신 여부는 규강이 가비아에서 확인 |
| DNS | 네임서버 가비아(`ns.gabia.co.kr` 등). 루트 A 레코드 → Vercel, `www` CNAME → Vercel(`*.vercel-dns-017.com`). MX 없음(메일 수신·발신 설정 전) |
| 주소 | `http://`·루트 `diverkyu.com` → **`https://www.diverkyu.com`** 로 308. HTTPS 인증서 Let's Encrypt(자동 갱신), HSTS 2년 |
| 후속 확인 | SITE_URL·옛 personal-branding-l1sr.vercel.app의 경로 보존 308은 2026-11-28 완료. 가비아 자동 갱신·메일 발신 인증(§4)은 미확인 |

어드민의 공개 전 점검 카드(ADMIN-DESIGN §35)는 설정 값에 따른 안내다. 실제 배포·수신·자동 실행의 성공은 각 실행 기록으로 별도 확인한다.


## 12. 자동 작업과 확인 경계 (2026-12-10)

| 작업 | 코드에 등록된 일정(KST) | 인증·확인 범위 |
| --- | --- | --- |
| Google/Bing 성과 수집 | 매일 13:00 | Vercel `/api/cron/seo`, 공용 `CRON_SECRET`. 11/30 기록에서는 미활성; 현재 예약 실행 성공은 미확인 |
| 예약 발행 | 매일 09:00 | Vercel `/api/cron/publish`, 같은 키. 공개 글 존재만으로 크론 호출 성공을 증명하지 않음 |
| 보유기간 경과 자료 파기 | 매일 03:30 | Vercel `/api/cron/cleanup`, 같은 키. 실제 실행·대상별 파기 증거는 미확인 |
| 공개 기술 진단 | 월요일 06:17, 승인된 운영 배포 성공 후 | GitHub Actions, 별도 `SEO_DIAGNOSTICS_TOKEN`. 12/10 배포 후 실제 검사·수신 성공 |
| 기술 진단 월간 요약 | 매월 1일 09:17 | 같은 Actions. 집계 경로 검증과 달력 일정의 실제 실행 관찰은 구분 |

일정의 소유 소스는 `app/vercel.json`과 `.github/workflows/seo-scheduled.yml`이다. GitHub 진단 성공은 Vercel 공용 크론 활성화를 의미하지 않는다. 설정·시크릿은 이 문서 갱신으로 바꾸지 않는다.
