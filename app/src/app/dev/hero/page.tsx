import { notFound } from "next/navigation";
import { isShowcaseEnabled } from "@/config/showcase";
import { HeroPickerDemo } from "./HeroPickerDemo";
import { HeroSlideshow } from "@/components/site/HeroSlideshow";
import { Section } from "@/components/ui/Section";
import { HERO_FIXTURE_MEDIA } from "./fixtures";

export const metadata = { title: "히어로 설정 시험", robots: { index: false, follow: false } };
export default function HeroShowcase() {
  if (!isShowcaseEnabled(process.env)) notFound();
  return <Section tone="light"><h1>히어로 설정 시험 · 가상 데이터</h1><HeroPickerDemo /><h2>이미지 전환 시험</h2><div style={{maxWidth:480,height:500,overflow:"hidden",borderRadius:"var(--kyu-radius-hero)"}}><HeroSlideshow images={HERO_FIXTURE_MEDIA.slice(0,3)} /></div></Section>;
}
