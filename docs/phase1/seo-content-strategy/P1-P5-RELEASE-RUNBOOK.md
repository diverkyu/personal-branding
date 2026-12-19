# P1~P5 운영 전 병합·DB 적용·롤백 절차

[진행표](TRACKING.md) · [개발 통합 검증](P1-P5-INTEGRATION-VERIFICATION.md)

2026-12-15 KST. 규강이 개발 미리보기를 확인했다. 이번 작업의 범위는 Git 병합 검증과 절차 문서화다. 운영 DB 적용, `main` 병합, 운영 배포와 자동화는 승인 대기 상태다.

## 병합 검증 결과

- GitHub 최신 `main` `a1e7268`과 개발 최종 `5514ee2`를 로컬 Git에서 합쳐 충돌 0건을 확인했다. 이전 개발 기준 `34bb7b5` 이후 `main` 변경은 Travel 공개 기록과 관련 문서였다. 앱과 마이그레이션 파일의 중복 변경은 0건이었다. [main 기준](https://github.com/diverkyu/personal-branding/commit/a1e72682768e8471603ae3283e73a37649cb52f7) · [개발 기준](https://github.com/diverkyu/personal-branding/commit/5514ee23f0c1dd8d9925644b36460b216967e1d6)
- 아래 순서로 두 수정 커밋을 앞당겨 적용한 병합도 충돌 0건이었다. 최종 Git 트리가 전체 병합의 트리 `f489851421c86ab0652fdc25aef737c0eb43b9ec`와 일치했다. 문서 PR도 같은 `main` 기준으로 충돌이 없었다. 개발 헤드의 두 Vercel 검사도 성공 상태였다. [문서 PR #124](https://github.com/diverkyu/personal-branding/pull/124)
- 최신 `main`의 마이그레이션 목록 13개가 개발 목록의 첫 13개와 일치했다. 메모리 PostgreSQL에서 `0012`까지 적용한 뒤 `0013`과 `0014`를 순서대로 적용해 13 → 14 → 15개를 확인했다. 재실행 후 15개가 유지됐다. 기존 콘텐츠·기획 행과 새 연결값을 대조했고, `0014` 적용 후에도 P1의 기존 컬럼만 지정한 INSERT가 동작했다. 실제 운영 DB 이력과 복구 가능한 시점은 승인 후 확인할 항목이다.

## PR 병합 순서 · 2026-12-19 갱신

[진행표의 8단계](TRACKING.md)를 따른다. #125 → #130 → #131 → #132 → #133 → #128 → #143 → #144 순이다. 앞 단계가 승인되어 merge commit 방식으로 main에 반영되면 다음 PR의 base만 main으로 바꾼다. 이미 main이면 그대로 둔다. 매번 실제 변경 파일과 선행 커밋 포함 여부, 새 head의 필수 검사와 승인을 다시 확인한다. rebase·강제 푸시·중복 cherry-pick은 하지 않는다.

#130~133의 최초 base는 직전 단계다. #143은 P5와 P6-01을 이미 포함한다. #144는 #143을 기준으로 한다. P2 보류 해제와 P4 시각 보정은 현재 P5에 있으므로 그 전 단계의 개별 공개 위험을 승인 전에 검토한다. 과거 앞당겨 적용한 모의 병합과 현재 이력을 혼동하지 않는다. 닫힌 #134·135는 보존용이다. 문서 #124는 별도 검토한다.

P1 직전 0013과 P4 직전 0014의 실제 이력과 복구 가능 시점을 승인 후 확인한다. 운영 DB와 배포는 미실행이다.

## 운영 DB 마이그레이션

| 시점 | 적용 대상 | 이번 변경과 통과 기준 |
| --- | --- | --- |
| P1 PR 병합 전 | `0013_little_captain_marvel` | 후보·기획 테이블과 중복 방지 제약, 외래키, 조회 인덱스를 추가한다. 예상 이력 13 → 14개. [0013 SQL](https://github.com/diverkyu/personal-branding/blob/9b68ff58598d3c93c5fd451f088b68cbce0da13a/app/drizzle/0013_little_captain_marvel.sql) |
| P4 PR 병합 전 | `0014_seo_strategy_followup` | 후보에 nullable `follow_up_plan_id`와 `ON DELETE SET NULL` 외래키를 추가한다. 예상 이력 14 → 15개. [0014 SQL](https://github.com/diverkyu/personal-branding/blob/5514ee23f0c1dd8d9925644b36460b216967e1d6/app/drizzle/0014_seo_strategy_followup.sql) |

1. **대상과 복구 지점을 확인한다.** 운영 적용 승인을 받은 뒤 Vercel의 실제 운영 프로젝트·도메인·정상 배포 ID와 Neon 프로젝트·`production` 브랜치 및 데이터베이스를 대조한다. 이전 정상 배포가 롤백 대상으로 남아 있는지 확인한다. Neon의 보존 기간 안에 적용 직전 복구 시각을 확보하고, 계정에서 지원되는 방식으로 별도의 복구 지점을 확인한다. 적용 단계, PR SHA, 배포 ID, 브랜치 이름, UTC 복구 시각을 기록한다. [Neon Instant Restore](https://neon.com/docs/postgres/backup-restore/branch-restore) · [Vercel 롤백 대상](https://vercel.com/docs/instant-rollback#eligible-deployments)
2. **단계에 맞는 체크아웃과 연결을 사용한다.** 승인된 PR의 SHA를 별도 작업 폴더에서 체크아웃하고 `app/`에서 실행한다. 로컬·Preview용 `dev`와 운영 `production` 연결을 구별한다. 운영 연결값은 이 작업 전용 임시 `.env.local`에만 두고, 실행 환경에 상속된 `DATABASE_URL`이 임시 파일을 덮어쓰는지 확인한다. 연결 문자열은 출력 없이 대조하고 작업 뒤 임시 파일을 제거한다. [인프라 배포 전 점검](../INFRASTRUCTURE.md#105-배포-전-마이그레이션-점검-0430)
3. **적용 전 이력을 읽는다.** `npm run db:status`와 읽기 전용 SQL로 `drizzle.__drizzle_migrations`의 `created_at`·`hash`를 해당 PR의 저널 및 SQL과 대조한다. 실행할 마이그레이션은 해당 단계의 한 건으로 확인한다. 이력이 이미 일치하면 적용을 건너뛴다. 예기치 않은 이력·이름 충돌·스키마 차이 또는 해결되지 않은 해시 차이가 있으면 중단한다. 해시 차이는 실제 SQL 변경과 파일 개행을 대조한다. [Drizzle Kit 이력과 적용 방식](https://orm.drizzle.team/docs/drizzle-kit-migrate)
4. **한 단계씩 적용하고 확인한다.** 같은 체크아웃에서 `npm run db:migrate`를 실행한 뒤 `npm run db:status`의 OK, 예상 적용 건수와 해시, 실제 테이블·제약을 확인한다. `0013`은 후보·기획 테이블과 질문·기획 중복 방지 제약을, `0014`는 새 컬럼의 null 허용과 외래키의 삭제 동작을 대조한다. DB 연결·스키마·조회에 이상이 있으면 병합을 멈추고 실패 상태를 조사한다. 적용한 이력과 원본 SQL은 보존한다.
5. **승인한 앱을 배포하고 검증한다.** DB와 Preview 검증이 끝난 동일 PR 헤드로 병합한다. 실제 도메인, 배포 SHA, 공개 Story와 관리자 로그인, 기존 SEO 현황, 해당 단계의 화면, 오류 로그를 확인한다. 실데이터 쓰기 시험·외부 검색 제출은 개발 환경이나 별도 승인 범위에서 진행한다. P5는 수동 실행만 포함하며, 기존 크론과 SEO 워크플로 파일 변경은 없다.

## 롤백과 복구

| 상황 | 순서 |
| --- | --- |
| DB 적용 실패, 앱 배포 전 | 병합을 중단하고 기존 앱 배포를 유지한다. 적용 이력·실제 테이블 및 제약·오류를 읽어 성공 구간과 실패 구간을 확인한다. 원인과 재실행 안전성을 확인한 뒤 승인된 같은 단계에서 재시도한다. 이력과 스키마가 서로 어긋나면 복구 지점에서 차이를 재현한 뒤 복구 경로를 결정한다. |
| 앱 배포 회귀, DB와 데이터는 정상 | 추가 테이블·컬럼과 새 데이터를 보존한다. Vercel에서 직전 정상 운영 배포를 선택해 Instant Rollback을 진행하고 도메인·관리자·DB 연결·기존 크론 구성을 확인한다. Hobby는 직전 정상 후보의 가용성을 확인하고 Pro·Enterprise도 실제 복귀 가능 목록을 대조한다. 이전 빌드 설정이 복원될 수 있고, 롤백 뒤에는 운영 도메인 자동 할당이 중지되므로 복구 완료 뒤 승인된 배포를 명시적으로 승격한다. [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback) |
| 운영 DB에 데이터 손상 확인 | 추가 앱 반영과 손상 경로의 쓰기를 멈추고, 현재 상태를 복구 직전 사본으로 확보한다. 보존 기간 안의 시각·LSN을 Neon의 읽기 전용 Time Travel로 확인하고, 복구용 브랜치에서 필요한 행과 이후 정상 문의·콘텐츠 변경을 대조한다. 행 단위 복구를 먼저 검토한다. 전체 복원은 데이터 범위·정상 쓰기 재반영 계획에 별도 승인을 받은 뒤 시행한다. 전체 복원은 선택 브랜치의 모든 DB를 해당 시점으로 되돌리며 연결이 잠시 끊길 수 있다. 루트에서 다른 브랜치의 데이터를 직접 복구할 때의 브랜치 유형 변경도 사전에 확인한다. [Neon Instant Restore](https://neon.com/docs/postgres/backup-restore/branch-restore) |

운영 앱을 이전 버전으로 돌릴 때 `0013`·`0014`는 유지한다. 다운 마이그레이션이나 이력 삭제로 복구를 시도하면 후속 후보·기획 데이터와 복원 근거가 사라질 수 있다. Vercel 도메인 복귀 뒤에도 Git의 `main`에는 병합 이력이 남는다. 수정 또는 되돌림 PR을 최신 `main`에서 검증해 배포 코드와 다시 맞춘다. 여러 단계를 되돌릴 때는 의존 관계의 역순으로 검토한다. 정상화 후 다음 단계 전에 도메인·배포 SHA·DB 이력·핵심 조회의 결과를 진행표에 남긴다.
