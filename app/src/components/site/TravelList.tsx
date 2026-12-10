"use client";


import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useRef } from "react";
import { FilterChipGroup, type FilterOption } from "@/components/ui/FilterChip";
import { paginate, parsePage } from "@/lib/paginate";
import { ListPager } from "./ListPager";
import { TravelCard, type TravelCardData } from "./TravelCard";
import styles from "./TravelList.module.css";

interface TravelListItem extends TravelCardData {
  id: string;
}

interface TravelListProps {
  regions: FilterOption[];
  levels: FilterOption[];
  items: TravelListItem[];
  editorial?: boolean;
  listClassName?: string;
  pageSize: number;
  /** 조건에 맞는 글이 없을 때의 안내 문구. 뒤에 "필터 초기화" 버튼이 붙는다 (TRAVEL-09) */
  noMatch: string;
  /** 안내 문구의 클래스 */
  noMatchClassName?: string;
}

const ALL = "all";

/**
 * 지역·난이도 필터(TRAVEL-03·04)와 페이지 이동(TRAVEL-07). 선택은 URL(?region=, ?level=, ?page=)에 남고 두 필터는 함께 쓸 수 있다.
 * 지역이 하나뿐이거나 난이도를 쓴 글이 없으면 그 필터는 숨긴다. 모르는 값이 주소에 있으면 "전체"로 본다.
 */
export function TravelList({ regions, levels, items, editorial = false, listClassName, pageSize, noMatch, noMatchClassName }: TravelListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const controlsRef = useRef<HTMLDivElement>(null);
  const pick = (name: string, options: FilterOption[]) => {
    const raw = search.get(name) ?? ALL;
    return options.some((o) => o.value === raw) ? raw : ALL;
  };
  const region = pick("region", regions);
  const level = pick("level", levels);

  function replace(params: URLSearchParams) {
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }
  function change(name: string, next: string) {
    const params = new URLSearchParams(search.toString());
    if (next === ALL) params.delete(name);
    else params.set(name, next);
    params.delete("page"); // 필터를 바꾸면 첫 페이지로
    replace(params);
  }
  function pageHref(next: number) {
    const params = new URLSearchParams(search.toString());
    if (next <= 1) params.delete("page");
    else params.set("page", String(next));
    const qs = params.toString();
    return (qs ? `${pathname}?${qs}` : pathname) + (editorial ? "#travel-results" : "");
  }
  function reset() {
    controlsRef.current?.querySelector("button")?.focus();
    replace(new URLSearchParams());
  }

  const filtered = items.filter((i) => (region === ALL || i.region === region) && (level === ALL || i.level === level));
  const info = paginate(filtered.length, parsePage(search.get("page")), pageSize);
  const shown = filtered.slice(info.start, info.end);
  const withAll = (options: FilterOption[]) => [{ value: ALL, label: "전체" }, ...options];
  const groups = [
    { key: "region", label: "지역", options: regions, value: region, visible: regions.length > 1 },
    { key: "level", label: "난이도", options: levels, value: level, visible: levels.length > 0 },
  ].filter(({ visible }) => visible);
  const active = region !== ALL || level !== ALL;
  const spotlight = editorial && !active && info.page === 1;
  const context = new URLSearchParams();
  if (region !== ALL) context.set("region", region);
  if (level !== ALL) context.set("level", level);
  if (info.page > 1) context.set("page", String(info.page));
  const query = context.size ? `?${context}` : "";

  return (
    <>
      {groups.length ? <div ref={controlsRef} className={editorial ? styles.filters : undefined}>
        {groups.map(({ key, label, options, value }) => {
          const chips = <FilterChipGroup label={label} options={withAll(options)} value={value} onChange={(v) => change(key, v)} surface="light" />;
          return editorial ? <div key={key} className={styles.filterRow}>
            <p aria-hidden="true">{label}</p>{chips}
          </div> : <Fragment key={key}>{chips}</Fragment>;
        })}
      </div> : null}
      {editorial ? <header id="travel-results" className={styles.results}>
        <h2>여행 추천</h2>
        <div className={styles.resultTools}>
          <p role="status">{filtered.length}건</p>
          {active ? <button type="button" onClick={reset} className={styles.reset}>필터 초기화</button> : null}
        </div>
      </header> : null}
      {shown.length === 0 ? (
        <div role={editorial ? undefined : "status"} className={editorial ? styles.empty : undefined}>
          <p className={noMatchClassName}>
            {noMatch}{editorial ? null : <>{" "}
              <button type="button" onClick={reset} className={styles.reset}>
              필터 초기화
              </button>
            </>}
          </p>
        </div>
      ) : (
        <ul
          className={editorial ? styles.cards : listClassName}
          data-regular-cards={editorial ? shown.length - Number(spotlight) : undefined}
          style={{ listStyle: "none", padding: 0 }}
        >
          {shown.map(({ id, ...item }, index) => (
            <li key={id} data-travel-lead={spotlight && index === 0 ? true : undefined}>
              <TravelCard {...item} href={item.href + query} editorial={editorial} headingLevel={editorial ? 3 : 2} />
            </li>
          ))}
        </ul>
      )}
      <ListPager info={info} pageHref={pageHref} surface="light" />
    </>
  );
}
