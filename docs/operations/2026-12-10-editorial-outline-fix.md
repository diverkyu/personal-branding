# 리뉴얼 시안 콘텐츠 바깥 실선 제거

2026-12-10 (한국 시간) · R2 부분 작업 · [전체 작업 계획](../phase1/EDITORIAL-REDESIGN-PLAN.md)

## 요청과 원인

사용자가 코론 투어 시안에서 콘텐츠 전체를 감싸는 실선을 제거하도록 요청했다. 장식용 border나 시안 안내용 프레임이 아니었다. `app.js`가 경로 이동 후 `tabindex="-1"`인 `#main`에 초점을 옮기고, Chrome이 그 영역에 기본 `outline: auto 1px`를 그리는 것을 390/768/1440px에서 재현했다. CSS border는 0px였다.

## 변경

- 공통 `full-site.css`에 `#main:focus{outline:none}`만 추가한다. 모든 시안 화면에 적용되며 `main.focus()`는 유지한다.
- 버튼·링크·입력 등 사용자가 조작하는 요소의 `focus-visible`을 제거하지 않는다. 전역 `*:focus` 초기화는 사용하지 않는다.
- 운영 사이트 `app/`·DB·아이콘·실제 모집 상태는 바꾸지 않는다. 기존 기준선 이미지는 당시 기록으로 보존한다.
- 온라인 비공개 시안과 GitHub 보관 시안에 동일한 CSS 수정을 적용한다. 시안 전체 최종 승인이나 나머지 R2 작업 완료를 의미하지 않는다.

## 검증

- 수정 전 코론 3개 폭: main 포커스 true, outline auto/1px, border 0px로 재현.
- 수정 후 18화면×390/768/1440px = 54개 조합: main 포커스 true, outline none, 가로 넘침 없음.
- 본문 바로가기 활성화 후 main에 도달함. 다음 Tab으로 링크에 이동하고 2px solid 포커스 표시가 남음. 바로가기 링크도 2px 표시 유지.
- 코론 1440px 전후 캡처를 실제로 열어 바깥 실선이 사라지고 배치가 같은 것을 확인했다. 증거: [수정 전](assets/2026-12-10-editorial-outline/before-1440.png), [수정 후](assets/2026-12-10-editorial-outline/after-1440.png).
- 원본 자동 검사 기록: Git 제외 `app/artifacts/editorial-redesign-20261210/outline-before.json`, `outline-after.json`.
- 미검증: 실기기·스크린리더 전체 사용성. 운영 앱 코드가 없어 앱 공통 빌드/전체 E2E는 실행하지 않음.
- 보안 직접 검토(AGENTS §9.4): 로컬 정적 CSS와 문서 변경, 새로운 입력·전송·인증·시크릿 없음. 승인된 기존 시안의 소유자 전용 접근을 유지한다.

## 온라인 반영

기존 Sites 프로젝트의 소유자 전용 접근을 유지해 배포 성공(`succeeded`)을 확인했다. 소스 커밋 `0f81b3a9b0d31aeb6efe12d2fd3fc2f8e6fa3467`, 저장 버전 `appgver_5fbcc7d42924819184580fc34f858f86`, 배포 `appgdep_6b1a03f1303c81919981ee9c917b4cb4`.

[수정된 코론 시안](https://kyu-journal-design-20261128.energizer629.chatgpt.site/#tour/coron). 온라인 소스와 GitHub 보관본의 공통 CSS가 동일한 것을 확인했다. 기존 `production-extra.jpg`·`desktop-flows.jpg` 등 최초 비교 자료는 수정 전 기록이라 선이 남아 있으며, 현재 결과는 위 링크와 이 기록의 수정 후 캡처를 본다.
