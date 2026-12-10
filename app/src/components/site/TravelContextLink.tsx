"use client";

import { Suspense, type ComponentProps } from "react";
import { useSearchParams } from "next/navigation";
import { SmartLink } from "@/components/ui/SmartLink";

type LinkProps = ComponentProps<typeof SmartLink>;

function FilteredLink({ href, ...props }: LinkProps) {
  const search = useSearchParams();
  const context = new URLSearchParams();
  for (const key of ["region", "level", "page"]) {
    const value = search.get(key);
    if (value) context.set(key, value);
  }
  const [path, anchor] = href.split("#", 2);
  const query = context.size ? `?${context}` : "";
  return <SmartLink href={path + query + (anchor ? `#${anchor}` : "")} {...props} />;
}

/** 상세의 정적 HTML은 일반 링크를 제공하고, 브라우저가 주소의 목록 조건을 이어간다. */
export function TravelContextLink(props: LinkProps) {
  return <Suspense fallback={<SmartLink {...props} />}><FilteredLink {...props} /></Suspense>;
}
