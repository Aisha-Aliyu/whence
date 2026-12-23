import Link from "next/link";
import { signOut } from "@/app/auth/actions";

/** Our own icons, from design/icons.svg. Decorative: the label sits next to it. */
export function Icon({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true" focusable="false">
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
}

/** The mark: two brackets around a dot, a citation around its source. */
export function Logo() {
  return (
    <Link href="/" className="logo">
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" focusable="false">
        <path d="M12 7H8v18h4M20 7h4v18h-4" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle className="logo-dot" cx="16" cy="16" r="3" />
      </svg>
      Whence
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="header">
      <Logo />
      <nav className="nav" aria-label="Account">
        <Link href="/sign-in">Sign in</Link>
        <Link href="/sign-up" className="button">
          Create an account
        </Link>
      </nav>
    </header>
  );
}

export function AppHeader() {
  return (
    <header className="header">
      <Logo />
      <nav className="nav" aria-label="Main">
        <Link href="/workspaces">Workspaces</Link>
        <form action={signOut}>
          <button type="submit" className="quiet">
            Sign out
          </button>
        </form>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer">
      <p>Whence is a portfolio project by Aisha Aliyu.</p>
      <nav className="nav" aria-label="Legal">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <a href="https://github.com/Aisha-Aliyu/whence">Source code</a>
      </nav>
    </footer>
  );
}

export function Message({ error, notice }: { error?: string; notice?: string }) {
  if (error) {
    return (
      <p className="message error" role="alert">
        <Icon name="alert" />
        {error}
      </p>
    );
  }
  if (notice) {
    return (
      <p className="message success" role="status">
        <Icon name="check" />
        {notice}
      </p>
    );
  }
  return null;
}
