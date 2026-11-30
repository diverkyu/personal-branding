# SEO Page Analysis·Naver·정기 검사 운영 검증

2026-11-30 KST. 사용자 승인 및 PR #84 병합(`145af1e`) 후 운영 반영했다. 기존 콘텐츠·인증·Google/Bing 수집 모듈·수동 일지를 유지했다. 이 문서는 구현 여부와 실제 실행 여부를 구분한다.

**후속 검증 완료:** PR #86 병합 뒤 실제 운영 배포 이벤트로 새 보고서 20개를 추가 저장했고, 운영 어드민 총 60개와 deployment 수신 완료를 확인했다. 아래 후속 PR 대기는 당시 기록이다. 현재 결과와 AI 병합 위임 규칙은 [11/30 후속 기록](2026-11-30-pr-merge-delegation.md)을 따른다.

## 완료한 운영 작업

- 0011·0012는 병합 전 승인받아 적용했다. dev/production 이력 13/13과 SQL 해시를 확인했다. 다시 적용하거나 기존 SQL을 수정하지 않았다.
- Vercel Production 재배포 `dpl_EmSZM5wVVW5TASTXAKny6cWo7Pkx` Ready, main `145af1e`, `www.diverkyu.com` 별칭 확인.
- 기존 관리자 로그인 세션에서 네이버 기록 저장/새로고침, 자동 실행 이력, 보고서 목록/상세, 결과 필터, Page Analysis 제목·H1·ALT·링크·구조화 데이터, Lighthouse LCP·CLS·TBT와 개선 항목을 확인했다. 운영에 가상 계정·콘텐츠·일지를 생성하지 않았다.
- Naver는 **공식 도구에서 확인·수동 기록**으로 표시한다. 등록/사이트맵/수집/원본 자료/수동 확인일을 분리했고, 기존 운영 관측 기록을 저장했다. 자동 API 동기화가 느린 것으로 표현하지 않는다.
- 기존 소유확인 태그와 Lucia 추가 태그가 공개 홈에서 함께 출력된다. 사용자가 같은 날 **Lucia 본인 계정 소유확인 성공**을 알려주었고, 그 출처를 명시해 어드민 메모에 반영했다. 네이버 성과 API 연결이나 실제 색인 성공을 뜻하지 않는다.

## 실제 검사·자동 저장

