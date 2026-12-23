import type { Metadata } from "next";
import Link from "next/link";
import { signIn } from "@/app/auth/actions";
import { Message, SiteFooter, SiteHeader } from "@/components/chrome";
import { WakeServer } from "@/components/wake";
import { AuthForm } from "@/components/forms";
import { safePath } from "@/lib/safe-path";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; link?: string }>;
}) {
  const { next, link } = await searchParams;
  return (
    <>
      <WakeServer />
      <SiteHeader />
      <main id="main" className="auth">
        <div className="auth-card">
          <h1>Sign in</h1>
          <p className="muted">Pick up where you left off with your team&apos;s documents.</p>
          {link === "expired" && (
            <Message error="That link has expired or was already used. Sign in, or create your account again." />
          )}
          <AuthForm action={signIn} mode="sign-in" next={safePath(next)} />
        </div>
        <p className="auth-foot muted">
          No account yet? <Link href="/sign-up">Create one</Link>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
