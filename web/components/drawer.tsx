"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";

// Browsers from before 2024 have no popovers. There the menu stays hidden, and
// asking whether it is open would throw, so this does nothing.
function close(menu: HTMLElement | null): void {
  if (menu && Object.hasOwn(HTMLElement.prototype, "popover") && menu.matches(":popover-open")) menu.hidePopover();
}

/**
 * The phone menu. The browser opens it and closes it on Escape or a tap
 * outside. This closes it once a link inside is chosen, even a link to the page
 * already open, and after any other change of page.
 */
export function Drawer({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();

  useEffect(() => {
    close(ref.current);
  }, [path]);

  useEffect(() => {
    const menu = ref.current;
    if (!menu) return;
    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("a[href]")) close(menu);
    };
    menu.addEventListener("click", onClick);
    return () => menu.removeEventListener("click", onClick);
  }, []);

  return (
    <div id="menu" ref={ref} popover="auto" className="drawer">
      {children}
    </div>
  );
}