첫 [Actions 실행 46431440529](https://github.com/diverkyu/personal-branding/actions/runs/46431440529)은 main에서 수동으로 시작했다. 검사와 전송은 GitHub runner에서 수행했으며 PC의 상시 실행에 의존하지 않는다.

| 항목 | 실제 결과 |
| --- | --- |
| 실행 시각 | 22:44:54 시작 → 22:46:45 수신 완료 KST |
| 공개 HTML | 사이트맵 16 URL, 확인 16, 실패 0, 생략 0 |
| Lighthouse | 홈·Freediving·Films 각 3회, 총 9회 |
| 저장 | HTML 16 + 사이트 발견 1 + Lighthouse 3 = 새 v2 보고서 20개 |
| 수신 응답 | complete, reports=20, duplicate=false |
| DB 대조 | 기존 20개 보존 → 총 40개, 서비스 수신 보고서 20개 |
| 기존 데이터 | 콘텐츠 17, 계정 2, 성과 동기화 2 유지. 설정은 Lucia 항목 추가로 9→10, Naver 기록 버전 2 |

16개 페이지의 검사된 title/description·H1·ALT 속성·canonical 등 HTML 규칙에서 fail/warn은 없었다. H1 1개와 ALT 속성 누락 없음은 16개 모두 확인했다. 빈 ALT의 의미, 구조화 데이터와 본문 사실 일치, 미검사 링크, 렌더링 DOM 비교 등은 미확인으로 유지한다. 이것을 전체 SEO 완벽 또는 색인 성공으로 해석하지 않는다.

모바일 Lighthouse 13.6.0 / GitHub Ubuntu / 3회 중앙값:

| 페이지 | Performance | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 82 | 100 | 4,811ms | 0.008 | 37ms |
| Freediving | 100 | 100 | 1,074ms | 0.042 | 59ms |
| Films | 91 | 100 | 3,479ms | 0.042 | 33ms |

Accessibility/Best Practices는 세 페이지 모두 100. 실험실 결과이며 실제 사용자 INP·검색 순위가 아니다. Home/Films LCP, 이미지 전달, 렌더링 차단 및 불필요한 리소스가 다음 성능 개선 후보다. 이번 운영 연결 작업에서 공개 디자인을 변경하거나 점수를 올리기 위한 별도 최적화를 수행하지 않았다.

## 설정과 실행 주기

| 위치 | 설정 | 상태 |
| --- | --- | --- |
| Vercel Production | `SEO_DIAGNOSTICS_ENABLED`, `SEO_DIAGNOSTICS_TOKEN` | 활성화, 비밀 설정. 실제 서비스 수신 성공 |
| GitHub Actions secret | `SEO_DIAGNOSTICS_TOKEN` | Vercel과 동일한 전용 무작위 값. 원문 출력/파일 저장 없음 |
| GitHub repo variables | `SEO_SITE_URL`, `SEO_AUTOMATION_ENABLED` | 운영 origin, true |
| GitHub repo variable | `SEO_DEPLOYMENT_ENVIRONMENT` | 실제 관측된 `Production – personal-branding-l1sr` |
| Vercel Git 이벤트 | `gitProviderOptions.createDeployments` | disabled→enabled. 다른 옵션 보존 |

- 매주 월요일 **06:17 KST**: 공개 HTML 전체(최대 100 URL)와 주요 3페이지 Lighthouse, 자동 저장.
- 매월 1일 **09:17 KST**: 직전 KST 달력월 기술 운영 요약. [수동 검증 실행 46432924407](https://github.com/diverkyu/personal-branding/actions/runs/46432924407) 성공, 2026-10-01 이상~11-01 미만 0건은 해당 기간 기록이 없는 정상 결과다. 다음 예약은 12월 1일 09:17, 11월 자료를 집계한다.
- 다음 주간 예약: **12월 7일 06:17 KST**. 실제 미래 예약 실행은 아직 관측하지 않았다. GitHub 일정은 지연될 수 있다.
- 월간 결과는 Actions 파일 아티팩트이고 새 월간 어드민 화면이 아니다. 원본 아티팩트 7일, DB 진단 기록 자동 삭제 없음.
- 기존 Google/Bing 일간 성과 크론의 `CRON_SECRET`은 활성화하지 않았다. 공용 키가 예약 발행·영구 삭제까지 켜는 구조는 별도 과제다. 기술 검사 자동화와 성과 동기화를 구분한다.

## 배포 후 자동 검사의 후속 수정

Vercel GitHub Deployment 이벤트가 꺼져 있음을 확인하고 켰다. [실제 이벤트 실행 46432613105](https://github.com/diverkyu/personal-branding/actions/runs/46432613105)은 수신됐지만 기존 job 조건으로 skipped였다.

재현 입력은 `environment = Production – personal-branding-l1sr`, `production_environment = false`, 배포/상태 생성자 및 실행 actor `vercel[bot]`, 배포 SHA `145af1e`다. 기존 구현은 `Production` 문자열과 true 플래그를 모두 요구해 실제 운영 배포를 제외했다.

후속 변경은 CI 이벤트 판정만 수정한다. 먼저 job 조건에서 정확한 운영 환경 이름·성공 상태를 확인해 Preview를 checkout 전에 제외한다. 최신 main을 checkout한 뒤, 의존성 설치·비밀 전달 전에 **설정된 정확한 운영 환경 이름 + Vercel 배포 생성자/상태 생성자/발신자 + 성공 상태 + 최신 main SHA**를 확인한다. 이름 접두어로 Preview/다른 프로젝트를 허용하지 않는다. 이벤트의 배포 URL은 요청 대상으로 사용하지 않는다. 설정이 없거나 판정 불가하면 검사를 건너뛴다.

이 후속 PR을 사람이 병합한 뒤, 해당 운영 배포 이벤트→검사→저장을 실제로 확인해야 **배포 후 자동 검사 완료**로 표시할 수 있다. 현재 주간 정의·수동 검사·자동 저장은 활성화됐으나 배포 후 자동 검사는 이 병합을 기다린다.

공식 근거: [Vercel의 create_deployments 설명](https://github.com/vercel/terraform-provider-vercel/pull/629/files). 이 옵션은 GitHub Deployment 상태 이벤트를 제어하며 Git push의 Vercel 빌드를 끄고 켜는 옵션이 아니다.

## 검증과 남은 일

- 운영 HTTP: 홈/robots/sitemap 200, 사이트맵 16 URL, 홈 noindex 없음, 루트 robots 차단 없음. 비인증 어드민은 로그인으로 307, 진단 API GET/위조 토큰 POST는 401.
- Page Analysis/네이버 저장·조회와 필터는 실제 운영 세션에서 확인했다. 기존 Google/Bing 마지막 성공 시각과 저장 자료가 유지된다.
- 재전송 중복 방지는 dev·자동 테스트로 검증했다. 운영에서 같은 본문의 재전송을 다시 실행하지 않았다.
- 후속 이벤트 가드의 운영 형식 입력·Preview·다른 프로젝트·가짜 생성자·실패/대기 상태·이전 SHA·설정 누락·수동/예약 main 제한 15건을 포함해 **78개 파일 / 717개 테스트 통과**. 타입·린트 통과. 첫 빌드는 Windows 샌드박스 junction 제한으로 실패했으며, 동일 빌드를 승인된 권한 범위에서 재실행해 성공했다. CI는 PR 검증란에 별도로 기록한다.
- security-guidance는 Codex에서 실행하지 않았다. AGENTS §9.4에 따라 직접 점검: 비밀을 받기 전 이벤트 차단, 고정 main/명령/검사 origin, untrusted 값은 env로 전달, 읽기 전용 Actions 권한 유지, 비밀 원문/인증 파일 커밋 없음. 새 앱 의존성·DB 변경·관리자 인증 변경 없음.
- 남은 검증: 후속 PR 병합 후 deployment 이벤트 실제 수집, 첫 주간/월간 예약 실행 관찰. Google/Bing 일간 성과 자동화 및 키워드 제안은 별도 후속 범위다.

중지: repo `SEO_AUTOMATION_ENABLED=false`. 수신까지 중지할 때만 Vercel `SEO_DIAGNOSTICS_ENABLED=false`로 재배포한다. 이미 저장한 자료는 보존한다. 배포 이벤트 문제만 되돌리려면 Vercel의 해당 이벤트 토글을 끈다.
