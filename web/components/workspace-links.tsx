"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Icon } from "./icon";

/** The sidebar's workspace links, with the open workspace marked. */
export function WorkspaceLinks({ workspaces }: { workspaces: { id: string; name: string }[] }) {
  const path = usePathname();

  // The phone menu stays open after a tap inside it, so close it once the page changes.
  useEffect(() => {
    const menu = document.getElementById("menu");
    if (menu?.matches(":popover-open")) menu.hidePopover();
  }, [path]);

  if (workspaces.length === 0) return <p className="side-empty muted">No workspaces yet.</p>;
  return (
    <ul className="side-list">
      {workspaces.map((workspace) => {
        const href = `/workspaces/${workspace.id}`;
        const open = path === href || path.startsWith(`${href}/`);
        return (
          <li key={workspace.id}>
            <Link href={href} aria-current={open ? "page" : undefined}>
              <Icon name="workspace" />
              <span>{workspace.name}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
