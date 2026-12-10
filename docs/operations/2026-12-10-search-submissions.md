# 2026-12-10 검색엔진 제출 및 파비콘 보완

## 범위와 근거

사용자의 검색엔진 미실행·미확인 항목 진행 요청에 따라 기존 소유 확인된 콘솔에서 제출했다. PRD W-4와 SEO-GEO §4 D의 실제 제출·공개 후 점검이다. 파비콘 보완은 기존 KYU 아치 로고를 재사용하며 콘텐츠·DB·인증·검색 노출 정책을 바꾸지 않는다.

## 실제 콘솔 결과 (KST)

| 검색엔진 | 실행·확인 | 색인 상태와 한계 |
| --- | --- | --- |
| Google Search Console | sitemap.xml 재제출. 제출·최근 읽기 2026-12-10, 성공, 발견 24개. 홈·Story 목록·Films 목록·보홀 모아보기·영상 모아보기의 개별 색인 요청 5건 모두 우선 크롤링 대기열 접수 메시지 확인 | 홈·Story 목록은 검사 당시 색인됨. 모아보기 2개는 발견됐지만 미색인, Films 목록은 아직 알려지지 않은 URL로 표시돼 요청했다. 전체 보고서는 12/4 집계: 색인 16, noindex 제외 2. 제외 대상은 빈 equipment/reviews 목록으로 의도한 정책이다. |
| Bing Webmaster Tools | sitemap.xml 재제출. 마지막 제출·크롤링 12/10, Success, 발견 24개. 사이트맵의 24개 URL 모두 URL Submission 접수, 당일 사용 24·잔여 76 확인 | 홈 색인 검사에 11/28 robots 차단 이력이 남아 있다. Live URL 검사는 재시도 포함 결과 로드 오류. 전용 robots.txt Tester가 최신 파일을 읽고 홈페이지 Bingbot Allowed를 반환했다. 전체 재색인 완료를 뜻하지 않는다. |
| Naver Search Advisor | 기존 sitemap.xml 등록(11/28) 확인·유지. 같은 URL 재제출을 시도했지만 등록일 변경/새 성공 메시지는 확인되지 않아 재제출 성공으로 집계하지 않는다. 사이트맵의 24개 페이지를 각각 수집 요청했고 09:29:31~09:33:14 등록 내역을 확인했다. | 진단 보고서 12/8 집계는 색인 0. 수집 요청 접수와 실제 색인 완료를 구분한다. 등록된 사이트맵은 주기적으로 다시 방문하므로 삭제·재등록하지 않는다. |

대상은 당시 운영 sitemap.xml의 24개 URL이다. Google·Bing 발견 개수는 고유 색인 개수가 아니다. 이후 콘텐츠 발행으로 대상 수가 달라질 수 있다. 순위·유입 개선은 측정하지 않았다.

## 진단 경고 확인

- 공개 robots.txt는 Allow: /, 관리자·개발·API 경로만 차단하며 sitemap.xml을 가리킨다. Bingbot User-Agent의 홈페이지 HTTP 200도 확인했다. UA를 바꾼 요청은 실제 Bing 크롤러 방문 증거는 아니다.
- 네이버의 11/30 접근 불가 대상은 /favicon.ico. 일반 요청과 Yeti User-Agent 모두 HTTP 404를 재현했다.
- 기존 icon.svg와 설치용 PNG는 있으나 favicon.ico 파일이 없었다. 기존 생성기에 48px PNG를 담은 ICO 출력을 추가하고 Next.js의 src/app/favicon.ico 규약으로 제공한다. 새 의존성·외부 이미지·서버 동작을 추가하지 않는다.
- 네이버의 11/30 Alt 경고 대상은 홈. 현재 의미 있는 이미지에는 설명이 있다. 영상 링크 내부의 장식 포스터는 alt=""이고 링크 aria-label에 영상 제목이 있으므로 기존 접근성 정책을 유지한다.

## 검증

- 공통 검사 npm run check: 타입·린트·753개 테스트·운영 빌드 통과.
- Next.js 이미지 해석기로 ICO 48×48과 파일 헤더 확인. 로컬 /favicon.ico HTTP 200, image/x-icon, 619바이트. PNG 미리보기를 직접 열어 기존 남색/라임 아치 모양 확인.
- 기존 4개 PNG를 다시 생성해도 변경 없음. 화면 레이아웃 변경이 없어 전체 화면 E2E 재실행은 하지 않았다. PR의 SEO/Lighthouse 검사는 별도 확인한다.
- 배포 전 운영은 404. PR 미리보기 및 병합 후 운영 검증 결과는 해당 PR에 기록한다.

## 보안 점검(security-guidance)

Codex는 AGENTS §9.4에 따라 직접 검토했다. 고정 SVG·고정 출력 경로의 빌드 보조 스크립트와 정적 아이콘만 변경한다. 사용자 입력·외부 통신·DB·권한·시크릿·HTML 삽입 경로를 추가하지 않는다. 새 미해결 발견 없음. Claude 플러그인 실행은 해당 없음.

## 참고

- Google 재크롤링: https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl
- 네이버 사이트맵 운영: https://searchadvisor.naver.com/guide/request-feed
- 네이버 수집 요청: https://searchadvisor.naver.com/guide/request-crawl
