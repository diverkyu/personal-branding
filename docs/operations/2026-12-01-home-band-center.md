# 홈 히어로 아래 문구 띠 가운데 정렬

- 요청: 규강의 2026-12-01 화면 제보. 근거 SCREEN-SPEC HOME-08.
- 원인: `.band`에 가로 중앙 정렬이 없어 전체 폭 띠의 왼쪽 여백에서 문장이 시작했다. 1920px에서 문구 중심이 화면 중심보다 551px 왼쪽이었다.
- 수정: 해당 띠에 `display: flex; justify-content: center`만 추가한다. 문구·라임 배경·높이·한 줄·넘침 숨김·장식용 aria-hidden은 유지한다. 좁은 화면에서도 문구 전체의 중심을 맞춘다.
- Chrome 수정 전후 실측: 390/768/1440/1920px 모두 수정 후 중심 차이 0px, 문서 가로 넘침 없음. 1920px 전후와 390px 수정 후 캡처를 열어 직접 확인했다.
- 증거: 로컬 `app/artifacts/brand-ui/band-before/`, `band-after/`의 캡처·metrics.json. 같은 가상 데이터로 측정했으며 git 제외.
- 공통 게이트 통과: typecheck·lint·80파일/727테스트·빌드.
- 보안 점검(security-guidance): Codex에서 플러그인 미실행. AGENTS §9.4 직접 검토 결과 CSS 정렬만 바뀌며 인증·입력·외부 요청·DB·비밀 값 변경 없음. AGENTS §10의 작은 배치 오류 수정에 해당해 기존 디자인 시스템을 따른다.
- CI·Preview·병합·운영 확인은 PR 검증 댓글에 기록한다. 운영 데이터 변경은 없다.
