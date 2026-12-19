# 다음 개발 채팅 인수인계 · P6~P8

**2026-12-19 · P6-03 네이버 모의 검증 완료, 미병합**. 이 파일은 개발 순서와 인수 기준을 설명한다. 현재 진행 상태와 실제 승인 내역은 [TRACKING](TRACKING.md)이 기준이다. [프로젝트 홈](README.md) · [작업 규약](../../../AGENTS.md) · [결정 기록](DECISIONS.md) · [출처 검토](SOURCES.md)

## 2026-12-19 루시아 인수인계

**중단 지점은 P6-03 모의 검증 완료다.** 기준 main은 `43311f2`, 문서 갱신 전 #124는 `282d378`이다. 아래 SHA는 마지막 기능 또는 당시 설계본을 가리킨다. 현재 코드가 운영에 반영됐다는 의미는 아니다.

**다음 한 건**은 [#135](https://github.com/diverkyu/personal-branding/pull/135)의 검증용 통합본 `5e21a61`에서 [P6-03 모의 검증](P6-SOURCES.md#p6-03-모의-검증)을 독립 재현하는 것이다. 외부 키 없이 app 폴더에서 `npm run test -- src/data/seo/research/naver.test.ts "src/app/admin/(console)/seo-strategy/actions.test.ts"`를 실행해 그룹 순서·0과 누락·인증·호출 제한을 확인한다. P7-01은 검토 후 별도 개발 요청으로 남긴다.

| 단계 | GitHub 브랜치 | 작업 기준 → 결과 | PR | 당시 검증 및 대기 사항 |
|---|---|---|---|---|
| P0 | `docs/seo-content-strategy` | `34bb7b5` → `91a2c59` | [#124](https://github.com/diverkyu/personal-branding/pull/124) | 기준선 afd899e, 출처 953a840, 화면 005fcea, 구현 계획 91a2c59 검토 완료. 외부 자료 사용 조건 일부 미확인 |
| P1 | `feat/seo-strategy-p1` | `34bb7b5` → `9b68ff5` | [#125](https://github.com/diverkyu/personal-branding/pull/125) | 770건 통과. 개발 DB 0013·중복 방지 통과. 운영 대기 |
| P2 | `feat/seo-strategy-p2` | `9b68ff5` → `2fc61ce` | [#130](https://github.com/diverkyu/personal-branding/pull/130) | 775건·브라우저 39건 통과. 보류 해제 후속 보정은 P5 f44642c |
| P3 | `feat/seo-strategy-p3` | `2fc61ce` → `7c23525` | [#131](https://github.com/diverkyu/personal-branding/pull/131) | 778건·브라우저 39건 통과. 동시 요청 8회에 Story 초안 1건 |
| P4 | `feat/seo-strategy-p4` | `7c23525` → `49e2426` | [#132](https://github.com/diverkyu/personal-branding/pull/132) | 782건·브라우저 42건 통과. 실제 Google 대조 미검증. 수정 시각 보정은 P5 5514ee2 |
| P5 | `feat/seo-strategy-p5` | `49e2426` → `5514ee2` | [#133](https://github.com/diverkyu/personal-branding/pull/133) | 수동 점검 9fb1fc1 및 보정 2건. 785건·브라우저 48건, 별도 통합 120건 통과. 자동화 보류 |
| P6-01 | `feat/seo-strategy-p6-01` | `a1e7268` → `ed73beb` | [#128](https://github.com/diverkyu/personal-branding/pull/128) | a8060e9, a0f619a 및 당시 main 97b8671 통합. 합성 25건·전체 789건 통과 |
| P6-02 | `dev/seo-research-p602` | `93da836` → `f19897f` | [#134](https://github.com/diverkyu/personal-branding/pull/134) | 8230698 및 f19897f. 개발 DB 합성 조회, 816건·브라우저 51건 통과. 운영 저장본 미검증 |
| P6-03 | `dev/seo-research-p603` | `f19897f` → `5e21a61` | [#135](https://github.com/diverkyu/personal-branding/pull/135) | 모의 응답 포함 844건·비로그인 21건·빌드 통과. DB 전용 1건 생략. 실호출·비용·권한 미검증 |
| P7 | `docs/seo-content-strategy` | `60bfdc0` → `282d378` | [#124](https://github.com/diverkyu/personal-branding/pull/124) | 설계 문서만 있음. P7-01 미착수, 구현·검증 대기 |
| P8 | `docs/seo-content-strategy` | `60bfdc0` → `282d378` | [#124](https://github.com/diverkyu/personal-branding/pull/124) | 설계 문서만 있음. 구현·검증 대기 |

- #130~133은 직전 단계 대비 검토용 초안이다. #134의 비교 대상은 P5지만 작업 기준 93da836에는 97b8671·5514ee2·#128도 들어 있다. [P6-02 변경만 보기](https://github.com/diverkyu/personal-branding/compare/93da836...f19897f). #135는 #134 대비 변경만 담는다. 검증용 브랜치 전체를 main에 병합하지 않는다.
- 이번에는 SHA·파일·문서와 기존 검증 기록만 대조했다. 앱 재시험·운영 검증은 하지 않았다. 당시 실패했던 P6-02 시차 표본과 P6-03 줄바꿈 표본은 수정 후 통과했다. 기존 Travel 린트 경고가 남아 있다. security-guidance 플러그인은 미실행이다. GitHub 검사 상태는 각 PR의 Checks에서 별도로 확인한다.
- #124 CHANGELOG 충돌 해결, 단계별 재정리, 운영 DB 0013·0014 적용, 병합·배포·자동화는 모두 보류했다. 운영 동기화와 색인 자료는 [#137](https://github.com/diverkyu/personal-branding/pull/137)을 참조한다. [#136](https://github.com/diverkyu/personal-branding/pull/136)은 11월 당시 기록이다.

## 이후 통합을 검토할 때 확인할 것

1. GitHub에서 최신 main과 [문서 PR #124](https://github.com/diverkyu/personal-branding/pull/124), [P1 PR #125](https://github.com/diverkyu/personal-branding/pull/125), 후속 PR의 병합 상태를 본다. 이번 설계 기준은 [main a1e7268](https://github.com/diverkyu/personal-branding/commit/a1e72682768e8471603ae3283e73a37649cb52f7), [P5 통합 코드 5514ee2](https://github.com/diverkyu/personal-branding/tree/5514ee23f0c1dd8d9925644b36460b216967e1d6)다. 문서 브랜치에는 P5 앱이 없다. 브랜치가 삭제돼도 위 커밋과 병합 결과를 대조할 수 있다.
2. [P1~P5 배포 순서](P1-P5-RELEASE-RUNBOOK.md)와 [개발 검증](P1-P5-INTEGRATION-VERIFICATION.md)을 확인한다. P2의 보류 해제 수정과 P4의 수정 시각 보정을 포함해야 한다. 기존 0013·0014를 재작성하거나 예상 번호로 다음 마이그레이션을 만들지 않는다. P6~P8 첫 설계는 스키마 변경이 없다.
3. [P6-01 초안 PR #128](https://github.com/diverkyu/personal-branding/pull/128)과 P6-02 [화면 연결](https://github.com/diverkyu/personal-branding/commit/823069897828c3cc2a62e5e201de9d84f99953a7) · [자료 범위와 동기화 상태 보강](https://github.com/diverkyu/personal-branding/commit/f19897f5d454227fd367831a45a74a83d94229b5)을 확인한다. `dev/seo-research-p602`는 선행 작업을 포함한 검증용 브랜치다. P5와 P6-01 병합 후 최신 `main`에서 두 P6-02 커밋을 위 순서로 적용하고 다시 검증한다.
   - 관리자 `/admin/seo-strategy?view=research`에서 저장된 Google 검색어를 최대 5개 표현으로 조회한다. 최근 7·28·90일 중 노출 상위 30개를 표시한다. 분야는 기획용이다. Neon 개발 DB의 합성 저장본으로 보홀·AI 지표, 저장된 0과 자료 부족, 동기화 시도·성공 시각, 지연·인증 오류까지 확인했다. 실제 운영 자료 대조는 남아 있다. [검증 결과](P6-SOURCES.md#p6-02-개발-db-검증)
   - P6-02 두 커밋 적용 후 [P6-03 개발 커밋](https://github.com/diverkyu/personal-branding/commit/5e21a6108ed1bb0c689c23f77753749a547fb591)만 적용해 검증한다. dev/seo-research-p603 전체를 병합하지 않는다. [모의 검증 및 실연동 조건](P6-SOURCES.md#p6-03-모의-검증)을 확인한다. 개발 재개 시 첫 단계는 **P7-01**이다. 네이버 실제 호출·파생 계산은 기본 꺼짐을 유지한다.
4. 실제 자료를 쓰기 전에 Google·Bing의 마지막 시도와 성공, 관측 최종일, 오류와 잘림을 다시 확인한다. 12/15 오전 운영 점검에서 양쪽 마지막 시도는 12/7 KST였다. 주간 GitHub 진단이 성공해도 일간 성과 동기화는 별개다. 지연 사례를 시험에 넣고 최신성 문제가 남으면 연동 성공으로 기록하지 않는다. 크론 복구를 P6의 부수 효과로 처리하지 않는다.

## 구현할 순서와 완료 증거

| 작업 | 작업 단위 | 다음 단계로 넘어갈 증거 |
|---|---|---|
| [P6-01](P6-SOURCES.md) | 입력·출처 타입과 외부 키 없는 합성 표본. 운영자 질문·GSC·네이버 단일 응답 예시 | 단위·기간·누락·중복·사용 권한별 계약 시험. 외부 호출 0회 |
| P6-02 | 기존 Google 성공본에서 query만 별도 조회. 기존 관리자에 리서치 화면과 출처 상태 추가 | 날짜별 합계/검색어/페이지 이중 계산 없음. 자체 관측만으로 동작, 기존 5개 화면 회귀 없음 |
| P6-03 | 네이버 어댑터를 모의 응답으로 검증. 실제 허용 범위가 확인된 기능만 켠다 | 같은 요청의 그룹 대조·오류·제한·비밀값 미출력. 실연동이 없으면 모의 검증으로 표시 |
| [P7-01~03](P7-TRENDS.md) | 단위별 카드, 28일 비교, 2개 연도 계절성, 같은 조건의 수요 정렬 | 예시 숫자 재현, 누락·0·다른 응답 간 비교 방지. 기존 P4/P5 계산 변화 없음 |
| [P8-01](P8-LONGTAIL.md) | 관측 표현·규칙 기반 질문·AI 계약 분리, 선택한 표현만 재조회 | 대표어 수치 전이 0건, 모델 오류·미연결에서도 수동 검토 가능 |
| P8-02~03 | 기존 공개 글·기획 대조, 관리자 확인 후 P1 등록 폼으로 전달 | 아래 두 시나리오, 동시 요청, 보류·제외 유지, 권한 확인. 자동 채택·자동 발행 0건 |

### 기존 코드에서 읽을 곳

모든 경로는 P5 커밋의 `app/src/` 기준이다. main에서 이름이 바뀌면 같은 책임의 함수를 찾아 대조한다.

| 파일 | 유지할 동작 |
|---|---|
| `data/seo/providers.ts`, `data/seo/strategy.ts` | 기존 date/query/page 분리와 최신 성공 scope. readStrategyGoogleSnapshot의 페이지 결과를 보존한다 |
| `data/seo/strategyWorkspace.ts`, `seo/strategy/model.ts` | 공개 대상 판정, cleanStrategyCandidate, 같은 분야·질문의 유일성, 기존 두 출처와 세 행동 |
| `seo/strategy/view.ts`, `app/admin/(console)/seo-strategy/` | 기존 view 기본값·URL·분야 필터, canRecommend와 recommendations의 정렬·5건 제한, 기존 서버 액션과 감사 기록 |
| `seo/strategy/performance.ts`, `seo/strategy/routines.ts` | 발행·수정 기준 7/28/90일과 주간·월간 수동 점검. 시장 추세의 28일 계산과 분리 |

## 개발 검증과 복구

- **보홀**. 합성 query에 ‘보홀 공항 이동’을 넣고 같은 날 관련 없는 페이지를 넣는다. 유입 연결을 만들지 않아야 한다. ‘밤 도착’ 가설을 선택해 지수 비교 후 교통편 글의 빠진 답을 사람이 확인한다. 기존 글 보완으로 저장하고 검토하면 P2에 한 번만 뜬다. 편집기를 다시 열어도 기존 본문을 유지한다.
- **AI 영상**. 시장값이 없고 작품만 있는 경우 제작 질문을 가설로 보여준다. 수동 기획을 거쳐 Story 초안 하나만 만든다. P4에서 자료 부족을 보여주고 P5를 다시 실행해도 연구 후보가 추가되지 않아야 한다.
- **검사**. app에서 `npm run check`와 `npm run test:e2e -- tests/e2e/seo-strategy.spec.ts`를 기본으로 한다. 새 시험을 해당 명세 또는 별도 파일에 추가하고 실행 명령과 결과를 기록한다. dev 전용 DB 시험의 실제 실행·건너뜀을 구별한다. 관리자 390/768/1440px, 키보드, 긴 한글, 빈 결과, 응답 순서 역전, 이탈 후 초기화도 확인한다.
- **복구**. 외부 수집과 생성기를 독립적으로 비활성화하고, 연구 화면을 숨기면 기존 5개 화면으로 돌아간다. 이미 사람이 저장한 P1 후보와 기획은 보존한다. 이전 앱 버전에서도 읽히는지 시험한다.
- **완료 기록**. 작업 ID, 기준 SHA/PR, 실제·합성 출처 구분, 검사와 실패 원인, 캡처, 남은 결정, 다음 시작점을 [진행표](TRACKING.md)에 적는다. 인증 값·검색 원문·관리자 개인 정보는 남기지 않는다.

## 다음 채팅에 전달할 문장

> diverkyu/personal-branding에서 #124의 최신 진행표를 확인한 뒤 #135의 5e21a61에서 네이버 모의 시험만 재현해 줘. 기존 통과 기록과 새로 확인한 결과를 구분해 줘. 실호출·새 개발·병합·배포는 하지 마.
