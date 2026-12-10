# KYU 디자인 시스템 — Phase 1

| 문서 버전 | 최종 수정 | 상태 | 작성 |
| --- | --- | --- | --- |
| **0.83.6** | 2026-12-11 | 공개 리뉴얼 v6 · Travel 목록·상세 후속 구현 | 규강 + Claude + Codex |

변경 이력: [CHANGELOG.md](CHANGELOG.md) · 짝 문서: [CONCEPT.md](CONCEPT.md) · 화면 시안: [mockup/](mockup/README.md) · 시각 보기: 캔버스의 "디자인 시스템" 보드

## 에디토리얼 리뉴얼 구현 기준 · 2026-12-10

공개 화면의 새 시각 기준은 [#104 병합 시점의 시안 원본](https://github.com/diverkyu/personal-branding/tree/e85a44851924c0f72c386e1c77f2a3037ef5b36e/docs/phase1/mockup/editorial-2026-11-28)이다. 기존 §2 이후의 값은 이전 디자인과 운영 컴포넌트를 읽을 때 참고한다. 서로 다른 값이 나오면 새 공개 화면은 이 절과 고정 원본의 **최종 적용 스타일**을 따른다. 관리자 기능과 화면별 동작은 [화면 설계서](SCREEN-SPEC.md)의 리뉴얼 절에서 찾는다.

| 재료 | 값과 쓰임 |
| --- | --- |
| 바탕과 글 | 일반 페이지와 헤더 바탕 `--surface #fcfcf9`, 카드·선택 배경 `--paper #f4f4ec`. 본문·남색 패널 `--ink #071e29`, 보조 남색 `--navy-soft #123340`, 설명 `--muted #5f6c70`. 밝은 본문이 기본이고 남색은 프리다이빙 띠 등 강조 영역에 쓴다. |
| 강조와 경계 | 남색 위 CTA는 `--lime #d6f48a` 바탕과 ink 글자. 밝은 바탕의 주요 CTA는 ink 바탕과 paper 글자. 구분선 `--line #d7ddda`, 흰색 `--white #fff`. 본문 전체에는 외곽 프레임을 두지 않는다. |
| 글꼴 | 영문 DM Sans → 한글 Noto Sans KR → sans-serif. 영문 강조·서명은 Lora 이탤릭. 자체 호스팅 WOFF2, 본문 계열 실제 파일 400/500/700, Lora 이탤릭 400, `font-display: swap`. CSS의 550/600/800 요청과 실제 파일 굵기를 구분한다. [글꼴 선언](mockup/editorial-2026-11-28/fonts.css) · [OFL·이미지 출처](mockup/editorial-2026-11-28/THIRD-PARTY-NOTICES.md) |
| 글자 위계 | 기본 본문 16px/1.7. 홈 소개 H1은 넓은 PC에서 `clamp(60px,6.6vw,96px)`·500·행간 1.02, 600px 이하에서 `clamp(49px,13.5vw,78px)`·1.05. Story 상세 H1은 PC 최대 60px·행간 1.38, 본문 문단은 PC 17px·행간 2. 한글은 어절 단위로 줄을 바꾸고, 긴 제목·링크로 레이아웃이 넓어지지 않는지 확인한다. |
| 링크와 버튼 | 기본 버튼 최소 높이 46px, PC 패딩 11×22px(세로×가로), 모서리 3px, 글자 14px/600. 보조 행동은 글자 밑줄 링크. 미디어·일반 카드 반경 5px, 태그·필터는 둥근 캡슐. 색만 보고 현재 위치·모집 상태를 판단할 필요가 없도록 라벨도 유지한다. |
| 사진·영상 | 목록 사진은 카드 안에서 주 피사체를 기준으로 cover, 글자가 포함된 코론 포스터와 선택한 About 사진은 contain. About은 0장 또는 1장, 선택 시 4:3 프레임. 상세 영상은 포스터와 재생 버튼을 먼저 보여준다. 발행 시 관리자 사진·대체 텍스트와 공개 작품의 영상 주소를 사용한다. |

**화면 폭과 읽기 폭.** 전폭 배경 안에 본문과 헤더를 같은 축으로 정렬한다. 기본 폭은 `min(1280px, 100% - 112px)`. 1100px 이하의 좌우 여백은 각각 32px, 800px 이하는 24px, 600px 이하는 20px다. 헤더는 밝은 바탕의 sticky이고 높이는 기본 92px, 800px 이하 76px, 600px 이하 70px다. Story 상세는 넓은 화면에서 목차 240px와 본문 최대 740px 사이에 70px를 둔다. 태블릿에서는 목차가 본문 위로 이동한다. 갤러리와 본문을 하나의 고정 폭으로 강제하지 않는다.

**동결한 두 남색 섹션.** 홈의 ‘처음 물에 들어가는 날.’과 소개의 ‘더 깊이보다, 더 가까이.’는 규강이 현재 배치로 두고 나중에 재검토하기로 했다. 구현할 때 [최종 CSS](mockup/editorial-2026-11-28/refinements.css)의 `.dive-inner`와 `.divep-ocean-feature`를 함께 비교한다. 601px 이상은 글과 원본 비율 포스터를 한 묶음으로 가운데 놓고 간격은 24~52px다. 홈은 글이 왼쪽, 소개는 포스터가 왼쪽이다. 600px 이하는 같은 순서를 한 열로 읽으며 간격은 18px다. 홈 상하 패딩은 기본 32px, 800px 이하 28px, 600px 이하 24px다. 비교판 오른쪽이 동결본이다. [390px](../operations/assets/2026-12-10-editorial-navigation-layout/dive-spacing-390.jpg) · [768px](../operations/assets/2026-12-10-editorial-navigation-layout/dive-spacing-768.jpg) · [1440px](../operations/assets/2026-12-10-editorial-navigation-layout/dive-spacing-1440.jpg)

**상태와 움직임.** 상단 현재 메뉴에는 밑줄, Freediving 드롭다운의 현재 항목에는 음영을 준다. 키보드로 이동하는 링크·버튼·입력에는 2px 포커스 표시를 유지한다. 본문 바로가기는 본문으로 포커스를 옮긴다. 동작 줄이기 환경에서는 스크롤 애니메이션과 장식 전환을 끈다. 오류·성공은 기존 폼의 상태 색과 텍스트 피드백을 함께 사용한다. 개편 시안에서 별도의 새 오류·성공 색상은 결정하지 않았다.

**Travel 목록과 상세.** 필터는 페이퍼 바탕, 전체 첫 페이지의 추천은 남색 바탕과 라임 행동 표시를 쓴다. 텍스트 카드는 윗쪽 구분선으로 이어지고 3열에서 태블릿 2열, 600px 이하 1열로 바뀐다. 1~2건의 일반 카드는 남은 폭을 나눠 쓴다. 상세의 페이퍼 정보 표는 PC에서 본문 옆, 600px 이하에서 본문 앞에 둔다. [승인 시안과 동작](EDITORIAL-REDESIGN-PLAN.md#travel-후속-구현--2026-12-11)

**구현 대조 순서.** [시안 HTML](mockup/editorial-2026-11-28/index.html)의 로딩 순서대로 기본 스타일, 공통 상세, 영역별 CSS, 마지막 `refinements.css`의 덮어쓰기를 확인한다. 검수 화면에서 같은 폭·콘텐츠·상태로 대조하며, 시안 안내 띠·샘플 라벨·사진 미리보기 도구는 검토용으로 취급한다. 파비콘과 홈 화면은 [승인한 A안](EDITORIAL-REDESIGN-PLAN.md#5-파비콘-개편-범위)을 쓴다.

## 1. 목적과 원칙

화면 시안 6개에서 반복해 쓴 요소를 **토큰(값)** 과 **컴포넌트(조각)** 로 정리해, 개발 단계에서 같은 모양을 한 곳에서 관리하게 한다. 스택이 정해지지 않았으므로 이 문서는 **프레임워크와 무관한 명세**다. 구현은 CSS 변수와 컴포넌트로 옮긴다.

- 기존 시안(v0.1.0, [DESIGN.md](../DESIGN.md))의 브랜드 방향을 바꾸지 않는다: 딥블루, 라임, 페이퍼, 큰 타이포, 여백
- 화면 시안에서 **실제로 쓴 값만** 정리한다. 새 값은 만들지 않고, 흩어진 값은 §6의 기준으로 통일한다
- 카피와 문체는 [CONCEPT §7](CONCEPT.md)을 따른다. 이 문서는 시각만 다룬다

## 2. 토큰

### 2.1 색상

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--kyu-navy` | `#071e29` | 기본 어두운 배경, 밝은 배경의 글자와 선택된 칩 |
| `--kyu-teal` | `#10333b` | Contact 배경, 어두운 카드 안의 입력창 |
| `--kyu-lime` | `#d6f48a` | 주요 버튼, 강조 단어, 활성 칩, 상태 뱃지 |
| `--kyu-paper` | `#f4f4ec` | 밝은 섹션 배경, 어두운 배경 위 본문 |
| `--kyu-white` | `#ffffff` | 후기 카드·어드민 카드 배경 |
| `--kyu-muted` | `#a0b4ba` | 어두운 배경 위 보조 글자 |
| `--kyu-ink-sub` | `#52666a` | 밝은 배경 위 보조 글자와 라벨 |
| `--kyu-ink-faint` | `#687d7d` | 큰 제목의 두 번째 줄 (24px 이상에서만) |
| `--kyu-line` | `#bdc8c3` | 밝은 배경 위 구분선·테두리 |
| `--kyu-line-dark` | `#ffffff24` | 어두운 배경 위 구분선 |
| `--kyu-line-dark-strong` | `#ffffff40` | 어두운 배경 위 칩·입력 테두리 |
| `--kyu-teal-text` | `#b5c8c6` | Contact 영역의 설명 글자 |
| `--kyu-focus` | `#79b5ff` | 키보드 포커스 외곽선 (3px, offset 6px) |

**바다 그라디언트** (일러스트, 썸네일 자리표시): `#8dbdb4 → #267786 → #062432`. 썸네일은 이 색들을 조합한 `linear-gradient`만 쓴다. 실제 사진·영상이 들어오면 교체한다.

**대비 규칙**: 밝은 배경의 작은 글자는 `--kyu-ink-sub` 이상으로 진하게 쓴다. `--kyu-ink-faint`는 24px 이상 제목에만 쓴다. 라임 위의 글자는 `--kyu-navy`다.

### 2.2 타이포그래피

글꼴: `'DM Sans', 'Noto Sans KR', sans-serif`. 강조 단어(`beyond.`, 서명)만 `'Lora', serif` 이탤릭. 세 글꼴 모두 SIL OFL 1.1이다 ([CONCEPT §7.8](CONCEPT.md)). Georgia는 상용 폰트라 쓰지 않는다.

| 스타일 | 크기 | 굵기 | 행간 | 자간 | 쓰임 |
| --- | --- | --- | --- | --- | --- |
| Display | 88px | 500 | 1.06 | -4px | 홈 히어로 제목 |
| Contact Display | 105px | 500 | 1.15 | -4px | Contact 제목 |
| H1 | 72px | 500 | 1.2 | -3px | 페이지 제목 (Freediving, Story) |
| H2 | 56px | 500 | 1.35 | -2px | 섹션 제목 |
| H3 | 44px | 500 | 1.3 | -2px | 하위 섹션 제목 |
| H4 | 28px | 500 | 1.3 | -1px | 카드·폼 제목 |
| Title | 17–24px | 500 | 1.4 | -1px | 카드 안 제목 |
| Body | 16px | 400 | 1.9 | 0 | 본문 |
| Body S | 14px | 400 | 1.75 | 0 | 카드 요약, 보조 설명 |
| Caption | 12–13px | 400 | 1.7 | 0 | 메타 정보, 안내 |
| Label | 14px | 600 | 1.4 | 0 | 홈 영역 이름 라벨 `Story`, 작은 한글 소제목 `지난 투어` (0.68.0. 이전: 11px·2px·대문자 `01 / ABOUT KYU`) |
| Logo | 34px | 700 | 1 | -2px | `KYU` (상표 등록 전에는 `®` 없음) |

모바일은 Display 46px, H2 32px, Contact Display 55px를 기준으로 줄인다. 한 줄 제목은 `nowrap`을 피한다 (모바일에서 글자가 잘리는 원인).

**한글 조판** (0.67.0)
- 줄바꿈은 어절 단위다. 문서 전체(`body`)에 `word-break: keep-all`, 어절이 칸보다 길 때만 쪼개도록 `overflow-wrap: break-word`. "문장입니/다"처럼 음절 중간에서 끊기지 않는다.
- 자간을 넓히는 것(Label 2px 등)은 **영문 대문자에만** 쓴다. 한글이 들어가는 라벨·메타(정보 줄 라벨, 장비 카테고리, 여행 지역, 영상 메타)는 자간 0. 한글에 자간을 넣으면 "모 집 상 태"처럼 띄어 쓴 것으로 읽힌다. 영문과 한글이 섞인 보조 라벨은 0.68.0([디자인 점검 D3](design-review/2026-11-design-audit.md))에서 정리했다. 남긴 영문 대문자 라벨: 히어로 `FREEDIVING INSTRUCTOR & AI CREATOR`·`LEE DONG KYU · 이동규`, Films 상세 `ABOUT THIS FILM`·`MAKING OF · 제작 노트`, 기본 일러스트 `INTO THE BLUE`, 구분 띠, `MENU`·`BACK TO TOP`.

### 2.3 간격·모양

| 토큰 | 값 | 용도 |
| --- | --- | --- |
| `--kyu-section-y` | 110px (모바일 70px) | 섹션 위아래 여백. 하위 섹션은 100px |
| `--kyu-section-x` | 7% | 섹션·히어로·헤더·푸터 공통 좌우 여백 |
| `--kyu-container` | 1296px | 본문·히어로·헤더·푸터 공통 최대 폭, 중앙 정렬 |
| `--kyu-gap` | 24px | 카드 사이 간격 |
| `--kyu-radius-btn` | 2px | 버튼 |
| `--kyu-radius-pill` | 30px | 칩 |
| `--kyu-radius-hero` | 46% 46% 0 0 | 히어로 아치 (히어로에서만) |

카드와 입력창은 모서리를 둥글리지 않는다 (각진 편집 디자인). 그림자는 쓰지 않고 선과 배경색 차이로 구분한다.

### 2.4 아이콘

**Lucide** (ISC, 상업 이용 가능)를 쓴다. 2026-11-08 결정.

| 항목 | 값 |
| --- | --- |
| 모양 | 24px 격자, 선 **1.5px**, 둥근 끝(`round`), 채움 없음 |
| 크기 | 16 / 20 / 24px. 버튼 안 아이콘은 글자 크기(1em)에 맞춘다 |
| 색 | `currentColor`. 글자색을 그대로 따른다 |
| 접근성 | 장식용은 `aria-hidden="true"`, 아이콘만 있는 버튼은 `aria-label` |
| 금지 | 글자 기호(`↗ ⧉ ☰ ↑ ↓`)로 아이콘을 대신하지 않는다 |

**화살표 규칙** (0.68.0, [디자인 점검 D9](design-review/2026-11-design-audit.md)): `arrow-up-right` 는 새 탭으로 여는 다른 사이트와 메일 앱을 여는 링크에만 쓴다. 사이트 안 이동(헤더 Contact, "나의 세계 둘러보기", "전체 보기" 링크, 투어 카드 등)에는 붙이지 않는다.

글자 기호 → 아이콘 대응: `↗` → `arrow-up-right`, `⧉` → `copy`, `☰` → `menu`, `↑` → `arrow-up`, `↓` → `arrow-down`. 기존 v0.1.0의 분야 아이콘 `≈`, `✳`은 `anchor`, `sparkles`로 대체할 것을 제안한다 (미확정).

시안에서 쓴 아이콘: `arrow-up-right`, `arrow-up`, `arrow-down`, `menu`, `x`, `chevron-right`, `external-link`, `copy`, `mail`, `check`, `calendar`, `map-pin`, `play`, `shopping-bag`, `tag`, `search`, `user`, `pencil`, `trash`, `image`. 어드민용으로 `eye`, `eye-off`(비밀번호 보기/숨기기, 0.56.0)를 더했다. 캔버스 "디자인 시스템" 보드 5번에서 볼 수 있다.

## 3. 컴포넌트

이름은 구현 단계의 컴포넌트 이름 후보다.

### 3.1 레이아웃

| 컴포넌트 | 구성 | 변형 |
| --- | --- | --- |
| `SiteHeader` | 로고, 메뉴(About · Story · Freediving), Contact + `arrow-up-right` 아이콘. 높이 92px (모바일 76px, 메뉴 버튼으로 접힘) | 현재 메뉴 강조 = 라임 + 밑줄 |
| `SiteFooter` | 로고, 저작권, 링크, BACK TO TOP ↑ | 어두운 배경 고정 |
| `Section` | 배경, 위아래·좌우 여백, 컨테이너 | `dark`(navy), `light`(paper), `teal` |
| `SectionHeader` | `SectionLabel` + 제목 + 보조 문구(선택) + 우측 링크(선택) | 제목 단계 H2 / H3 |
| `SectionLabel` | 홈 섹션의 영역 이름(메뉴 이름 그대로: About·Story·Freediving·Films·Contact). **번호를 붙이지 않고 하위 페이지에서는 쓰지 않는다** (0.68.0, [디자인 점검 D4](design-review/2026-11-design-audit.md)) | 어두운/밝은 배경 색 자동 |
| `PageIntro` | 하위 페이지 맨 위 제목(h1). 같은 색 내용은 **children 으로 넣고** 제목과 40px(`pages.after`) 띄운다 | 같은 색 `Section`을 바로 아래에 따로 두지 않는다 — 위아래 여백이 겹쳐 200px(모바일 140px)이 빈다 (0.63.1) |

### 3.2 행동·상태

| 컴포넌트 | 설명 | 변형·상태 |
| --- | --- | --- |
| `Button` | 주요 행동 | `primary`(라임 채움), `outline`(라임 테두리), `dark`(navy 채움, 어드민), `ghost-underline`(밑줄 링크). 크기 L(높이 52) / M(높이 48) / S(높이 44). hover 시 투명도 .78, focus 시 `--kyu-focus` |
| `TextLink` | 문장 끝 이동 링크. `arrow-up-right` 아이콘은 **사이트 밖으로 나가는 링크(다른 사이트·메일 열기)에만** 자동으로 붙는다 (0.68.0, D9) | 밑줄 1px, 굵기 700 |
| `FilterChip` | 카테고리·상태 필터 | `active`(라임 또는 navy 채움) / `inactive`(테두리). 어두운/밝은 배경 변형 |
| `StatusBadge` | 상태 표시 | 투어 `모집 중`(라임 채움) · `모집 예정`(테두리) · `마감` · `종료`(회색), 어드민 `발행`(라임) · `임시저장`(테두리) · `신규`(라임) |

### 3.3 카드

| 컴포넌트 | 구성 | 사용처 |
| --- | --- | --- |
| `StoryCard` | 썸네일(높이 240) → 날짜 → 제목 → 요약 | 홈, Story 목록 |
| `StoryFeatured` | 좌 이미지 + 우 텍스트(제목, 요약). `StoryCard featured`로 구현. 홈의 `featured="desktop"`은 1001px 이상에서만 16:9 이미지·소개를 나란히 배치하며 작은 화면은 일반 카드 유지 | Story 최신 글, 홈에 글이 1건일 때 |
| `TourCard` | `StatusBadge` + 투어명 + 일정·장소·정원 + 버튼 | 홈, Freediving. 변형: 큰 카드(좌 이미지), 홈 요약 카드 |
| `TourArchiveCard` | 썸네일(높이 200) → 상태 문구 → 제목 | 지난 투어 |
| `EquipmentCard` | 썸네일 → 카테고리 → 장비명 → 추천 이유 → 행동 버튼 | 행동 변형: `구매처 보기 ↗` / `문의하기` / 없음 / 제휴 고지 추가 |
| `ReviewCard` | 인용문(원문 그대로) + 수강생 표기·작성일·투어 | 홈, 투어 상세, Freediving, 후기 전체. 원문을 가공하지 않는다 |
| `InfoRow` | 라벨 + 값 (일정, 장소, 모집 상태, 정원) | 투어 상세 |

### 3.4 폼

| 컴포넌트 | 설명 |
| --- | --- |
| `TextField` | 라벨 + 입력(높이 44). 어두운 폼 카드 안 기준: 배경 `--kyu-teal`, 테두리 `--kyu-line-dark-strong` |
| `Textarea` | 위와 동일, 4줄 |
| `Checkbox` | 20px, 동의 문구와 함께. 개인정보 동의에 사용 |
| `FormNotice` | 폼 아래 안내 (결제·확정 아님 등) |

모든 입력에는 `label`을 연결한다. 오류·성공 메시지는 `role="status"`로 알린다 (기존 복사 안내와 같은 방식).

### 3.5 어드민 (공개 사이트와 톤 분리)

| 컴포넌트 | 설명 |
| --- | --- |
| `AdminSidebar` | 구현 폭 220, navy 배경, 현재 메뉴는 라임 채움. 모바일은 현재 위치를 표시하는 접기 메뉴(0.82.0) |
| 어드민 내부 탭 | 기존 navy/paper/line/lime/focus 토큰과 각진 버튼 사용. 최소 44px, 선택은 남색 채움·굵기·라임 하단 선. 모바일 2열로 모든 선택지 노출. SEO는 링크, 설정은 ARIA 패널 전환 |
| `StatCard` | 라벨 + 큰 숫자 (흰 카드, 연한 테두리) |
| `DataTable` | 헤더 12px 회색, 행 구분선, 상태는 `StatusBadge` |
| `EditorPanel` | 툴바 + 본문 + 저장·발행 버튼 |

어드민은 기능성이 우선이며 공개 사이트의 큰 타이포를 쓰지 않는다. 색상 토큰과 `StatusBadge`, `Button`은 공유한다.

## 4. 반응형 규칙

| 폭 | 규칙 |
| --- | --- |
| ≥1600px | 내용 최대 폭 1296px, 중앙 정렬. 배경은 전체 폭 |
| 1000–1599px | 기본 규칙 |
| ≤1000px | 카드 3열 → 2열, 히어로 간격 축소 |
| ≤680px | 1열, 섹션 위아래 70px, 헤더 76px, 제목 크기 축소, 카드 최대 폭 480px, 터치 영역 44px 이상 |

카드 묶음은 `flex-wrap`과 `min-width: 0`을 기본으로 한다 (줄바꿈 가능, 내용이 넘쳐 잘리지 않게).

**파비콘과 홈 화면 아이콘** (0.83.5, [SCREEN-SPEC §4.5](SCREEN-SPEC.md)). 남색 `--kyu-navy` 배경 위에 페이퍼 `--kyu-paper` K와 라임 `--kyu-lime` 점을 둔다. SVG와 ICO(16·32·48px), 일반 PNG(192·512px)는 모서리를 둥글게 한다. Android maskable 512px는 배경을 채우고 글자와 점을 가운데 지름 80% 안전 원 안에 둔다. iPhone 180px는 iOS가 모서리를 둥글릴 수 있게 사각 배경을 채운다. 모든 출력은 [생성 스크립트](../../app/scripts/make-app-icons.mjs)에서 만든다.

## 5. 접근성 기준

- 일반 글자 대비 4.5:1 이상, 24px 이상 큰 글자 3:1 이상
- 모든 상호작용 요소는 키보드로 접근되고 포커스가 보인다 (`--kyu-focus`)
- 아이콘·기호만 있는 버튼에는 `aria-label`
- 상태는 색만으로 구분하지 않는다 (글자 라벨을 함께 쓴다)
- `prefers-reduced-motion: reduce`에서 전환과 부드러운 스크롤을 끈다

## 6. 시안에서 발견한 불일치와 통일 기준

화면 시안 6개를 만들며 값이 조금씩 달랐던 곳을 아래 기준으로 통일한다. (시안 자체는 아직 고치지 않았다.)

| 항목 | 시안에서 쓴 값 | 통일 기준 |
| --- | --- | --- |
| 버튼 높이·패딩 | `17×23`, `15×22`, `10×16`, `11×18`, 높이 48/52 | L 52 / M 48 / S 44 세 가지만 |
| 라벨 크기 | 11px, 12px, 13px 혼용 | Label 11px(대문자 섹션 라벨), Caption 12px(메타) |
| 카드 썸네일 높이 | 260, 240, 220, 200, 180 | StoryCard 240, TourArchiveCard 200, EquipmentCard 180 (카드 종류별 1개) |
| 섹션 위아래 여백 | 110, 100, 90, 70 | 110 (하위 섹션 100, 모바일 70) |
| 칩 크기 | 10×20, 8×16 | 10×20 |
| 투어 제목 크기 | 24, 28 | 카드 안 Title 24, 폼·상세 H4 28 |
| 인용 카드 패딩 | 24, 28, 22 | 28 (모바일 22) |

## 7. 구현 시 메모

- 토큰은 CSS 변수로 한 파일에 둔다. 값은 `docs/DESIGN.md`와 이 문서가 기준이며, 코드의 색상 직접 입력을 금지한다
- 글꼴은 자체 호스팅 여부를 호스팅 결정 후 정한다 ([CONCEPT §7.8](CONCEPT.md))
- 컴포넌트 단위로 `app/`에 구현하고, 스토리북 등 별도 도구 도입은 스택 확정 후 판단한다
- 모바일 시안의 잘림 문제는 §2.2의 `nowrap` 지양, §4의 `min-width: 0` 규칙으로 해결한다

## 8. 서드파티 리소스와 라이선스 고지

| 리소스 | 라이선스 | 고지 의무 |
| --- | --- | --- |
| DM Sans | SIL OFL 1.1 | 글꼴 파일을 직접 배포(자체 호스팅)하면 저작권 고지와 OFL 사본을 함께 둔다 |
| Noto Sans KR | SIL OFL 1.1 | 위와 동일 |
| Lora | SIL OFL 1.1 | 위와 동일. 수정본은 Reserved Font Name 'Lora'를 쓸 수 없다 |
| Lucide | ISC (일부 MIT) | 소스에 포함되는 복사본에 저작권·허가 문구를 유지한다 |

구현 시 저장소 루트에 `THIRD-PARTY-NOTICES`(또는 `app/` 안)를 두고 위 항목의 저작권 문구와 라이선스 전문을 모은다. 세부 내용은 [CONCEPT §7.8](CONCEPT.md). 판매하는 상품에 들어가는 이미지·폰트도 같은 기준(상업 이용 가능 여부 확인)을 적용한다.

## 9. 구현 현황 (`app/`)

컴포넌트 이름은 §3의 후보 이름과 같다. 모양은 개발용 쇼케이스(`/dev/components`)에서 상태별로 확인한다 (운영에서는 기본 404, `ENABLE_COMPONENT_SHOWCASE=on`일 때만 열림).

| 컴포넌트 | 위치 | 상태 |
| --- | --- | --- |
| `Button` (primary / outline / dark, L·M·S, 링크·버튼 겸용, busy) | `components/ui/Button` | 구현 (단계 2) |
| `TextLink` | `components/ui/TextLink` | 구현 (단계 2) |
| `FilterChip`, `FilterChipGroup` (`aria-pressed`) | `components/ui/FilterChip` | 구현 (단계 2) |
| `StatusBadge` (7가지 상태, 글자 표시) | `components/ui/StatusBadge` | 구현 (단계 2) |
| `Section`, `SectionHeader`, `SectionLabel` | `components/ui/Section`, `SectionHeader` | 구현 (단계 2) |
| `TextField`, `Textarea`, `Checkbox`, `FormNotice` | `components/ui/Field` | 구현 (단계 2) |
| `Icon` (Lucide 20개), `SmartLink`, `Thumb` | `components/ui/` | 구현 (단계 2) |
| `StoryCard` (큰 카드 포함), `TourCard`, `TourArchiveCard`, `EquipmentCard`, `ReviewCard`, `InfoRow` | `components/site/` | 구현 (단계 2) |
| `SiteHeader` (데스크톱 메뉴·Freediving 하위 메뉴·모바일 패널), `SiteFooter`, `SkipLink`, `Logo`, `BackToTop` | `components/layout/` | 구현 (단계 3) |
| 어드민 화면 (`AdminSidebar`·`StatCard`·`DataTable`·`EditorPanel` 후보) | `app/admin/admin.module.css` + 화면별 컴포넌트(`app/admin/(console)/…`) | 구현 (AD-1~AD-9). 별도 공용 컴포넌트로 빼지 않고 어드민 공통 스타일 한 파일과 화면별 컴포넌트로 만들었다 (§3.5 톤 분리 유지) |
| `HeroVisual`(홈 히어로 그림·이미지), `HomeHeroSection` | `components/site/` | 구현 (0.59.0, 0.62.0) |
| `SocialIcon`·`SocialLinks`(인스타그램·유튜브 로고 링크) | `components/site/SocialIcon` | 구현 (0.61.0) |
| `PageIntro`(하위 페이지 제목 영역) | `components/layout/PageIntro` | 구현. 같은 색 내용은 children 으로 (0.63.1, §3.1). About·장비 목록도 같은 방식으로 고침 (0.67.0) |

**구현하면서 정한 것**
- 카드는 제목 링크를 카드 전체로 넓힌다 (stretched link). 카드 전체를 `<a>`로 감싸지 않아 스크린리더가 제목만 링크 이름으로 읽는다. 장비 카드의 행동 버튼은 카드 링크 위에 떠서 따로 눌린다.
- `TourCard`는 남색 카드라서 **밝은(페이퍼) 섹션 위에 놓는다.** 어두운 섹션에 두면 경계가 사라진다.
- `SmartLink`는 http(s) 링크를 새 탭 + `rel="noopener noreferrer"`로 열고, `javascript:`·`data:` 같은 스킴은 `#`으로 바꿔 렌더링하지 않는다 ([SECURITY §5](SECURITY.md)).
- 후기 카드는 원문을 가공 없이(`white-space: pre-line`, HTML 이스케이프) 보여 주고 평점 요소가 없다 ([SCREEN-SPEC §12](SCREEN-SPEC.md) 결정 4).
- 날짜·정원 같은 표시 문구는 컴포넌트가 만들지 않고 호출하는 쪽이 넘긴다 (데이터 계층이 정해지면 형식을 한 곳에서 정한다).
- **레이아웃(단계 3)**: 루트 레이아웃이 `SkipLink → SiteHeader → <main id="main"> → SiteFooter`를 감싼다. 각 페이지는 `<main>`을 다시 만들지 않고 `h1`만 하나 둔다. 메뉴 순서·하위 항목·푸터 링크는 `src/config/nav.ts`가 단일 출처다.
- Freediving 하위 메뉴(INT-02)는 호버·포커스로 열리고 150ms 지연 뒤 닫힌다. 링크 옆 토글 버튼(`aria-expanded`)을 누르면 열린 채로 **고정**되어 터치·키보드에서도 쓸 수 있고, ESC·바깥 포커스·다시 누르기로 닫는다.
- 모바일 메뉴(INT-01)는 680px 이하에서 패널로 열린다. 포커스를 가두고(MENU/CLOSE 버튼 포함), ESC·배경 클릭·항목 선택으로 닫히며, 닫히면 포커스가 버튼으로 돌아가고 본문 스크롤 잠금이 풀린다. 화면이 넓어지면 자동으로 닫는다.
- 404(`not-found.tsx`)와 오류(`error.tsx`, `global-error.tsx`)는 SCREEN-SPEC GL-ST 문구를 쓴다. 오류 상세는 화면에 쓰지 않고 `instrumentation.ts`의 `onRequestError`가 `request.error` 로그(오류 종류·digest·경로)로 남긴다.
- 푸터 SNS 링크(GL-F3)는 사이트 설정 > 연락의 인스타그램·유튜브 주소가 있을 때만 로고 버튼(44px)으로 보인다(0.61.0, `settings/social.ts`). 저작권 연도는 렌더 시점 값이라 정적 페이지는 빌드한 해로 굳는다.
- 메뉴가 가리키는 페이지는 4단계에서 모두 생겼다 (미리 불러오기 404 예외와 현재 페이지 E2E 보류는 해소).

**페이지 틀(단계 4)에서 정한 것**
- 콘텐츠는 `src/data/`(읽기 입구)와 `src/types/content.ts`(스키마)를 거친다. 4단계에는 가상 데이터(`fixtures.ts`, 이름에 "(예시)")만 있었고, **지금은 `DATABASE_URL` 이 있으면 DB 의 공개 콘텐츠를 읽는다**(`data/stories.ts`·`tours.ts` 등, AD-5c~). 가상 데이터는 DB 없는 로컬 개발·자동 시험에서만 쓰고, 배포 환경에서는 절대 보이지 않는다. 날짜 표기는 `lib/format.ts` 한 곳.
- 카드의 제목 수준은 `headingLevel`(2 또는 3, 기본 3)로 정한다. 페이지 제목(h1) 바로 아래에 카드가 오면 2를 넘겨 **제목 단계를 건너뛰지 않는다** (E2E가 모든 화면을 검사).
- 칩 필터(`FilteredList`)는 선택을 URL 쿼리(`?tag=`, `?category=`, `?status=`, `?tour=`)에 남기고, 알 수 없는 값은 "전체"로 처리한다.
- 현재 메뉴 표시: 상세 페이지에서도 해당 메뉴를 라임색으로 강조(`data-current`)하고, `aria-current="page"`는 정확히 그 페이지일 때만 붙인다.
- 장비 카드는 어두운 배경용이다. 밝은 섹션에서는 쓰지 않는다 (상세 페이지의 "다른 장비"는 어두운 섹션).
- Contact 영역은 홈 하단·`/contact`·About 하단이 같은 컴포넌트(`ContactSection`)를 쓰고, 연락 주소·SNS 는 사이트 설정 > 연락에서 온다(`settings/social.ts` `contactPropsOf`, 0.61.0). 설정이 비면 기본값은 예약 도메인 `contact@example.com` 이다 (실수로 실제 메일이 나가지 않음).

**4단계에서 남겼던 것**: 폼은 0.15.0, 나머지(페이지 이동, 더 보기, 갤러리·영상, 고정 문의 버튼, 장비 이미지 전환, 구조화 데이터)는 0.16.0에서 구현했다. 미리보기(INT-12)는 공개 주소에 띠를 얹는 대신 **어드민 안의 미리보기 화면**(`/admin/contents/[id]/preview`, About·홈 히어로 미리보기)에 "미리보기입니다. 공개되지 않은 화면" 안내를 두는 방식으로 구현했다(AD-5b~, 색인 제외). 시안과의 나란히 비교는 0.14.1에서 했다(CHANGELOG 참고).

**폼(단계 5)에서 정한 것**
- 폼 검증은 서버가 기준이다. 브라우저 기본 검증은 `noValidate`로 끄고, 서버가 돌려준 필드별 오류(`role="alert"`)를 입력과 `aria-describedby`로 연결한다. 오류가 있으면 첫 오류 필드로 포커스를 옮긴다.
- 허니팟은 `display:none`이 아니라 화면 밖(`left:-9999px`)에 두고 `aria-hidden`, `tabIndex=-1`로 사람·보조기기·키보드에 닿지 않게 한다.
- 저장소가 없을 때(`INQUIRY_STORE` 비어 있음) 폼은 접수된 것처럼 보이지 않고 실패 안내와 입력 보존으로 응답한다.

**미구현 요소(단계 6)에서 정한 것**
- 길어지는 목록은 `FilteredList`의 `pagination`으로 처리한다 (`pages` = 번호 이동 + URL, `more` = 더 보기). `wide` 항목(큰 카드)은 개수에 세지 않고 첫 페이지에만 보인다.
- 외부 영상은 눌러야 불러온다. 허용 도메인 목록(`lib/video.ts`)에 없는 주소는 아예 렌더링하지 않는다.
- 오버레이(갤러리 확대)는 포커스 가둠 대상에서 **화면에 보이는 버튼만** 센다 (좁은 화면에서 숨겨지는 버튼 때문에 Tab 이 새지 않게).
- 구조화 데이터는 화면에 있는 내용만 담는다. 가격·결제 정보가 없는 투어는 `offers`를 만들지 않고, 답변이 없는 "답하는 질문"은 FAQ 구조화 데이터로 만들지 않는다.

## 소셜 링크 (0.78.0)

Contact·푸터의 소셜은 아이콘과 텍스트를 함께 표시한다. Instagram은 @계정명, 나머지는 플랫폼 이름. 기존 색상·44px 최소 터치·pill 토큰·flex-wrap을 사용한다. 아이콘은 장식이며 새 탭 링크의 접근 가능한 이름에 플랫폼과 계정을 포함한다.

## PC 화면 균형 (0.79.0)

히어로·본문·헤더·푸터는 1296px/7% 같은 기준을 쓴다. About은 소개와 4:5 사진(없으면 기존 수중 일러스트)을 1.2:0.8로 배치한다. Contact는 제목과 연락처를 2열로 둔다. 1000px 이하에서는 읽는 순서대로 1열이며 About 이미지는 최대 480px로 중앙 정렬한다. 제목·본문을 무조건 가운데 정렬하지 않고 콘텐츠 영역의 양쪽을 활용한다.


## 히어로 후보 선택과 전환 (0.80.0)

기존 남색·라임·버튼·44px 조작 영역을 재사용한다. 후보 카드는 4:5 썸네일, 설명, 대표 선택, 순서 변경/제거 버튼으로 구성한다. 현재 대표는 라임과 텍스트/aria-pressed로 함께 표시한다. 미디어 검색 결과는 접어서 분리하고 12장씩 읽는다. 공개 HeroSlideshow는 기존 아치와 하단 카피를 유지하며 하단에 이전/다음·현재 장수·일시정지 버튼을 둔다. 전환 애니메이션은 넣지 않고 reduced-motion에서는 자동 재생하지 않는다.


## SEO 연결 구조 개편 (0.83.0)

ContentNavigation: 기존 paper/navy/line/gap/touch 토큰을 사용한 선 구분, 큰 화면 2열·680px 이하 1열 목록. 영상/본문 옆 고정 사이드바 없음. 현재 회차 글자 굵기·aria-current, details의 키보드 접기.

[근거·범위·검증 기록](../operations/2026-12-09-seo-navigation-renewal.md).
