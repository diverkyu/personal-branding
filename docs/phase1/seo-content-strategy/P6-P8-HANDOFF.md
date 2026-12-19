# 다음 개발 채팅 인수인계 · P6~P8

**2026-12-19 · P6-03 네이버 모의 검증 완료, 미병합**. 이 파일은 개발 순서와 인수 기준을 설명한다. 현재 진행 상태와 실제 승인 내역은 [TRACKING](TRACKING.md)이 기준이다. [프로젝트 홈](README.md) · [작업 규약](../../../AGENTS.md) · [결정 기록](DECISIONS.md) · [출처 검토](SOURCES.md)

## 2026-12-19 · #140 검토 기준

**다음 한 건**은 [#138](https://github.com/diverkyu/personal-branding/issues/138)의 운영 크론 등록·호출 이력을 소유자가 읽기 전용으로 확인하고 결과를 남기는 것이다. 결과가 나온 뒤에만 #141을 시작한다. P7·P8은 설계 단계다. 아래 순서는 승인 후의 검토 순서다.

| 순서 | 단계 · 브랜치 | PR · 현재 SHA | 선행 PR | 운영 DB 적용 시점 | 다음 한 건 |
|---|---|---|---|---|---|
| 1/8 | P1 · feat/seo-strategy-p1 | [#125](https://github.com/diverkyu/personal-branding/pull/125) dbdff19 | 없음 | 승인 후 P1 직전 0013 확인 | 복구 가능 시점·적용 이력 확인 |
| 2/8 | P2 · feat/seo-strategy-p2 | [#130](https://github.com/diverkyu/personal-branding/pull/130) ac3bbb8 | [#125](https://github.com/diverkyu/personal-branding/pull/125) | 추가 없음 | 추천·보류 전환 확인 |
| 3/8 | P3 · feat/seo-strategy-p3 | [#131](https://github.com/diverkyu/personal-branding/pull/131) 7c23525 | [#130](https://github.com/diverkyu/personal-branding/pull/130) | 추가 없음 | 초안 중복 확인 |
| 4/8 | P4 · feat/seo-strategy-p4 | [#132](https://github.com/diverkyu/personal-branding/pull/132) 93627ad | [#131](https://github.com/diverkyu/personal-branding/pull/131) | 승인 후 P4 직전 0014 확인 | 후속 기획 참조 확인 |
| 5/8 | P5 · feat/seo-strategy-p5 | [#133](https://github.com/diverkyu/personal-branding/pull/133) 5514ee2 | [#132](https://github.com/diverkyu/personal-branding/pull/132) | 추가 없음 | f44642c와 5514ee2 통합 보정 확인 |
| 6/8 | P6-01 · feat/seo-strategy-p6-01 | [#128](https://github.com/diverkyu/personal-branding/pull/128) ed73beb | [#133](https://github.com/diverkyu/personal-branding/pull/133) | 추가 없음 | 입력과 출처 계약 확인 |
| 7/8 | P6-02 · feat/seo-strategy-p6-02 | [#143](https://github.com/diverkyu/personal-branding/pull/143) 9c94ff3 | [#128](https://github.com/diverkyu/personal-branding/pull/128) | 추가 없음 | Google 실제 저장본 대조 |
| 8/8 | P6-03 · feat/seo-strategy-p6-03 | [#144](https://github.com/diverkyu/personal-branding/pull/144) b95ba96 | [#143](https://github.com/diverkyu/personal-branding/pull/143) | 추가 없음 | 네이버 무료 조건과 콘솔 설정 확인 전 실호출 보류 |

- 12/19 Claude 독립 검증은 기존 5e21a61 타입·린트·빌드와 Vitest 844건 통과, DB 전용 1건 생략, 모의 시험 33건 통과다. 당시 #124~137 원격 검사는 통과했고 public-audit은 건너뛰었다. 브라우저·개발 DB 재시험과 운영 Google·네이버 실호출은 미검증이다.
- Codex는 main 43311f2를 #124에 반영해 장비 문의 변경과 SEO 이력을 보존했다. 신규 8단계 모의 통합 충돌은 0건이다. 5e21a61 대비 CLAUDE.md, 관리자·화면 명세, 서버 설정 예시만 다르다. #143은 816건, #144는 844건 및 각각 빌드 통과, DB 시험 각 1건 생략, 기존 Travel 경고 1건이다.
- [#143](https://github.com/diverkyu/personal-branding/pull/143)은 121efbb에서 4942887·9c94ff3을 적용했다. [#144](https://github.com/diverkyu/personal-branding/pull/144)의 f510fc7은 기존 코드와 같고 b95ba96은 설정 예시만 더했다. #134·135는 닫고 브랜치를 보존했다. 아래 이전 SHA는 당시 검증 근거다.
- 보안 점검(security-guidance)은 수동 검토만 수행했다. 운영 전 Claude Code 플러그인 확인이 필요하다. 운영 DB 실이력은 미확인이다. [운영 전 절차](P1-P5-RELEASE-RUNBOOK.md)와 [운영 진단 기록](https://github.com/diverkyu/personal-branding/pull/137)을 함께 본다.

## 이후 통합을 검토할 때 확인할 것

1. GitHub에서 최신 main과 [문서 PR #124](https://github.com/diverkyu/personal-branding/pull/124), [P1 PR #125](https://github.com/diverkyu/personal-branding/pull/125), 후속 PR의 병합 상태를 본다. 이번 설계 기준은 [main a1e7268](https://github.com/diverkyu/personal-branding/commit/a1e72682768e8471603ae3283e73a37649cb52f7), [P5 통합 코드 5514ee2](https://github.com/diverkyu/personal-branding/tree/5514ee23f0c1dd8d9925644b36460b216967e1d6)다. 문서 브랜치에는 P5 앱이 없다. 브랜치가 삭제돼도 위 커밋과 병합 결과를 대조할 수 있다.
2. [P1~P5 배포 순서](P1-P5-RELEASE-RUNBOOK.md)와 [개발 검증](P1-P5-INTEGRATION-VERIFICATION.md)을 확인한다. P2의 보류 해제 수정과 P4의 수정 시각 보정을 포함해야 한다. 기존 0013·0014를 재작성하거나 예상 번호로 다음 마이그레이션을 만들지 않는다. P6~P8 첫 설계는 스키마 변경이 없다.
3. 위 8단계의 최신 SHA를 확인한다. 닫힌 PR의 커밋을 다시 가져오지 않는다.
   - 관리자 `/admin/seo-strategy?view=research`에서 저장된 Google 검색어를 최대 5개 표현으로 조회한다. 최근 7·28·90일 중 노출 상위 30개를 표시한다. 분야는 기획용이다. Neon 개발 DB의 합성 저장본으로 보홀·AI 지표, 저장된 0과 자료 부족, 동기화 시도·성공 시각, 지연·인증 오류까지 확인했다. 실제 운영 자료 대조는 남아 있다. [검증 결과](P6-SOURCES.md#p6-02-개발-db-검증)
   - [P6-03 실연동 조건](P6-SOURCES.md#p6-03-모의-검증)을 먼저 확인한다. 실제 조회와 파생 계산은 보류한다.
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

> #142와 #138의 최신 댓글을 확인하고 결과가 있으면 #141 범위만 검토한다. #143·144가 현재 P6 검토 대상이다. 운영 실행이나 새 단계 개발은 하지 않는다.
