// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { AboutPortrait } from "./AboutPortrait";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it("프로필 사진 불러오기가 실패하면 빈 상자 대신 기존 일러스트를 보여 준다", () => {
  const host = document.createElement("div"); const root = createRoot(host);
  act(() => root.render(<AboutPortrait photo={{url:"/missing.webp",alt:"가상 프로필",width:400,height:500}} />));
  expect(host.querySelector('img')?.alt).toBe("가상 프로필");
  act(() => host.querySelector('img')!.dispatchEvent(new Event('error')));
  expect(host.querySelector('img')).toBeNull();
  expect(host.querySelector('svg')?.getAttribute('aria-label')).toContain("일러스트");
  act(() => root.unmount());
});
