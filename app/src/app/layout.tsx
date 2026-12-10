import type { Metadata, Viewport } from "next";
import { DM_Sans, Lora, Noto_Sans_KR } from "next/font/google";
import { indexingDecision, resolveSiteUrl } from "@/config/env";
import { usesEditorialDesign } from "@/config/editorial";
import { siteConfig } from "@/config/site";
import { BASE_OPEN_GRAPH, DEFAULT_SHARE_IMAGE, verificationOf } from "@/lib/seo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { listFilms } from "@/data/films";
import { listTravel } from "@/data/travel";
import { getSiteSettings } from "@/settings/read";
import { socialLinksOf } from "@/settings/social";
import { SiteFrame } from "@/components/layout/SiteFrame";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SkipLink } from "@/components/layout/SkipLink";
import "./globals.css";

// 글꼴은 빌드 때 내려받아 사이트에서 직접 제공한다 (방문자 접속 정보가 Google 로 가지 않음).
// 세 글꼴 모두 SIL OFL 1.1 — THIRD-PARTY-NOTICES.md 참고.
const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const notoSansKr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-noto-kr",
  display: "swap",
  preload: false,
});

const lora = Lora({
  subsets: ["latin"],
  style: ["italic"],
  weight: ["400"],
  variable: "--font-lora",
  display: "swap",
});

const site = resolveSiteUrl(process.env);

/** 제목·기본 설명은 사이트 설정(검색·공유)에서 온다. 설정을 읽지 못하면 기본값이다. */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
  metadataBase: site.url,
  title: { default: settings["seo.title"] ?? siteConfig.defaultTitle, template: siteConfig.titleTemplate },
  description: settings["seo.description"] ?? siteConfig.description,
  // 검색 노출은 어드민 사이트 설정 > 검색·공유에서 켠다. 운영 배포·실제 주소에서만 허용된다 (config/env.ts indexingDecision)
  robots: indexingDecision(process.env, settings["seo.indexing"]).allowed ? { index: true, follow: true } : { index: false, follow: false },
  // 공유 미리보기 기본값. canonical 은 페이지마다 pageMeta 로 단다 (lib/seo.ts)
  openGraph: { ...BASE_OPEN_GRAPH, title: settings["seo.title"] ?? siteConfig.defaultTitle, description: settings["seo.description"] ?? siteConfig.description, images: [DEFAULT_SHARE_IMAGE] },
  twitter: { card: "summary_large_image", images: [DEFAULT_SHARE_IMAGE] },
  verification: verificationOf(process.env, settings),
  // iPhone 사파리 "홈 화면에 추가": 아이콘 이름과 주소창 없는 화면 (아이콘은 app/apple-icon.png, 안드로이드는 manifest.ts)
  appleWebApp: { capable: true, title: siteConfig.name, statusBarStyle: "black" },
  };
}

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSiteSettings();
  // 공개 작품이 하나라도 있어야 메뉴에 Films 가 보인다
  const showFilms = (await listFilms()).length > 0;
  const editorial = usesEditorialDesign(process.env);
  const showTravel = editorial || (await listTravel()).length > 0;
  return (
    <html lang="ko" className={`${dmSans.variable} ${notoSansKr.variable} ${lora.variable}`}>
      <body>
        <SiteFrame editorial={editorial} skip={<SkipLink />} header={<SiteHeader editorial={editorial} showFilms={showFilms} showTravel={showTravel} />} footer={<SiteFooter editorial={editorial} showFilms={showFilms} owner={settings["footer.owner"]} social={socialLinksOf(settings)} />}>
          {children}
        </SiteFrame>
      </body>
    </html>
  );
}
