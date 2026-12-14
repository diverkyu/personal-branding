"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import styles from "../admin.module.css";

/**
 * 상위 업무만 좌측에 두고 SEO·사이트의 세부 항목은 내부 탭에서 찾는다 (ADMIN-DESIGN §3.1).
 */
const GROUPS: { title: string; items: { href: string; label: string }[] }[] = [
  { title: "홈", items: [{ href: "/admin", label: "대시보드" }] },
  {
    title: "콘텐츠",
    items: [
      { href: "/admin/contents", label: "전체 콘텐츠" },
      { href: "/admin/schedule", label: "발행 일정" },
      { href: "/admin/taxonomy", label: "태그·카테고리" },
    ],
  },
  {
    title: "검색", items: [
      { href: "/admin/seo/overview", label: "SEO 현황" },
      { href: "/admin/seo-strategy", label: "SEO 콘텐츠 전략" },
    ],
  },
  {
    title: "운영",
    items: [
      { href: "/admin/inquiries", label: "신청·문의" },
      { href: "/admin/reviews", label: "수강 후기" },
    ],
  },
  {
    title: "자산",
    items: [
      { href: "/admin/media", label: "미디어" },
      { href: "/admin/trash", label: "휴지통" },
    ],
  },
  {
    title: "사이트",
    items: [
      { href: "/admin/settings", label: "사이트 설정" },
      { href: "/admin/legal", label: "동의·방침" },
    ],
  },
  {
    title: "시스템",
    items: [
      { href: "/admin/audit", label: "활동 기록" },
      { href: "/admin/users", label: "사용자·보안" },
    ],
  },
];

/** 기존 상세 주소도 해당 상위 메뉴를 활성화한다. */
export function adminNavCurrent(href: string, pathname: string) {
  if (href === "/admin") return pathname === href;
  if (href === "/admin/seo/overview") return pathname === "/admin/seo" || pathname.startsWith("/admin/seo/");
  if (href === "/admin/settings" && ["/admin/about", "/admin/home-hero"].some(path => pathname === path || pathname.startsWith(path + "/"))) return true;
  return pathname === href || pathname.startsWith(href + "/");
}

/** 신청 폼이나 받은 신청이 있을 때만 신청·문의 메뉴를 보인다. */
export function AdminNav({ showInquiries = true }: { showInquiries?: boolean }) {
  const pathname = usePathname();
  return <AdminNavView pathname={pathname} showInquiries={showInquiries} />;
}

export function AdminNavView({ pathname, showInquiries = true }: { pathname: string; showInquiries?: boolean }) {
  const [open, setOpen] = useState(false);
  const current = GROUPS.flatMap(group => group.items).find(item => adminNavCurrent(item.href, pathname))?.label ?? "어드민";
  const menus = GROUPS.map(group => <div key={group.title}>
    <p className={styles.navGroup}>{group.title}</p>
    {group.items.filter(item => showInquiries || item.href !== "/admin/inquiries").map(item => <Link key={item.href} href={item.href} className={styles.navLink} aria-current={adminNavCurrent(item.href, pathname) ? "page" : undefined} onClick={() => setOpen(false)}>{item.label}</Link>)}
  </div>);
  return <>
    <div className={styles.desktopNav}>{menus}</div>
    <details className={styles.mobileNav} open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>메뉴 · {current}</summary><div className={styles.mobileNavItems}>{menus}</div>
    </details>
  </>;
}
