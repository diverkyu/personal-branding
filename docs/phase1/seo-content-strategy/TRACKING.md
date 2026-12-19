# 진행표와 인수인계

[프로젝트 홈](README.md) · [제품 기획](PRODUCT.md) · [개발 설계](DESIGN.md) · [출처 검토](SOURCES.md) · [결정 기록](DECISIONS.md)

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

## 기존 검증 요약

- **시장 수요 확장** · [P6 출처와 수집](P6-SOURCES.md) · [P7 검색량과 트렌드](P7-TRENDS.md) · [P8 롱테일 추천](P8-LONGTAIL.md) · [다음 개발 채팅 인수인계](P6-P8-HANDOFF.md). [P6-01 초안 PR #128](https://github.com/diverkyu/personal-branding/pull/128)에서 합성 자료를 확인했고, P6-02에서 Google 성공 저장본 조회를 연결하고 개발 관리자 로그인으로 검증했다. [P6-02 개발 DB 검증](P6-SOURCES.md#p6-02-개발-db-검증). 네이버는 [모의 검증](P6-SOURCES.md#p6-03-모의-검증)을 마쳤다. P7-01은 미착수다.

- **P1~P5 통합 개발 검증 완료.** Neon dev에서 후보 등록부터 Story 작성·공개, 성과 비교, 개선 후보 재검토와 월간 요약까지 확인했다. 보류 해제 직후 기획 등록과 수정 발행 직후 성과 기준일 표시를 수정했다. [통합 결과와 캡처](P1-P5-INTEGRATION-VERIFICATION.md)
- **규강의 미리보기 확인 및 운영 전 병합 검증 완료.** 당시 `main` `a1e7268`에서 전체와 단계별 Git 병합을 모의 실행했고 충돌이 없었다. [운영 전 병합·DB·롤백 절차](P1-P5-RELEASE-RUNBOOK.md)
- **P1~P5 운영 반영은 승인 후 P1부터.** P1 [초안 PR #125](https://github.com/diverkyu/personal-branding/pull/125)부터 한 단계씩 진행한다. 운영 DB 적용, `main` 병합과 배포, 운영 자동화는 보류한다.

## 작업 순서

| 작업 | 상태 | 산출물과 완료 증거 | 연결 |
| --- | --- | --- | --- |
| P0-01 현황 대조 | 완료 | [운영 응답과 관리자 저장 자료 대조](P0-01-BASELINE.md). 스케줄 실행 이력과 원본 검색엔진 최신 상태는 미확인 | S1·S2, T1 |
| P0-02 데이터 채택 | 완료 | [실계정 보고서·CSV 및 정책 판정](SOURCES.md). Google 결합 API 신규 호출·장기 저장 조건과 네이버 엑셀 사용 허용은 미확인 | S1, T1·T2 |
| P0-03 사용 흐름 검토 | 시안 완료 | [추천·보류·기획 시연과 상태별 캡처](P0-03-FLOW.md). Chrome 390/768/1440px 동작과 CSS 확인 | S1~S5, T3~T5 |
| P0-04 개발 계획 확정 | 완료 | [구현 계획과 24개 항목 추적표](P0-04-IMPLEMENTATION.md) | [결정 기록](DECISIONS.md) |
| P1 관측과 후보 | 구현·dev 검증 완료 | 기존 GSC 저장본 읽기와 후보·기획 저장. dev에서 마이그레이션 0013과 중복 저장 방지 검증. [PR #125](https://github.com/diverkyu/personal-branding/pull/125) | S1·S4, V01·V02 |
| P2 공백과 추천 | 구현·dev 검증 완료 | 세 화면과 추천 최대 5건, 보류·제외·재검토·기획 편집. [검증 및 개발 브랜치](P2-ADMIN-VERIFICATION.md) | S1~S4, V03·V04 |
| P3 작성 연결 | 구현·dev 검증 완료 | 보홀 기존 Story 본문·수정 초안·상태 보존, AI 신규 Story 동시 요청 8회에 1건, 같은 초안 재열기. [검증 및 개발 브랜치](P3-EDITOR-VERIFICATION.md) | S4·S5 일부, V05·V06 |
| P4 성과와 개선 | 구현·dev 검증 완료 | Google 7·28·90일 비교와 자료 부족 표시, 이전 기획을 연결한 개선 후보 재검토. [검증 및 개발 브랜치](P4-PERFORMANCE-VERIFICATION.md) | S6, T6 |
| P5 반복 작업 | 수동 구현·dev 검증 완료 | 어드민에서 주간 개선 후보 재검토와 지난달 Google 성과 요약을 실행한다. 재실행, 권한, 누락, 기존 행 보존 확인. [검증 및 개발 브랜치](P5-MANUAL-ROUTINES-VERIFICATION.md) | S3·S6, T7 |
| P1~P5 통합 검증 | dev 검증·미리보기 확인 완료 | 개발용 관리자 로그인, 보홀·AI 두 사례의 연속 검증, 후보 액션과 수정 시각 보정. [통합 검증](P1-P5-INTEGRATION-VERIFICATION.md) | S1~S6, T3~T7 |
| 운영 반영 준비 | 병합 모의 검증·절차 정리 완료 | `main`과 개발 코드 충돌 없음. DB 적용과 앱·DB 복구를 구분해 기록했다. [운영 전 절차](P1-P5-RELEASE-RUNBOOK.md) | 운영 승인 대기 |
| P6 외부 수요와 자체 검색어 | P6-01~03 개발 검증 완료, 미병합 | [입력·출처·오류 계약](P6-SOURCES.md). 관리자에서 보홀·AI 검색어 집계, 페이지·사이트 합계 제외, 관측 0과 누락, 동기화 실패 후 성공본 보존을 확인했다. 네이버 모의 검증 완료, 실계정 대조 대기 | S1·S2, T1·T2·T7 |
| P7 검색량과 트렌드 | 설계 완료 · 구현 전 | [단위·기간·합성 시험](P7-TRENDS.md). P6 응답이 필요 | S1·S3, T2·T4 |
| P8 롱테일 제안 | 설계 완료 · 구현 전 | [생성·대조·기존 후보 연결](P8-LONGTAIL.md). P7과 P1~P5 연결 확인 | S1~S4, T3~T5·T7 |

## 운영 반영 순서

- **병합**은 상단 8단계와 운영 전 절차를 따른다. 문서 #124는 별도 검토한다.
- **운영 DB.** P1 병합 직전에 `0013`, P4 병합 직전에 `0014`를 승인된 운영 DB에 적용한다. 각 후보 커밋에서 해당 단계의 적용 이력·해시·스키마를 대조한 뒤 병합한다. 저장소 이력은 13 → 14 → 15개다. 실제 운영 이력은 적용 전 별도로 확인한다.
- **롤백.** 배포에 문제가 생기면 직전 정상 앱 배포로 돌리고 추가된 DB 스키마와 데이터를 보존한다. DB 데이터 손상은 Neon의 복구 가능 시점에서 차이를 확인하고 별도로 승인받아 복구한다. [상황별 절차와 중단 기준](P1-P5-RELEASE-RUNBOOK.md#롤백과-복구)

**1차 구현은 P1~P3을 관통하는 한 번의 실제 작업**이다. 첫 화면에 필요한 조건과 단계별 검증은 [구현 계획](P0-04-IMPLEMENTATION.md)을 따른다.

### P0-01 조사 양식

| 확인일·기준 커밋 | 콘텐츠 유형·공개 근거 | 분야·독자 질문 | 대표 URL·시리즈·기존 답변 | 관측 출처·기간·차원 | 누락·다음 확인 |
| --- | --- | --- | --- | --- | --- |
| 작성 예시 | 목록/상세/비공개 상태 구분 | 미분류 허용 | 공개 주소만 기록 | 실측·문서·미확인 구분 | 보완/연결/신규 판단 전제 |

공개 사이트맵·대표 주소와 CMS 공개 조건을 대조한다. 관리자 접근이 필요한 내용은 승인된 범위에서만 확인한다. 초안 내용, 원본 검색어, 인증 정보, 개인정보는 남기지 않는다.

### P0-04에서 빠뜨리지 않을 24개 항목

| 번호 | 검토할 내용 | 근거를 보완할 곳 |
| --- | --- | --- |
| 01~05 | 사이트·관리자 구조 / 현 SEO 구현 / 사용자 문제 / 원안의 약점 / 추가 개선 기회 | P0-01, 제품 기획, 결정 기록 |
| 06~10 | 기능 범위 / 공식 무료 출처 / 인증·약관·한도·비용 / 수요·경쟁 자료 / 반입 불가 시 대안 | 출처 검토, 제품 기획 |
| 11~15 | 추천 규칙 / 공백·중복 / CMS 연결 / 메뉴·화면안 / DB·서버 계약 | 개발 설계, P0-03 |
| 16~20 | AI와 무료 대안 / 기존 진단 도구와 역할 / 자동화 / MVP 경계 / 단계 순서 | 개발 설계, 진행표 |
| 21~24 | 변경 파일 / 시험과 통과 기준 / 비용·기술 제약·유지보수 / 사용자 결정 | 개발 설계, 출처 검토, 결정 기록 |

## 검증 시나리오

아래는 앞으로 실행할 시험이다. 설계에 적힌 기대 결과를 실제 통과로 기록하지 않는다.

| ID | 상황 | 기대 결과 |
| --- | --- | --- |
| T1 | 미연동, 0, 임계치 미만, 누락, 마지막 성공 이후 장애, 별도 검색어·페이지 표본 | 상태·시각을 구분하고 이전 성공본 유지. 잘못된 조인과 허위 수치 없음 |
| T2 | 중복 파일·같은 기간 재수집·정정·약관 미확인·오염된 입력 | 중복 0건, 정정 근거 유지, 부적합 자료 거절과 이유 표시 |
| T3 | 보홀 교통편 중복, 여행기에서의 연결, 작품 감상과 제작기 분리 | 같은 의도에 새 글을 중복 추천하지 않고 서로 다른 독자 질문은 유지 |
| T4 | 적격 후보 0·2·6건, 같은 입력 재실행, 보류·제외 | 각각 0·2·최대 5건. 동일 규칙의 결과 재현, 제외 사유 유지, 미확인 수치 생성 없음 |
| T5 | 중복 채택, 동시 수정, 기존 본문, 예약 취소, 발행 실패와 성공 | 기획 한 건, 본문 보존, 충돌 안내, 실제 공개 뒤에만 목표와 연결 |
| T6 | 신규·수정·기간 미완료·URL 변경·GA4 미연동 | 같은 조건에서만 비교, 사전 자료 없음과 0 구분, 미확인 전환 유지 |
| T7 | 비관리자 접근, 동시 실행·실패·중단, 회귀 | 읽기·쓰기 차단, 재실행 안전, 기존 SEO·편집·예약 정상, 민감정보 노출 없음 |

구현 PR에서는 저장소 규약에 따라 타입·린트·테스트·빌드, 영향 화면 390/768/1440 검증, 필요한 dev 마이그레이션·복구 검증을 남긴다. 문서 PR은 링크·범위·상호 일치와 해당 원격 검사를 기록한다.

## 작업을 넘길 때

1. 최신 main과 진행 PR에서 같은 작업 ID가 이미 진행 중인지 확인한다. 담당과 PR을 표에 연결하고 동시 변경은 양쪽 근거를 보존한다.
2. 근거와 통과 범위가 있을 때만 완료로 바꾼다. 막힌 항목은 이유와 풀리는 조건을 남긴다. 상태와 맨 위 ‘다음 한 건’을 함께 갱신한다.
3. 제품 결정은 [결정 기록](DECISIONS.md), 실제 운영 확인은 [운영 기록](../../operations/README.md)에 연결한다. 과거 판단이 달라졌다면 이전 근거를 지우지 않는다.

### P1 개발 검증 결과

- **마이그레이션.** 2026-12-13 KST, 기존에 확인된 Neon dev 연결에서 적용 이력 13개와 파일 해시를 대조하고 0013을 적용했다. 이력은 14개이며 재실행해도 그대로였다. 상태 확인은 OK, 기존 콘텐츠·검색 성과·SEO 일지 내용이 적용 전후 일치했다.
- **동시 저장.** 후보 4회 → 1건, 채택 8회 → 1건. 재요청은 기존 기획을 돌려줬고 낡은 저장 및 채택·보류 충돌을 거부했다. 개발 시험 행의 정리를 확인했다.
- **Google 조회.** 해당 사이트의 마지막 성공 저장본에서 같은 페이지 행만 읽도록 구현했다. Dev에는 실제 Google 저장본이 없어 빈 상태를 확인했다. 값이 있는 경우, 명시적 0, 조회 오류 후 성공본 보존은 PGlite 시험 자료로 검증했다.
- **공통 검사.** 타입·린트·빌드와 기존 SEO 관리자 접근 회귀, Vitest 770건이 통과했다. 별도 dev 시험 1건 통과. 기존 Travel 컴포넌트 린트 경고 1건. [PR 검증 기록](https://github.com/diverkyu/personal-branding/pull/125)

| 날짜 KST·작업 | 담당·근거 | 확인 결과와 한계 | 다음 행동 |
| --- | --- | --- | --- |
| 2026-12-13 · 문서 기준선 | 규강 방향 검토 · Codex 정리 · [기준 코드](https://github.com/diverkyu/personal-branding/tree/34bb7b55af46625b47c7d88b20b7b53102f14034) | 요구사항·기술 경계·출처 후보 정리 | P0-01 |
| 2026-12-13 · P0-01 | Codex · [조사 결과](P0-01-BASELINE.md) · [PR #124](https://github.com/diverkyu/personal-branding/pull/124) | 사이트맵 26 URL과 운영 관리자 저장본 확인. 원본 최신 응답·광고 API 사용 조건 미확인 | P0-02 |
| 2026-12-13 · P0-02 | Codex · [출처 검토](SOURCES.md) · [PR #124](https://github.com/diverkyu/personal-branding/pull/124) | Google 원본 UI·CSV 파일 검증, 네이버 검색광고 API 제외·엑셀 보류, 수요 부족 시 흐름 기록 | P0-03 |
| 2026-12-13 · P0-03 | Codex · [시안과 동작 계약](P0-03-FLOW.md) · [PR #124](https://github.com/diverkyu/personal-branding/pull/124) | 두 사례의 채택·보류·등록 및 추천 빈 상태 확인. 실제 편집기 연결·DB 동시성은 후속 검증 | P0-04 |
| 2026-12-13 · P0-04 | Codex · [구현 기준선](P0-04-IMPLEMENTATION.md) · [PR #124](https://github.com/diverkyu/personal-branding/pull/124) | P1~P3 순서·파일·검증 기준 확정. 현재는 문서 작업만 진행 | 구현 지시 후 P1 |
| 2026-12-14 · P1 결과 기록 | Codex · [구현 PR #125](https://github.com/diverkyu/personal-branding/pull/125) | 후보·기획 저장, 저장된 Google 페이지 성과 조회, dev 마이그레이션과 동시 저장 확인 | 지시 후 P2 |
| 2026-12-14 · P2 결과 기록 | Codex · [개발 검증과 캡처](P2-ADMIN-VERIFICATION.md) | 실제 로그인·Neon dev에서 보홀 채택과 AI 제작기 보류·수동 기획, 빈 상태를 확인했다. 시험 자료 정리 완료 | 지시 후 P3 |
| 2026-12-14 · P3 결과 기록 | Codex · [편집기 연결 검증과 캡처](P3-EDITOR-VERIFICATION.md) | 보홀 편집기 연결과 기존 행 보존, AI 초안 동시 요청 8회에서 1건 생성 및 동일 편집기 재열기. 새 마이그레이션 없이 14개 적용 확인, 시험 자료 정리 완료 | 지시 후 P4 |
| 2026-12-14 · P4 결과 기록 | Codex · [성과 비교와 재검토 증거](P4-PERFORMANCE-VERIFICATION.md) | 마이그레이션 0014를 dev에 적용하고 기존 행 보존과 재실행을 확인했다. 브라우저에서 가상 Google 저장본으로 차이·0·자료 부족과 후속 후보 보류·재검토를 확인했다 | 지시 후 P5 |
| 2026-12-14 · P5 결과 기록 | Codex · [수동 실행 검증과 캡처](P5-MANUAL-ROUTINES-VERIFICATION.md) | Neon dev에서 두 실행의 재조회, 명시적 후보 재검토, 지난달 요약의 0·누락·마지막 성공본을 확인했다. 개발 DB 마이그레이션 이력 15개 일치. 시험 자료 정리 완료 | 운영 자동화와 배포 승인 대기 |
| 2026-12-15 · P1~P5 통합 검증 | Codex · [개발 검증과 로컬 미리보기](P1-P5-INTEGRATION-VERIFICATION.md) | 보류 해제 직후 기획 등록과 수정 발행 시각을 수정했다. 후보부터 월간 요약까지 개발 DB에서 다시 검증했다 | 규강의 로컬 미리보기 확인 |
| 2026-12-15 · 운영 반영 준비 | 규강 미리보기 확인 · Codex · [운영 전 절차](P1-P5-RELEASE-RUNBOOK.md) | `main` `a1e7268`에서 계획한 다섯 단계 병합과 최종 트리 일치를 확인했다. 메모리 DB에서 0013·0014와 기존 데이터 보존을 대조했다 | 운영 반영 승인 후 P1 |
| 2026-12-15 · 시장 수요 확장 | 규강 설계 요청 · Codex · [인수인계](P6-P8-HANDOFF.md) | P6~P8 기획과 검증 기준을 기록했다. 실제 API·모델·DB·배포 변경 없음 | 개발 시 P6-01 |
| 2026-12-18 · P6-01 | Codex · [P6-01 초안 PR #128](https://github.com/diverkyu/personal-branding/pull/128) | a8060e9에서 입력 정규화·단위·기간·중복·누락·권한·지연 검증. main a1e7268 기준 npm run check 87개 파일 786건과 빌드 통과. 기존 Travel 경고 1건. P5와 모의 병합 충돌 0건. 실제 외부 연동·운영 변경 없음 | P6-02, P5 통합 기준 재확인 |
| 2026-12-18 · P6-01 합성 검증 보강 | Codex · [검증 커밋](https://github.com/diverkyu/personal-branding/commit/ed73beb0e298fa82d635b79c6804d1793a705c80) | 보홀·AI 두 표본의 0·누락·반복·충돌과 출처 단위를 확인했다. 합성 시험 25건, 전체 789건과 타입·린트·빌드 통과. 기존 Travel 경고 1건. 최신 main 97b8671 기준 P5 모의 병합 충돌 0건 | P6-02 |
| 2026-12-18 · P6-02 | Codex · [P6-02 개발 커밋](https://github.com/diverkyu/personal-branding/commit/823069897828c3cc2a62e5e201de9d84f99953a7) | main 97b8671 + P5 5514ee2 + #128 ed73beb. 전체 815건 통과, DB 전용 1건 생략, 기존 Travel 경고 1건, 빌드 성공. 비로그인 접근 21건 통과. 합성 화면 390·768·1440px에서 선택 유지와 너비 확인. 관리자 권한과 검색어 로그 경로 수동 검토. 운영 변경 없음 | P6-03 모의 검증, 선행 병합 후 P6-02 재검사 |
| 2026-12-18 · P6-02 개발 DB 검증 | Codex · [개발 DB 검증](P6-SOURCES.md#p6-02-개발-db-검증) · [보강 커밋](https://github.com/diverkyu/personal-branding/commit/f19897f5d454227fd367831a45a74a83d94229b5) | 비밀번호·TOTP 로그인 후 보홀 노출 40·클릭 2, AI 노출 17·클릭 3 확인. 페이지·사이트·다른 속성 행 제외. 명시적 0과 자료 없음, 지연·오류와 마지막 성공 자료 확인. 타입·린트·테스트 816건·빌드 통과. 브라우저 회귀 테스트 51건 통과. 시험 자료와 임시 계정 정리 | P5·P6-01 병합 후 최신 main에서 기능 커밋 2개 적용·재검사 |
| 2026-12-18 · P6-03 | Codex · [P6-03 개발 커밋](https://github.com/diverkyu/personal-branding/commit/5e21a6108ed1bb0c689c23f77753749a547fb591) | f19897f 기준 네이버 서버 호출과 관리자 표 연결. 합성 시험 포함 844건 통과, DB 1건 생략, 기존 Travel 경고 1건. 빌드와 비로그인 차단 21건 통과. 실제 조회·운영 반영 없음 | P7-01, 실연동 전 권한·한도 확인 |
| 2026-12-19 · GitHub 인수인계 | Codex · #124·125·128·130~137 | P6-03에서 중단. 기준 SHA와 당시 시험 결과를 정리했다. 운영 변경 없음 | #135 모의 검증 재현 |
| 2026-12-19 · #140 | #124·125·130·132·143·144 | 문서 충돌과 명세 보정, 8단계 모의 통합, 대체 PR 확인 | #138 확인 후 #141 |
