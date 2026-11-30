import { notFound } from "next/navigation";
import { isShowcaseEnabled } from "@/config/showcase";
import { INSTAGRAM_KEYS, SETTINGS, resolveSettings } from "@/settings/registry";
import { InstagramFields } from "@/app/admin/(console)/settings/InstagramFields";
import { contactPropsOf } from "@/settings/social";
import { ContactSection } from "@/components/site/ContactSection";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Section } from "@/components/ui/Section";

export const metadata = { title: "소셜 설정 시험", robots: { index: false, follow: false } };
export default function SocialShowcase() {
  if (!isShowcaseEnabled(process.env)) notFound();
  const settings = resolveSettings({
    "social.instagram": "https://instagram.com/example.dive",
    "social.instagram2": "https://instagram.com/example.film",
    "social.instagram3": "https://instagram.com/example.life",
    "social.youtube": "https://youtube.com/@example",
    "social.facebook": "https://facebook.com/example",
    "social.linkedin": "https://linkedin.com/in/example",
  });
  const fields = SETTINGS.filter((field) => INSTAGRAM_KEYS.some((key) => key === field.key)).map((field, index) => ({ ...field, value: index === 0 ? settings[field.key]! : "", version: index === 0 ? 1 : 0, isDefault: index !== 0 }));
  const contact = contactPropsOf(settings);
  return <><Section tone="light"><h1>소셜 계정 시험 · 가상 데이터</h1><form id="social-fixture"><InstagramFields fields={fields} errors={{}} pending={false} /></form></Section><ContactSection {...contact} /><SiteFooter year={2026} social={contact.social} /></>;
}
