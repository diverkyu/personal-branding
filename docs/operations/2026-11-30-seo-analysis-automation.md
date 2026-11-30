# SEO Intelligence 1-4·1-5 구현 및 운영 전환

2026-11-30. 기준: #83 병합 main `d516a8a`. 사용자가 Page Analysis·네이버 표시 개선을 1-4에 포함하고 1-5까지 연속 구현하도록 요청했다. 이번에는 두 단계를 같은 검토 PR에 담는다. 기존 인증·TOTP·Google/Bing 성과 모듈·수동 일지·공개 콘텐츠를 유지한다.

**병합 이후 상태:** PR #84 운영 반영·Lucia 소유확인·새 보고서 20개 자동 저장을 확인했다. 아래 병합 대기 문구는 당시 기록이며 현재 상태는 [운영 검증 기록](2026-11-30-seo-analysis-production.md)을 따른다. 배포 이벤트 형식 차이의 후속 수정은 별도 PR에서 검증한다.

## 구현

| 구간 | 제공하는 동작 |
| --- | --- |
| Page Analysis | 제목·설명 원문, H1/제목 계층, 이미지별 ALT/선언 크기/로딩, 내부 링크 범위, HTTP/robots/canonical, Schema·공유, Lighthouse 지표를 항목별로 표시 |
| 판정 | 통과/개선 권장/문제/미확인 필터, 근거·권장 조치, P0~P2 우선순위. 장식 ALT·제목 길이·H1 개수를 절대 SEO 오류로 확대하지 않음 |
| 이력·일지 | 같은 URL·도구·규칙의 최근 12개 관찰, 이전 관찰 비교, 기존 같은 URL의 열린 일지 연결 또는 기술 일지 생성, 동시 중복 방지 |
| 해결 | 관찰 수신이 사람 메모·상태를 바꾸지 않음. 완전한 최신 동일 규칙·버전 통과 후에만 사람이 해결 전환. 오래된/부분/미확인/같은 시각 상충 관찰은 해결 근거로 거부 |
| 대시보드 | 최근 검사, 저장된 URL 수, 최근 30일 보고서, 최신 문제와 미연결 조치. 색인/검색 순위와 합산 점수로 표현하지 않음 |
| Naver | 소유확인·사이트맵 제출·수집 요청·원본 성과 자료·마지막 수동 확인일과 근거 메모. 자동 동기화 시각을 표시하지 않음 |
| 공동 작업자 | 사이트 설정에 추가 Naver 소유확인 필드. 기존 소유자 태그를 덮어쓰지 않고 별도 meta를 출력. 본인 콘솔의 검증 성공은 별도 확인 |
| 자동 검사 | 기존 검사 CLI·Lighthouse를 Actions에서 실행, 별도 서비스 인증으로 기존 진단 저장 모듈 재사용. 관리자 세션을 위조하지 않음 |
| 자동 운영 | 시작/완료/부분/실패 기록, 30분 완료 신호 누락 표시, 같은 제출 결과 재시도 중복 방지, 월간 KST 관찰 집계 아티팩트 |

보고서 schemaVersion=2에는 허용된 공개 사실과 검사 범위를 넣는다. schemaVersion=1은 계속 읽히며 원문/범위가 없으면 미확인으로 표시한다. 기존 0010 데이터나 파일을 새 값으로 덮어쓰지 않는다. Lighthouse LCP/CLS/TBT는 실험실 값이고 실사용자 INP는 미측정이다. 상세 개선 항목은 선택된 Lighthouse 감사 규칙만 제공하며 모든 플러그인의 모든 검사를 지원한다는 뜻이 아니다.

## DB·인증·보안 경계

