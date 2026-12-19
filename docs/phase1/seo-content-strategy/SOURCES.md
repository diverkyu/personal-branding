# 데이터 출처 검토 · P0-02

[프로젝트 홈](README.md) · [P0-01 운영 기준선](P0-01-BASELINE.md) · [개발 설계](DESIGN.md) · [진행표](TRACKING.md)

**2026-12-13 KST.** 초기 제품은 기존 Google Search Console 관측을 재사용하고, 검색 수요가 확인되지 않은 주제는 공개 글과 규강의 실제 질문 기록으로 검토한다. Google Search Console의 CSV는 우리 사이트 성과 확인용 대안으로 쓸 수 있다. 네이버 검색광고 API는 이 프로젝트 용도에서 제외하고, 광고주센터 화면에서 내려받는 파일은 사용 조건이 확인될 때까지 반입을 보류한다.

## 1. Google에서 받을 수 있는 실제 데이터

DIVERKYU의 URL 접두어 속성 `https://www.diverkyu.com/`에서 로그인된 [Google Search Console 실적](https://search.google.com/search-console/performance/search-analytics?resource_id=https%3A%2F%2Fwww.diverkyu.com%2F)을 읽었다. ‘3개월·웹’ 선택 상태의 차트에는 **2026-11-27~12-11** 15개 날짜가 있었다. 표에는 **검색어 3개, 페이지 7개, 국가 2개, 기기 2개**가 표시됐고, 검색 노출 유형 표는 비어 있었다. 검색어 한 건을 클릭해 필터를 적용한 다음 페이지 탭에서 연결된 페이지 한 건을 확인했다. Google 원본 UI에서 보고한 마지막 자료 날짜는 12-11이고, [기존 어드민](P0-01-BASELINE.md)의 저장본 기준일 12-04보다 뒤다. 조회 집계·지연·최종 확정 상태의 차이도 있으므로 이 값으로 동기화 실패 원인을 단정하지 않는다.

| 조회 | Google 공식 지원 | 현재 어드민 및 적용안 |
| --- | --- | --- |
| 총계·일자 | 결합 차원을 빼면 속성·기간 또는 날짜별 클릭·노출·CTR·평균 게재순위. 일자 범위는 PT 기준이고 데이터 없는 날짜는 반환되지 않을 수 있다 | 웹 검색 확정본의 날짜별 관측을 기준으로 유지한다. 날짜 누락은 미관측으로 표시하고, 노출이 0이면 CTR은 계산 불가로 둔다 |
| 검색어·페이지 | `query`, `page`를 각각 요청하거나 **동일 요청에서 함께** 그룹화할 수 있다. `date`를 함께 넣으면 일자별 결합 행이다. 페이지가 포함되면 페이지 기준 집계가 적용될 수 있다 | 현재는 `date`, `date × query`, `date × page`를 별도 요청한다. Google 화면에서 한 검색어의 페이지를 확인했지만, 운영 앱의 OAuth로 새 결합 요청은 실행하지 않았다 |
| 세부 범위 | `country`, `device` 필터·집계, 검색 노출 유형, 검색 유형별 요청을 지원한다. 검색 노출 유형의 상세는 유형 조회 후 필터하는 별도 절차다 | 기기·국가·다른 검색 유형은 필요할 때 추가 검토한다. `final` 확정 자료와 `all`의 최신 잠정 자료는 섞지 않는다 |
| 데이터 한계 | 클릭순 상위 행, 익명 검색어 제외, 그룹화에 따른 누락·집계 차이가 있다. 행 상한 이내여도 결과 전체를 보장하지 않는다 | 관측과 미관측을 구분한다. 검색어와 페이지를 따로 받은 결과나 날짜가 같은 행을 조인하지 않는다. 검색어가 보고되지 않았다는 이유로 해당 검색어의 노출이 0이라고 기록하지 않는다 |

필드와 한도의 근거는 [Search Analytics 요청 명세](https://developers.google.com/webmaster-tools/v1/searchanalytics/query), [Google 수집 가이드](https://developers.google.com/webmaster-tools/v1/how-tos/all-your-data), [실적 보고서 안내](https://support.google.com/webmasters/answer/7576553)다.

- **접근과 비용.** 기존 속성의 OAuth 읽기 전용 `webmasters.readonly`가 기준이다. Google은 Search Console API 이용료를 부과하지 않는다. Search Analytics는 사이트·사용자 각각 분당 1,200건 제한과 별도 요청 부하 제한이 있다. 한 응답은 최대 25,000행이고 공식 가이드의 데이터 노출 상한은 날짜·검색 유형당 50,000행이다. 많은 날을 묶거나 페이지와 검색어를 함께 요청하면 부하가 커진다. [기존 운영 연동 기록](../../operations/2026-11-30-search-api-production.md) · [권한](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing) · [비용](https://developers.google.com/webmaster-tools/pricing) · [호출 한도](https://developers.google.com/webmaster-tools/limits)
- **결합 조회 검증안.** 실제 구현 단계에서 기존 속성·웹·확정 상태·동일 PT 기간(최대 7일)으로 먼저 날짜별, 이어 `date × query × page`를 읽어 각각의 최신일·행 수·누락·부하를 확인한다. 소량의 출력이라도 원본 검색어를 GitHub에 적재하지 않는다. 기본 요청 2회에서 시작하고 추가 페이지나 반복 수집은 표본과 필요한 범위를 보고 정한다. 응답이 작거나 비면 기존 개별 차원으로 돌아간다. 기존 90일 성과 수집을 별도로 복제하지 않는다. [현행 공급자](../../../app/src/data/seo/providers.ts)
- **저장.** 현재 저장본을 관리자에서 재사용한다. 전략의 장기 누적은 소유·사용 권한, 제공자 조건과 캐시 기간을 확인할 때까지 보류한다. 외부 표본을 보관할 때는 필요한 집계·기간·근거 출처만 남기는 안을 사용한다. 비공개 상세를 공개 저장소·외부 AI에 보내지 않는다. [Google API 이용약관 §5·§8](https://developers.google.com/terms)

### Search Console CSV 다운로드 검증

실적 보고서에서 **CSV 다운로드**를 실행했고 ZIP 안의 CSV 헤더와 행 수를 확인했다. `차트` 15행, `검색어 수` 3행, `페이지` 7행, `국가` 2행, `기기` 2행, `검색 노출` 0행, `필터` 2행이었다. 기본 파일은 차원별 표를 묶은 구조다. 특정 검색어와 페이지의 관계가 필요하면 **해당 검색어로 필터한 페이지 보고서**의 필터 조건을 함께 남긴다. 기간·검색 유형·필터가 다른 파일에서 행을 맞춰 관계를 만들지 않는다.

CSV의 데이터는 보고서의 필터·묶음 방식과 최대 1,000개 대표 행 제한을 따른다. Google 도움말은 원본 보고서에서 계산 불가로 표시한 값이 내보내기에서 0이 될 수 있다고 안내한다. 따라서 CSV만으로 확정 0을 판정하지 않고, 예를 들어 노출이 0인 CTR은 계산 불가로 표시한다. 실측 원본은 관리자 자료로만 다루고, 기획서에는 파일 구조와 건수만 남겼다. [공식 내보내기 안내](https://support.google.com/webmasters/answer/12919797)

## 2. 네이버 검색광고 API와 엑셀 판정

| 경로 | 기술적으로 확인한 것 | 이 프로젝트 판정 |
| --- | --- | --- |
| 검색광고 API `/keywordstool` | 광고계정의 고객 식별자와 액세스 라이선스·비밀키 서명이 필요하다. 광고 집행·비즈머니 충전은 신청 전제 조건이 아니며 API 이용료는 없다. 요청당 힌트 키워드는 최대 5개다. 계정·IP별 속도 제한의 수치는 비공개이며 초과 시 HTTP 429가 반환된다. PC·모바일 검색수는 조회 전 30일 합계로 10 미만이면 `<10`, `compIdx`는 PC 광고 경쟁을 나타낸다 | **제외.** 2026-11-04 시행 API 약관 제2조 제15호, 제7조 제4항, 제9조 제4항에 대해 네이버 담당자가 12-08 공식 저장소에서 본인 또는 위탁받은 광고 관리 목적으로 한정한다고 답했다. 콘텐츠 SEO 시장조사는 그 범위 밖이다. 내부 저장이나 CSV 변환에도 같은 목적 제한이 적용된다 |
| 광고주센터 키워드 도구에서 직접 다운로드 | 공식 도움말은 관련 키워드와 월간 검색수 등을 보고 조회 결과를 Excel로 내려받는 기능을 설명한다. 해당 광고계정에서 받은 샘플·정확한 파일 확장자·컬럼은 미확인 | **반입 보류.** 다운로드 가능과 외부 CMS 저장·파생 점수 사용의 허용 여부는 별개다. 일반 이용약관의 정보 공개·제3자 제공 제한과 도움말을 검토했으나 이 용도의 명시적 허용 근거는 확인하지 못했다. 네이버가 이 용도와 보존·공유 범위를 확인해 주면 별도로 재검토한다 |
| Naver Search Advisor | 기존 등록·색인 확인 및 자기 사이트 성과 수동 기록 | 기존 운영 절차를 유지한다. 이 기록으로 월간 시장 검색량을 산정할 수 없다 |

[네이버 API 담당자의 상세 답변](https://github.com/naver/searchad-apidoc/issues/1532) · [API 사용 관리](https://ads.naver.com/help/faq/1669) · [키워드 도구](https://ads.naver.com/help/faq/1406) · [일반 이용약관](https://ads.naver.com/adguide/terms) · [2026-11-04 개정 공지](https://ads.naver.com/notice/35066?categoryId=226&page=4)

네이버 API 발급과 조회는 이 판정에 필요하지 않았다. 수동 다운로드의 향후 허용 여부는 광고계정 로그인으로 해결되는 문제가 아니므로, 샘플 반입은 사용 목적을 확인한 뒤 검토한다. 허용된 수요 파일이 생기면 출처·권리 근거, 추출일, 기간, 국가·기기, 단위, 추정치·범위 여부를 같이 기록한다. `<10`은 0~9의 구간으로 두고 0이나 5로 치환하지 않는다. 원본 데이터의 목적 제한을 CSV·복사·수동 입력으로 변경할 수 없다.

## 3. 데이터가 부족할 때의 제품 동작

| 확인 상태 | 화면에 표시할 내용 | 열어 둘 행동 |
| --- | --- | --- |
| GSC에 페이지 관측이 있고 본문에서 빠진 답을 확인 | **우리 사이트 검색 관측**. URL·기간·표본·자료 기준일과 보완할 실제 질문을 표시 | 기존 글 보완·연결 제안. 검색어와 페이지의 결합이 확인된 경우에만 해당 검색어를 이유에 포함 |
| 표본 적음, 지연 또는 연결 문제 | 마지막 자료와 기준일, **표본 부족 / 최신 수집 미확인**. Google 원본 보고서 링크 표시 | 기존 성공본 확인, 필요 시 소유자 권한의 원본 보고서/CSV로 내부 비교. 추천 근거가 부족하면 확인 대기 |
| 신규 주제라 자체 검색 자료 없음 | **시장 검색량 미확인**. 기존 공개 글과 실제 수강 질문·현장 경험·제작 기록의 출처를 표시 | 새 글 가설을 수동 기획에 저장. 검색 수요 순위를 비워 두고 담당자가 기존 글과 차이를 검토 |
| 추세만 조회 가능 | 동일 요청 안의 **상대 추세**와 기간·지역·검색어 그룹 | 계절별 발행 시점 비교. 월간 절대 검색수와 경쟁 난이도는 미확인 유지 |
| 적격 후보 없음 | ‘지금 검토할 추천이 없습니다’와 확인할 근거 | 빈 목록, 확인 대기, 수동 후보 추가. 후보 수와 점수를 채우기 위한 추정 수치는 사용하지 않는다 |

당장 추가 지출 없이 사용할 흐름은 **기존 GSC 관측 + 콘텐츠 목록 + 규강이 확인한 질문**이다. 보홀 교통편은 실제 글에서 빠진 답을 확인하면 보완 후보로 검토한다. AI 제작기는 공개작과 직접 보여줄 작업 기록에서 출발해 수동 기획으로 둔다. Google CSV는 한 번의 내부 확인에 사용할 수 있으므로 MVP의 범용 업로드 기능은 필수가 아니다. 다운로드와 검토에 드는 사람의 시간, 이후 자동화의 서버 실행·보관 비용은 P0-04에서 비교한다.

### 2026-12-15 · 후속 설계의 출처 변경

- [네이버 이전 공지](https://developers.naver.com/notice/article/32530)에 따라 신규 연동은 NAVER API HUB를 사용한다. 구 개발자센터의 일 1,000회 기준은 신규 설계에 적용하지 않는다. [현재 안내](https://guide.ncloud-docs.com/docs/apihub-overview)는 한시적 무료, 검색어 트렌드 월 최대 50,000건이다. FAQ는 5개 그룹당 각 5개, [요청 명세](https://api.ncloud-docs.com/docs/naver-api-hub-search-trend)는 5개 그룹당 각 20개로 다르다. P6은 최대 5개 그룹에 표현 하나씩만 넣는다. 정식 호출 전 요금·약관과 자료 사용 범위를 다시 확인한다.
- Google Trends의 [관련 인기·급상승 표현](https://support.google.com/trends/answer/4355000?hl=ko)과 [CSV](https://support.google.com/trends/answer/4365538)는 수동 조사 후보, [공식 API](https://developers.google.com/search/apis/trends)는 제한된 알파다. [RSS](https://support.google.com/trends/answer/3076011?hl=ko)와 [국가별 인기어](https://cloud.google.com/blog/products/data-analytics/international-google-trends-datasets-in-bigquery)는 넓은 주제 탐색용이다. 저빈도 0을 검색 0회로 해석하지 않는다.
- [Bing Keyword Research](https://www.bing.com/webmasters/help/keyword-research-628070b6)의 질문·연관어와 기존 일별 사이트 합계를 구분한다. [현행 API](https://learn.microsoft.com/en-us/bingwebmaster/)의 REST 지원과 한국어 응답은 실검증 전이다. [Google 월간 추정치](https://developers.google.com/google-ads/api/docs/keyword-planning/generate-historical-metrics)는 조건부 후보로 둔다. [YouTube 채널 검색 유입어](https://developers.google.com/youtube/reporting/v1/reports/)는 채널 근거로만 본다.
- [P6 상세 계약](P6-SOURCES.md)에서 각 출처의 상태를 구분한다. 공식 기능 확인은 실제 연동·저장 허가·한국어 데이터 검증과 별개다.
- [Google Ads 토큰의 허용 용도](https://developers.google.com/google-ads/api/docs/api-policy/access-levels)를 확인하기 전까지 독립적인 콘텐츠 SEO용 자동 조회를 켜지 않는다.

## 4. 남은 검증과 다음 화면 단계

P0-03은 자체 관측이 있는 기존 글, 관측이 없는 새 주제, 추천 0건을 각각 시연한다. 시장량 없이도 동작하는지, 화면에서 **검색 관측·수동 가설·시장 수요 미확인**이 명확한지 확인한다. 결합 API 새 응답과 저장 허용 범위는 개발 계획에서 별도 검증 항목으로 유지한다. 추후 승인된 반입이 필요하면 중복 파일·기간, 누락·0·범위, 수식이 포함된 입력, 원본 삭제와 보존 기간을 검증한다. [진행표](TRACKING.md) · [결정 기록](DECISIONS.md)

## 2026-12-19 · NAVER API HUB 무료 조건 재확인

- [공식 개요·FAQ](https://guide.ncloud-docs.com/docs/apihub-overview) 기준 한시 무료다. 검색어 트렌드는 월 50,000회까지이며 쇼핑 인사이트와 별도다. 현재 월 한도 도달 시 차단되고 한도 증액은 불가하다. API 키당 초당 50회, Data Lab 플랫폼 전체 초당 500회다. 초과 시 429가 반환된다. 별도 고정 일일 기본치는 확인되지 않았다.
- [Application 설정](https://guide.ncloud-docs.com/docs/apihub-application)에서 당일·당월 이용량 조회(약 1분 지연), 일·월 이용 한도와 임계치 이메일·SMS 설정을 안내한다. FAQ의 월 50·80·100% 이메일 알림과 구분한다. 계정별 실제 설정과 별도 결제액 강제 상한은 미확인이다.
- [이관 공지](https://developers.naver.com/notice/article/32530)상 구 Open API 신규 신청은 2026-07-31 중단, 기존 지원은 2027-06-30 종료 예정이다. 신규 대체 수단으로 전제하지 않는다. 유료 전환은 사전 공지 예정이며 전환일·자동 과금 시작 조건·단가는 미확인이다. 유료로 바뀌어도 무료라고 간주하지 않는다.
