import Link from "next/link";
import { Icon, Mark } from "./icon";

export { Icon, Mark };

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo">
      <Mark />
      Whence
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="header">
      <Logo />
      <nav className="nav" aria-label="Account">
        <Link href="/sign-in" className="nav-link">
          Sign in
        </Link>
        <Link href="/sign-up" className="button">
          Create an account
        </Link>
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