- 0011: 분석 JSON 열, 범위 상태 확장, 기술 일지 출처, 진단-일지 연결 및 Naver 수동 확인 테이블.
- 0012: 자동 실행 이력과 사이트·환경별 동시 실행 고유 제약.
- 0009·0010 SQL/스냅샷은 불변. 기존 데이터 삭제 없음. 추가 마이그레이션은 dev부터 적용한다.
- 수동 변경 액션마다 `requireAdmin`. 신규 자동 수신은 `SEO_DIAGNOSTICS_ENABLED=true`와 전용 32~128자 토큰이 필요하다. 관리자 쿠키·CRON_SECRET은 사용할 수 없다.
- 서버의 SITE_URL/배포 환경과 현재 CMS 공개 목록을 재검증. 업로드의 환경·actor·외부 URL은 권한이나 요청 대상으로 사용하지 않는다. body 크기/시간/보고서/행 상한 적용.
- 수신 파일 digest 선점 후 저장하므로 같은 실행에 다른 결과를 병렬 전송해도 둘 다 적재되지 않는다. 결과 저장 뒤 응답 유실은 같은 실행 ID·동일 본문으로 안전하게 재시도한다.
- 자동화는 동시 1개, 24시간 최대 10회, 크롤링 최대 100 URL, Lighthouse 3페이지×3회, 요청/전체 시간 상한을 유지한다. 저장 보고서 20,000개 이상이면 새 자동 실행을 중지해 보관 정책을 검토한다.
- Actions 아티팩트는 7일. 저장된 진단·수동 일지는 자동 삭제하지 않는다. 계정 할당량을 확인하고 저장량이 늘면 별도 보관 승인을 받는다.
- 기존 `/api/cron/seo`와 공용 CRON_SECRET을 변경하거나 활성화하지 않는다. 예약 발행·영구 삭제를 함께 켜지 않는다. 검색엔진 실제 제출/IndexNow/GA4는 이 변경에 없다.

## 검증 기록

- PGlite 전체 마이그레이션·원자 가져오기·충돌·동시 일지·해결 조건·Naver 충돌·자동 실행/재전송/한도·서비스 인증 시험.
- 실제 사이트 서버 HTML 16 URL 검사 완료, 실패 0. 새 공개 사실·범위 계약으로 출력했다.
- 실제 주요 3페이지 Lighthouse 9회 측정 완료. 새 형식에 LCP/CLS/TBT·환경·선택된 개선 항목이 포함된다.
- 기존 공개 SEO·비로그인 관리자 차단 E2E 24건 통과(390/768/1440).
- 타입·린트·단위 검증 및 운영 빌드. Windows 샌드박스 junction 제한으로 첫 빌드는 중단됐고, 동일 빌드를 권한 경계 밖에서 성공 검증했다.
- 실제 Neon dev 13/13 마이그레이션 적용 확인. 일회용 가상 계정의 비밀번호·TOTP로 로컬 운영 빌드에서 로그인·TOTP·가져오기·Page Analysis·일지 연결·Naver 저장/새로고침·서비스 인증/수신/중복·기존 메뉴 검증을 통과했다. 시험 기록은 `app/artifacts/seo-diagnostics-dev/result.json`에 남기며 가상 계정·기록을 정리하고 기존 행 수가 보존됐음을 확인했다.
- security-guidance는 Codex에서 실행하지 않았다. AGENTS §9.4에 따라 인증, SQL 바인딩, XSS, SSRF, 임의 경로, 본문 상한, 비밀 출력, 중복·실패 보존을 직접 검토했다. 배열→문자열 강제 변환 허용을 제거했고, 큰 문서 스냅샷에 상한과 부분 표시를 적용했다.

로컬 공통 게이트: 타입·린트 통과, 77개 파일/702개 테스트 통과, Next 운영 빌드 통과. CI 결과는 PR 검증란에 별도로 적는다. 실행하지 않은 운영/스케줄 시험을 dev 성공으로 대체하지 않는다.

## 운영 반영 — 승인 및 DB 적용 완료, 코드 병합 대기

