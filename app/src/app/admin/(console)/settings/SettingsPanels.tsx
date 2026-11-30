import { SETTINGS, SETTING_GROUPS, type SettingGroup } from "@/settings/registry";
import { SettingsGroupForm, type SettingField } from "./SettingsForm";
import { SettingsTabs } from "./SettingsTabs";
import styles from "../../admin.module.css";
import tabs from "../AdminTabs.module.css";

function Shortcut({ href, title, children }: { href: string; title: string; children: React.ReactNode }) {
  return <aside className={tabs.shortcut}><p>{children}</p><a href={href} target="_blank" rel="noopener noreferrer">{title} (새 탭)</a></aside>;
}

export function SettingsPanels({ stored }: { stored: Record<string, { value: string; version: number }> }) {
  function group(id: SettingGroup) {
    const title = SETTING_GROUPS.find(group => group.id === id)!.title;
    const fields: SettingField[] = SETTINGS.filter(setting => setting.group === id).map(setting => ({
      ...setting, value: stored[setting.key]?.value ?? setting.default,
      version: stored[setting.key]?.version ?? 0, isDefault: !stored[setting.key],
    }));
    return <section className={styles.panel} aria-labelledby={`g-${id}`}><h2 id={`g-${id}`} className={styles.h2} style={{ marginTop: 0 }}>{title}</h2><SettingsGroupForm group={id} title={title} fields={fields} /></section>;
  }
  return <SettingsTabs tabs={[
    { id: "home", title: "Home", content: <><Shortcut href="/admin/home-hero" title="홈 히어로 이미지 관리">홈 첫 화면의 이미지 후보·대표 이미지·자동 전환을 관리합니다. 문구는 아래에서 고칩니다.</Shortcut>{group("home")}</> },
    { id: "about", title: "About", content: <Shortcut href="/admin/about" title="About 본문·사진 편집">소개 제목·본문·서명·대표 사진을 편집합니다. 기존 편집 화면에서 저장 → 미리보기 → 공개 반영 순서로 적용합니다.</Shortcut> },
    { id: "story", title: "Story", content: group("story") },
    { id: "freediving", title: "Freediving", content: <><p className={tabs.help}>여행 추천 페이지의 문구를 설정합니다. 투어·장비는 <a href="/admin/contents" target="_blank" rel="noopener noreferrer">전체 콘텐츠 (새 탭)</a>, 수강 후기는 <a href="/admin/reviews" target="_blank" rel="noopener noreferrer">수강 후기 (새 탭)</a>에서 관리합니다.</p>{group("travel")}</> },
    { id: "films", title: "Films", content: group("films") },
    { id: "contact", title: "Contact", content: group("contact") },
    { id: "footer", title: "푸터", content: group("footer") },
    { id: "seo", title: "검색·공유", content: <><p className={tabs.help}>검색 제목·공유 설명·소유 확인 문구를 설정합니다. 성과·진단·검색엔진 연결 상태는 <a href="/admin/seo/connections" target="_blank" rel="noopener noreferrer">SEO 현황 (새 탭)</a>에서 확인합니다.</p>{group("seo")}</> },
  ]} />;
}
