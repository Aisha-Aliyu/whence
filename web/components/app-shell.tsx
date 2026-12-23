import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { signOut } from "@/app/auth/actions";
import { ApiError, listWorkspaces, signedIn } from "@/lib/api";
import { Logo } from "./chrome";
import { Icon } from "./icon";
import { SignOutButton } from "./sign-out";
import { WorkspaceLinks } from "./workspace-links";

/** Loads after the frame, so a waking API delays the list, not the page. */
async function Workspaces() {
  let workspaces: { id: string; name: string }[] | null = null;
  try {
    workspaces = (await signedIn(listWorkspaces())).map(({ id, name }) => ({ id, name }));
  } catch (error) {
    if (!(error instanceof ApiError)) throw error; // a redirect to sign in
  }
  if (!workspaces) return <p className="side-empty muted">Workspaces could not load. Reload in a minute.</p>;
  return <WorkspaceLinks workspaces={workspaces} />;
}

function Navigation({ inMenu }: { inMenu: boolean }) {
  return (
    <nav className="side-nav" aria-label="Workspaces">
      <div className="side-head">
        <Logo href="/workspaces" />
        {inMenu && (
          <button
            type="button"
            className="icon-button"
            popoverTarget="menu"
            popoverTargetAction="hide"
            aria-label="Close menu"
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      <Link href="/workspaces" className="button side-new">
        <Icon name="plus" />
        New workspace
      </Link>
      <p className="side-label">Workspaces</p>
      <Suspense
        fallback={
          <div aria-hidden="true">
            <div className="skeleton line" />
            <div className="skeleton line" />
          </div>
        }
      >
        <Workspaces />
      </Suspense>
      <form action={signOut} className="side-foot">
        <SignOutButton />
      </form>
    </nav>
  );
}

/**
 * The signed-in frame: the workspace list in a sidebar from 1024px, and behind
 * a menu button below that. The menu is a popover, so the browser handles
 * opening, Escape and closing on a tap outside, with no script of ours.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app">
      <aside className="sidebar">
        <Navigation inMenu={false} />
      </aside>
      <div className="app-main">
        <header className="topbar">
          <button type="button" className="icon-button" popoverTarget="menu" aria-label="Open menu">
            <Icon name="menu" />
          </button>
          <Logo href="/workspaces" />
        </header>
        <div id="menu" popover="auto" className="drawer">
          <Navigation inMenu />
        </div>
        {children}
      </div>
    </div>
  );
}