1. **완료 (2026-11-30 22:29 KST):** 사용자 승인 후 production 기본 브랜치를 확인하고 0011·0012를 한 트랜잭션으로 적용했다. dev/production 13개 이력의 시각·SQL 해시가 원문 또는 LF 기준으로 모두 일치한다. Neon 공식 CLI의 읽기 전용 SQL로 검증했으며 `npm run db:status`를 실행했다고 표현하지 않는다. DB 초기화·기존 키 재설정은 없다.
2. 사람이 PR 병합 → Vercel 운영 Ready 및 관리자 로그인/기존 기능 확인. 문제 시 이전 배포로 되돌리고 추가 테이블은 남겨 기존 자료를 보존한다.
3. Naver 공동 작업자 태그를 사이트 설정의 추가 필드에 저장한다. Lucia가 제공한 화면의 값은 계정별 공개 확인값이므로 새로 추정하지 않는다. 운영 홈에 기존+추가 태그가 실제 렌더링되는지 확인한다.
4. Lucia가 **본인 `lucia1407` 계정**, `https://www.diverkyu.com`에서 **HTML 태그**를 선택하고 **소유확인**을 누른다. 보안문자는 본인이 입력한다. 이 단계가 성공하기 전 관리자 등록 완료로 표시하지 않는다. 여러 태그 방식이 콘솔에서 거부되면 기존 태그를 교체하지 말고 Lucia가 내려받은 계정별 HTML 확인 파일을 별도로 추가한다.
5. Naver 원본 확인 기록에 실제 관측 사실을 저장한다. 기존 관측: 사이트 등록 11/28, sitemap 제출 11/28 19:40:19, 루트 수집 요청 19:41:47, 11/30 원본 노출/클릭·진단 자료 없음. 이는 실제 색인 성공을 뜻하지 않는다.
6. 전용 무작위 `SEO_DIAGNOSTICS_TOKEN`을 Vercel Production과 GitHub Actions Secret에 동일하게 설정. 값은 대화/PR/명령 로그에 쓰지 않는다. Vercel `SEO_DIAGNOSTICS_ENABLED=true`, Actions 변수 `SEO_SITE_URL`=정확한 운영 origin, `SEO_AUTOMATION_ENABLED=true`를 확인한다.
7. 같은 운영 버전을 재배포하고 Actions 수동 실행 → 결과 수신·DB 관찰·어드민 목록·중복 전송을 확인한다. 이후 스케줄 실행 기록으로 PC와 무관한 동작을 확인한다. 첫 실행 전에는 **구현/설정 대기**로 구분한다.

## 일정·복구

| 작업 | KST | 실행 정의 |
| --- | --- | --- |
| 주간 공개 HTML + Lighthouse | 월요일 06:17 | `17 21 * * 0` UTC |
| 운영 배포 후 검사 | Production 성공 후 | main과 배포 SHA가 일치할 때만. 이벤트의 URL을 방문하지 않음 |
| 월간 기술 운영 요약 | 매월 1일 09:17 | `17 0 1 * *` UTC, 직전 KST 달력월 집계 |
| 수동 재실행 | 필요 시 | Actions workflow_dispatch, main만 허용 |

저장소는 공개로 확인했다. Actions 아티팩트에 공개 페이지 검사 자료만 저장하며 누구에게 공개돼도 되는 자료로 취급한다. GitHub 배포 기록은 현재 0건이므로 Production deployment_status 이벤트 수신은 미확인이다. 실제 이벤트가 생성되지 않는 배포 방식에서는 배포 후 workflow_dispatch를 실행하고, 자동 배포 후 연결은 미완료로 유지한다. 예약은 GitHub 기본 브랜치에 있어야 동작하고 지연될 수 있다. 공개/비공개 저장소·사용량 한도에 따라 Actions 제공량을 확인한다. 실패 아티팩트의 `submission.json`에는 공개 검사 결과만 있으며 토큰은 없다. 동일 payload를 재전송하되 시작 후 30분을 넘겼으면 새 실행으로 다시 검사한다. 제출 수신 성공과 검사 통과/검색 색인은 다르다. 일시 중지는 Actions `SEO_AUTOMATION_ENABLED=false`; 수신까지 중지하려면 Vercel `SEO_DIAGNOSTICS_ENABLED=false` 후 재배포한다. 전체 자동 삭제나 새 유료 서비스는 만들지 않는다.

