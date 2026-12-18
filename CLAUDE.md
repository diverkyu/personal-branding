@AGENTS.md

## 보안 점검 플러그인 (요약 — 자세히는 AGENTS §9)

- 작업 시작 시 `security-guidance` 가 켜져 있는지 확인한다. 꺼져 있으면 코드를 고치기 전에 사용자에게 알린다.

  ```bash
  claude plugin list | grep -A3 security-guidance   # Status: ✔ enabled 이어야 한다
  ```

- 경고·검토 결과(고침 / 문제 아님과 근거 / 발견 없음 / 미검증)를 PR "검증"에 적는다.
- 경고를 끄는 환경변수·설정 변경, 경고를 피하려는 코드 모양 바꾸기를 하지 않는다.

## 디자인 플러그인 (요약 — 자세히는 AGENTS §10)

- `frontend-design` 은 새 화면·큰 개편·디자인 점검에만 쓴다. 버그성 화면 수정에는 쓰지 않는다.
- DESIGN-SYSTEM 의 토큰·컴포넌트가 우선이다. 새 색·글꼴·컴포넌트는 시안 → 규강 결정 → DESIGN-SYSTEM 반영 뒤에 쓴다.
- 글꼴은 상업 이용이 명확하고 자체 호스팅 가능한 것만.
- 수정 전후를 390/768/1440 같은 조건으로 캡처해 PR 에 붙인다.

  ```bash
  claude plugin list | grep -A3 frontend-design   # Status: ✔ enabled 이어야 한다
  ```

## 파일 보관 규칙 (클라우드 작업 공통)

이 프로젝트는 claude.ai/code(클라우드)에서 작업한다. 원본은 GitHub 하나뿐이다.

- **GitHub에는** 코드, 설정, 가벼운 텍스트·마크다운(`.md`)만 커밋한다.
- **Google Drive에는** 새로 생기는 무거운 파일을 둔다: 캡처·이미지, 동영상, PDF, 오피스 문서, 압축 파일, 최종 산출물(보고서 등).
  - 위치: Google Drive 커넥터(`lucia.workdrive` 계정) → `Claude-Work/personal-branding/`
  - 문서에서 참조해야 하면 `.md`에 드라이브 링크만 남긴다.
  - 앱이 실제로 쓰는 작은 자산(아이콘, 폰트, `assets/` 등)은 예외로 GitHub에 둔다.
- 1MB가 넘는 파일을 커밋하기 전에는 사용자에게 먼저 묻는다.
- Drive 커넥터를 쓸 수 없으면 무거운 파일을 커밋하지 말고 사용자에게 알린다.
- 비밀번호·API 키·토큰·`.env` 값은 어디에도 커밋하거나 업로드하지 않는다.
- 새 GitHub 저장소는 항상 비공개(private)로 만들고, 저장소를 공개로 바꾸지 않는다.
- 작업은 새 브랜치에서 하고 PR로 올린다. 기본 브랜치 반영(merge)은 사용자가 승인한 뒤에만 한다.
