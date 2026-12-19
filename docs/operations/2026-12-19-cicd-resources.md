# 빌드와 SEO 진단 자원 점검 · 2026-12-19

[총괄 #142](https://github.com/diverkyu/personal-branding/issues/142) · [조사 요청 #139](https://github.com/diverkyu/personal-branding/issues/139) · [검토용 초안 #145](https://github.com/diverkyu/personal-branding/pull/145)

## 프로젝트와 소유자 확인

| 항목 | personal-branding-l1sr | personal-branding |
|---|---|---|
| 역할 | 운영, 유지 | 비운영으로 기록됨, 연결 해제 대상 |
| Git | 같은 커밋에서 Preview 상태 발생, main 운영 배포 | 같은 커밋에서 별도 빌드 상태 발생, main 연결도 확인 필요 |
| 도메인 | www.diverkyu.com 운영. 루트 리디렉션과 설정 재확인 | 루트와 www 모두 미지정인지 확인 전 해제 금지 |
| 루트·크론 | app 기준 설정에 seo·publish·cleanup 세 개. 등록·활성·응답은 #138 대기 | Root Directory, 세 경로 등록과 실행 대상 DB 확인 대기 |
| 환경변수 | 아래 이름의 Production 범위와 누락 여부 확인 | 아래 이름과 용도만 대조. 운영 리소스 참조 여부를 소유자가 확인 |

확인할 이름은 DATABASE_URL, CRON_SECRET, SEO_GOOGLE_PROPERTY, SEO_GOOGLE_CLIENT_ID, SEO_GOOGLE_CLIENT_SECRET, SEO_GOOGLE_REFRESH_TOKEN, SEO_BING_SITE_URL, SEO_BING_API_KEY, SEO_DIAGNOSTICS_TOKEN, SITE_URL이다. 키 이름만으로 두 프로젝트의 DB가 같은지 판단할 수 없다. 값은 기록하지 않는다.

1. 저장소 추적 파일에서 비운영 기본 도메인을 찾은 결과는 0건이었다(43311f2). 외부 서비스 참조는 별도 확인한다. GitHub 필수 상태 검사 조회는 404로, 필수 여부를 확정하지 못했다. 소유자가 Rulesets와 브랜치 보호를 확인한다. 필수 검사라면 먼저 대체 방안을 승인받고 해제를 보류한다.
2. 위 확인이 끝나면 소유자가 **personal-branding** 이름을 두 번 확인한 뒤 Settings → Git → Disconnect만 진행한다. 운영 프로젝트는 유지한다. 다음 커밋에서 비운영 상태 검사만 사라지는지 확인한다. 문제 시 같은 저장소로 다시 연결한다.
3. 1~2주 관찰 후 환경변수 이름 목록을 보존하고 삭제 여부를 별도로 결정한다. 이번에는 해제·삭제·요금제 변경을 실행하지 않았다. 개인 비상업 운영 중 Hobby 유지, 상업화 전 다시 검토한다.

## GitHub 사용량

GitHub API의 2026-12-01~19 UTC 생성분 중 초안 변경을 올리기 전 조회한 136건이다. 실행 시작부터 마지막 갱신까지의 초를 합산했다. 취소·건너뜀과 대기가 포함될 수 있어 청구 분과 다르다. 새 PR 검사·이후 실행은 제외했다.

| 워크플로 | 이벤트 | 실행 | 성공 | 실패 | 취소 | 생략 | 경과 합계 |
|---|---|---:|---:|---:|---:|---:|---:|
| Lighthouse | pull_request | 27 | 26 | 0 | 1 | 0 | 114분 20초 |
| Lighthouse | push | 16 | 16 | 0 | 0 | 0 | 68분 59초 |
| 공개 진단 | deployment_status | 90 | 15 | 13 | 1 | 61 | 75분 59초 |
| 공개 진단 | schedule | 3 | 3 | 0 | 0 | 0 | 8분 1초 |

GitHub 배포 기록상 11/30~12/18 UTC 운영 프로젝트는 Production 39건, Preview 77건이다. 확인한 커밋들에 Vercel 상태가 2개씩 생겼다. 상태 두 개가 모두 유료 빌드였다고 계산하지 않았다.

### 최근 실패 2건

12/10 UTC [48571513933](https://github.com/diverkyu/personal-branding/actions/runs/48571513933)은 수집 명령 후 약 1.4초, [48570769297](https://github.com/diverkyu/personal-branding/actions/runs/48570769297)은 약 2초 만에 종료됐다. 두 건 모두 배포 이벤트 필터 통과 후 수집·저장 단계에서 일반 실패 메시지와 종료 코드 1이 나왔다. 업로드 단계에도 파일이 없었다.

[실행 코드](../../app/scripts/seo-scheduled.mjs)는 시작 요청이 running으로 승인된 직후 빈 진단 파일부터 만든다. 두 건은 초기 수신 요청·응답 검증 또는 파일 초기화 구간 실패로 분류한다. 토큰 오류·응답 상태·중복 실행 여부는 로그에 없어 특정할 수 없다. 5xx 재시도의 대기 합계 3초보다 짧았다. 나머지 11건에 같은 원인을 적용하지 않는다. 재현된 코드 결함은 없어 수신기를 수정하지 않았다. 다음 확인은 해당 시각 수신기 로그 대조다. #138의 검색 성과 크론과는 별개다.

## 초안 동작과 검증

- 첫 Preview [a1d842b](https://github.com/diverkyu/personal-branding/commit/a1d842b)와 app 시험 파일 변경 [f9d24ab](https://github.com/diverkyu/personal-branding/commit/f9d24ab)에서 두 프로젝트 모두 빌드 성공을 확인했다. 두 커밋 모두 초안 Lighthouse는 생략됐다. 이후 문서만 변경한 커밋의 실제 결과는 [#145 검증](https://github.com/diverkyu/personal-branding/pull/145)에 기록한다.

- [Vercel 이전 성공 SHA](https://vercel.com/docs/environment-variables/system-environment-variables#vercel_git_previous_sha)를 [ignoreCommand](https://vercel.com/docs/project-configuration/vercel-json#ignorecommand)에서 비교한다. 같은 브랜치의 마지막 성공 배포 이후 app 전체가 동일해야만 0으로 건너뛴다. 첫 배포·유효하지 않은 SHA·얕은 이력·Git 오류·앱 변경은 1로 빌드한다. 루트가 app인지, 시스템 변수가 노출되는지는 소유자 확인이 필요하다.
- [로컬 시험](../../app/scripts/vercel-ignore.test.mjs)은 일곱 판정을 확인했다. 바로 앞 커밋이 문서여도 마지막 성공 이후 앱 변경이 남으면 빌드한다. 취소·실패 후 누락을 방지한다.
- Lighthouse는 초안에서 생략하고 준비 완료 전환, 이후 변경·재개, main push와 수동 실행에서 유지한다. 저장소 변수 SEO_LHCI_DISABLED가 true이면 기존대로 모두 생략한다. 스위치와 필수 검사는 변경하지 않았다.
- 운영 성공 배포가 줄면 해당 배포에 따른 실제 공개 진단 기회도 감소한다. 생략 상태 이벤트 자체는 남을 수 있다. 운영에 반영하지 않아 절감 실측은 대기다. 주간·월간 예약은 유지한다.

## 품질 게이트 결정 요청

초안 브랜치의 Windows 로컬 1회 측정에서 설치 18.6초, 타입 5.3초, 린트 6.7초, Vitest 11.2초(765건 통과)였다. 기존 Travel 경고 한 건이 있다. 아래는 같은 시간으로 가정한 추가 작업량이며 GitHub 실제 러너의 캐시·시작 시간·과금 반올림은 제외했다.

| 선택 | 준비 완료 PR 실행 1회당 추가 | 같은 조건 10회 | 고려 사항 |
|---|---:|---:|---|
| 현재 유지 | 0초 | 0분 | 로컬 검사만 기록 |
| Lighthouse와 같은 job에서 설치 재사용 | 약 23초 | 약 3.9분 | npm 캐시와 기존 설치 재사용. 준비 완료 PR에서만 실행. Lighthouse 중지 시 영향 고려 |
| 독립 job | 약 42초 | 약 7분 | 별도 상태와 병렬 실행 가능. 캐시 사용 시에도 설치 중복 |

권장안은 같은 job에서 설치를 재사용하고 기존 test:seo-tools와 겹치는 항목을 한 번만 실행하는 방식이다. 별도 필수 상태가 필요하면 독립 job을 우선 검토한다. 이번 PR에는 품질 게이트를 추가하지 않았다.