근거: [GitHub 실행 이벤트](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [네이버 계정별 소유확인](https://help.naver.com/service/30010/contents/17598?osType=PC).


## 검토 화면 (가상 데이터)

빈 종합 화면은 수정 전후 같은 가상 미연동 자료로 캡처했다. 상세·Naver 화면은 dev의 일회용 시험 기록이며 운영 사이트의 상태를 보여주는 것이 아니다. 새 디자인·글꼴·색을 추가하지 않고 기존 관리자 토큰을 사용했다.

| 폭 | 이전 종합 | 개선 종합 | Page Analysis | Naver 저장 후 |
| --- | --- | --- | --- | --- |
| 390 | [이전](assets/seo-analysis-2026-11-30/overview-before-390.png) | [개선](assets/seo-analysis-2026-11-30/overview-after-390.png) | [항목별 분석](assets/seo-analysis-2026-11-30/diagnostics-390.png) | [수동 확인 상태](assets/seo-analysis-2026-11-30/naver-390.png) |
| 768 | [이전](assets/seo-analysis-2026-11-30/overview-before-768.png) | [개선](assets/seo-analysis-2026-11-30/overview-after-768.png) | [항목별 분석](assets/seo-analysis-2026-11-30/diagnostics-768.png) | [수동 확인 상태](assets/seo-analysis-2026-11-30/naver-768.png) |
| 1440 | [이전](assets/seo-analysis-2026-11-30/overview-before-1440.png) | [개선](assets/seo-analysis-2026-11-30/overview-after-1440.png) | [항목별 분석](assets/seo-analysis-2026-11-30/diagnostics-1440.png) | [수동 확인 상태](assets/seo-analysis-2026-11-30/naver-1440.png) |


## 운영 DB 적용 검증 (PR #84 병합 전)

- 적용 전 0000~0010 이력 11개를 저장소 SQL 해시와 대조했다. 이력 테이블 잠금, 이력/대상 테이블 사전 조건, lock timeout 5초·statement timeout 60초를 두고 원본 0011·0012와 이력 행을 함께 적용했다.
- 적용 후 production/dev **13/13**, 신규 테이블 3개, analysis 열, 관련 CHECK·FK·고유 제약 및 인덱스 유효 상태를 확인했다. 기존 SQL/마이그레이션 해시는 변경하지 않았다.
- 기존 운영 행 수: 콘텐츠 17→17, 계정 2→2, 사이트 설정 9→9, SEO 일지 0→0, 성과 동기화 2→2, 진단 보고서 20→20, 진단 항목/관찰 각각 453→453. 전체 필드 체크섬 검증과는 구분한다.
- 연결 문자열·DB 비밀번호를 출력하거나 파일로 저장하지 않았다. 기존 인증 계정/키, 공개 설정, 성과 수집 값은 변경하지 않았다.
- [PR #84](https://github.com/diverkyu/personal-branding/pull/84)의 앱 코드 커밋 `c98bf7a`: [GitHub Lighthouse CI](https://github.com/diverkyu/personal-branding/actions/runs/46427448315), Vercel 두 Preview 상태 success 확인. 이후 변경은 이 운영 기록뿐이다.
- 다음: 사람이 PR 병합 → 운영 배포 확인 → Naver 실제 기록·Lucia 추가 인증 태그·전용 자동 저장 설정 및 실제 수신 검증. 해당 단계는 승인됐으며 병합을 기다린다.
