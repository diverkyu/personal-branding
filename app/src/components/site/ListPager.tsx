import Link from "next/link";
import type { Surface } from "@/components/ui/types";
import type { PageInfo } from "@/lib/paginate";
import styles from "./FilteredList.module.css";

/** 실제 페이지 링크를 출력해 키보드, 새 탭, 브라우저 탐색이 같은 주소를 쓴다. */
export function ListPager({ info, pageHref, surface }: {
  info: PageInfo;
  pageHref: (page: number) => string;
  surface: Surface;
}) {
  if (info.pages <= 1) return null;
  return (
    <nav className={styles.pager} aria-label="페이지 이동">
      {info.page > 1
        ? <Link href={pageHref(info.page - 1)} scroll={false} data-surface={surface}>이전</Link>
        : <span aria-disabled="true" data-surface={surface}>이전</span>}
      {Array.from({ length: info.pages }, (_, index) => index + 1).map((page) => (
        <Link key={page} href={pageHref(page)} scroll={false} aria-current={page === info.page ? "page" : undefined} aria-label={`${page}페이지`} data-surface={surface}>
          {page}
        </Link>
      ))}
      {info.page < info.pages
        ? <Link href={pageHref(info.page + 1)} scroll={false} data-surface={surface}>다음</Link>
        : <span aria-disabled="true" data-surface={surface}>다음</span>}
    </nav>
  );
}
