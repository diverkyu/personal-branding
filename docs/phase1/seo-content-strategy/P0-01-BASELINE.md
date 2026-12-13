+# P0-01 · 운영 사이트와 검색 데이터 현황
+
+[프로젝트 홈](README.md) · [진행표](TRACKING.md) · [개발 설계](DESIGN.md) · [P0-02 출처 검토](SOURCES.md)
+
+**확인일 2026-12-13 KST.** GitHub `main` [34bb7b5](https://github.com/diverkyu/personal-branding/tree/34bb7b55af46625b47c7d88b20b7b53102f14034)과 열린 문서 [PR #124](https://github.com/diverkyu/personal-branding/pull/124)를 대조했다. 이 시점의 유일한 열린 PR은 #124였다. 아래의 운영 확인은 실제 HTTP 응답과 로그인된 관리자 화면을 읽은 결과다. 코드 기준 커밋과 운영 배포 SHA의 일치 여부는 별도 확인 대상이다.
+
+## 1. 공개 주소와 콘텐츠
+
+운영 사이트맵은 **고유 대표 주소 26개**를 반환했다. 26개 모두 HTTP 200, 자체 대표 주소(canonical), `index, follow`를 확인했다. 구성은 고정 페이지 5개, 목록 3개, 시리즈 2개, 콘텐츠 상세 16개다. XML과 응답의 색인 지시까지 확인했으며 검색엔진별 실제 색인 상태는 미확인이다. [운영 사이트맵](https://www.diverkyu.com/sitemap.xml) · [robots.txt](https://www.diverkyu.com/robots.txt)
+
+| CMS·공개 영역 | 확인한 공개 범위와 대표 주소 | 콘텐츠 전략에서의 분류와 주의점 |
+| --- | --- | --- |
+| 스토리 `story` | [Story 목록](https://www.diverkyu.com/story), 보홀 1~4일차와 교통·맛집 팁 6편, [보홀 모아보기](https://www.diverkyu.com/story/series/bohol-freediving) | 스토리는 발행 형태다. 확인한 글은 프리다이빙 여행 또는 현지 여행 준비에 해당한다. 모아보기는 1~4일차·교통편 5편을 등록한다. [맛집 팁](https://www.diverkyu.com/story/bohol-travel-tips-restaurants)은 공개 목록에 있고 모아보기에는 연결되지 않았다 |
+| 영상 `video` | [Films 목록](https://www.diverkyu.com/films), [찬란한 보통의 날들 모아보기](https://www.diverkyu.com/films/series/brilliant-ordinary-days), EP1~9 상세 모두 공개 | AI 영상·작품 감상. 회차를 태그와 제목으로 묶는다. [EP8](https://www.diverkyu.com/films/ep8)의 실제 주소는 `/films/ep8`이므로 제목에서 슬러그를 추정하면 놓칠 수 있다 |
+| 투어 `tour` | [목록](https://www.diverkyu.com/freediving/tours)과 [코론 투어 상세](https://www.diverkyu.com/freediving/tours/coron-freediving-tour-2026) 1건. 상세에 ‘종료’ 표시 | 프리다이빙·투어 일정/준비. 공개된 종료 투어도 기존 답변으로 활용한다. 모집 여부는 별도로 표시한다 |
+| 여행 추천 `travel` | [Travel 목록](https://www.diverkyu.com/freediving/travel) HTTP 200, `noindex, nofollow`, 사이트맵 제외. 어드민에 임시저장 1건, 공개 상세 0건 | 프리다이빙·장소 선택/준비. [발리카삭 첫 초안 기록](../../operations/2026-12-13-travel-first-draft.md)과 일치한다. 기획 중복을 확인할 때 초안이 있다는 신호는 사용할 수 있다 |
+| 장비 `equipment` | [장비 목록](https://www.diverkyu.com/freediving/equipment) HTTP 200, `noindex, nofollow`, 사이트맵 제외. 공개 상세 0건 | 프리다이빙·장비 선택. 투어 상세의 준비물 안내가 있어 장비 세부 문서 수만으로 공백을 판단하면 범위를 크게 잡게 된다 |
+| 수강 후기 | [후기 목록](https://www.diverkyu.com/freediving/reviews) HTTP 200, `noindex, nofollow`, 사이트맵 제외. 목록에 넣을 공개 후기 미확인 | 프리다이빙·수업/투어 검토. 별도 후기 저장소이며 동의 확인된 공개 후기만 읽는다 |
+| 고정 페이지 | 홈·[소개](https://www.diverkyu.com/about)·[프리다이빙 소개](https://www.diverkyu.com/freediving)·[문의](https://www.diverkyu.com/contact)·개인정보 처리방침 | 분류 기준으로 홈·소개·문의는 개인 브랜딩, 프리다이빙 소개는 프리다이빙. 문의는 기존 도착점으로 재사용하고 처리방침은 추천 후보에서 제외하는 안을 유지한다 |
+
+### 관리자의 상태와 공개 여부
+
+- 관리자 전체 콘텐츠에는 스토리 6건(발행 1·예약 5), 영상 발행 9건, 투어 발행 1건, 여행 추천 임시저장 1건이 보였다. **관리자에서 예약으로 표시된 Story 5편도 운영 사이트맵에 있고 상세가 200이었다.** 공개 조회는 삭제되지 않은 해당 유형에서 발행 상태 또는 공개 시각이 지난 예약 상태를 읽는다. 예약 발행 작업이 처리한 시점과 방문자가 실제로 읽을 수 있게 된 시점을 별개로 추적해야 한다. [콘텐츠 목록 코드](../../../app/src/app/admin/%28console%29/contents/page.tsx) · [Story 공개 조회](../../../app/src/data/storyQueries.ts) · [예약 작업](../../../app/src/app/api/cron/publish/route.ts)
+- 발행·예약은 공통 검토와 유형별 입력 검사를 거친다. Story에는 본문이 필요하다. 투어는 일정과 장소, 영상은 영상 주소와 포스터, Travel은 지역·장소·한 줄 소개·본문, 장비는 카테고리·대표 이미지·한 줄 추천 이유를 요구한다. 후기는 공개 상태·동의 확인·미삭제 조건을 사용한다. [유형 정의](../../../app/src/content/types.ts) · [발행 처리](../../../app/src/data/admin/contents.ts) · [후기 조회](../../../app/src/data/reviewQueries.ts)
+- 목록·시리즈·편별 글을 따로 식별한다. 2페이지 주소가 반환되는 Story와 Films의 대표 주소는 각각의 기본 목록이었으므로 URL 개수를 늘려 셀 근거가 없다. 기존 시리즈는 공개 글만 사용하며 보홀은 등록된 슬러그, 숏드라마는 태그·회차 규칙을 따른다. [사이트맵 생성](../../../app/src/app/sitemap.ts) · [시리즈 분류](../../../app/src/content/relationships.ts)
+
+## 2. 운영 관리자에 저장된 검색 성과
+
+검색 성과의 **최근 90일·전체**(2026-09-14~12-12)와 기본 **최근 28일**(11-15~12-12), 검색엔진 연동 설정, 수집 및 색인 관리 화면을 읽었다. 두 기간에서 아래의 화면 표시 행 수는 같았다. 검색어·페이지 행 수는 기간 내 집계 후 표시 건수다. [검색 성과](https://www.diverkyu.com/admin/seo/performance?days=90&engine=all) · [연동 설정](https://www.diverkyu.com/admin/seo/connections)
+
+| 엔진 | 어드민에서 확인한 최신 저장 상태 | 표시 범위와 남은 확인 |
+| --- | --- | --- |
+| Google | 마지막 조회 성공. 2026-12-07 11:30:35 KST 저장, 최신 자료 12-04(PT), 마지막 시도 12-07 11:30:33 KST | 날짜 8행, 검색어 2행, 페이지 5행. 현재 공급자는 날짜×검색어와 날짜×페이지를 따로 수집한다. 특정 검색어를 특정 글에 연결할 관측은 미확인. 조회 화면에 잘림 경고가 없었으며 전체 검색어 반환 여부는 미확인 |
+| Bing | 마지막 조회 성공. 2026-12-07 11:30:36 KST 저장, 최신 자료 12-04(원본 날짜), 마지막 시도 12-07 11:30:33 KST | 날짜 6행에서 클릭·노출 모두 0으로 표시. 빠진 날짜는 미관측. 상세 검색어·페이지·평균 순위는 현행 연동에서 미지원 |
+| Naver | 연동 탭에 마지막 수동 확인 2026-11-30. 90일 조회에 기간이 겹치는 수동 성과 기록 없음으로 표시 | 기존 Search Advisor 등록과 12-10 수집 접수 기록이 있다. 현재 원본도구 성과와 실제 색인 상태는 미확인. 월간 시장 수요를 조사하는 검색광고 API와 별개다. [운영 기록](../../operations/README.md) |
+
+- Google·Bing의 서버 설정 표시는 모두 ‘설정 있음’, 연결 상태는 ‘마지막 조회 성공’이었다. 화면에 더 최근 시도나 오류가 없었다. 12월 7일 저장 이후 6일의 간격이 있다. 수동·자동 실행 구분, 스케줄 활성화, 현재 토큰의 재호출 결과는 미확인이다. 기술 진단 수신과 성과 동기화는 별도로 확인한다. [기존 운영 검증](../../operations/2026-11-30-search-api-production.md) · [성과 수집 코드](../../../app/src/data/seo/providers.ts)
+- 보홀 1·2일차가 Google의 페이지별 행에 있지만 두 주소의 표시 분야는 ‘미분류’였다. 현재 분류는 URL 접두어와 수동 재지정을 사용한다. Story 페이지는 본문 주제와 명시적으로 확인한 분야를 사용해야 한다. [분류 코드](../../../app/src/seo/model.ts)
+- 문의 전환은 GA4 미연동으로 ‘미확인’이었다. 이번 확인에서 원본 검색엔진을 새로 호출하거나 일간 작업을 실행하지 않았다. 원본 검색어·관리자 식별자·인증 정보는 기록에서 제외했다.
+
+## 3. 이 자료로 어디까지 판단할 수 있나
+
+| 공개 근거 | P0-03에서 검토할 사례 | 추천으로 올리려면 |
+| --- | --- | --- |
+| [보홀 교통편](https://www.diverkyu.com/story/bohol-travel-tips-transport)은 그랩과 툭툭을 다루고, [4일차 여행기](https://www.diverkyu.com/story/bohol-freediving-tour-day-4)는 발리카삭 경험을 다룬다 | 보홀 교통은 기존 글 보완·연결을 우선 검토한다. 발리카삭은 기존 하루 기록과 장소 방문 준비 정보가 어떻게 다른지 비교한다 | 현재 정보의 확인일과 보완할 질문, 신규/기존 글이 각각 답할 범위를 분명히 한다. 자료가 부족하면 확인 대기에 둔다 |
+| [숏드라마 모아보기](https://www.diverkyu.com/films/series/brilliant-ordinary-days)는 9개 작품을 안내하고, [EP9](https://www.diverkyu.com/films/brilliant-ordinary-days-ep9)에는 특강 소식으로 이어지는 안내가 있다 | 작품 감상과 제작 방법은 별도 의도로 분류하고, 한 장면의 인물 일관성 제작기를 새 기획 가설로 둔다 | 제작기 중복, 실제 작업 기록·테스트 컷, 반복 질문이나 허용된 수요 자료를 확인한다 |
+| [코론 투어 상세](https://www.diverkyu.com/freediving/tours/coron-freediving-tour-2026)에 일정·준비물·현지 다이빙 안내가 남아 있다 | 종료 투어에서 다음 여행 준비에 쓸 정보를 찾아 기존 글 보완과 재사용을 검토한다 | 날짜가 지난 모집 정보와 계속 쓸 수 있는 준비 정보를 구분하고 최신성·안전 내용을 검토한다 |
+
+이번 Google 표본은 **기존 글의 관측을 표시하고 빈 데이터 상태를 검증하는 데** 사용할 수 있다. 신규 글의 시장 수요·경쟁·분야별 순위를 정하기에는 표본이 작다. P0-02에서 읽기 권한 안에서 최신 집계와 결합 차원을 확인하고, 네이버 검색광고 또는 사용 조건을 확인한 CSV 경로를 검토한다. 자료를 확보하지 못하면 현재 공개 콘텐츠와 허용된 자체 관측에서 **수동 후보·보완/연결 검토**까지 제안하고 시장 우선순위는 비운다.
