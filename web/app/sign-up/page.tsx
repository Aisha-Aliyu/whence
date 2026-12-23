import type { Metadata } from "next";
import Link from "next/link";
import { signUp } from "@/app/auth/actions";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { WakeServer } from "@/components/wake";
import { AuthForm } from "@/components/forms";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <>
      <WakeServer />
      <SiteHeader />
      <main id="main" className="auth">
        <div className="auth-card">
          <h1>Create an account</h1>
          <p className="muted">
            Use any email address you can open. By creating an account you agree to the{" "}
            <Link href="/terms">terms</Link> and the <Link href="/privacy">privacy notice</Link>.
          </p>
          <AuthForm action={signUp} mode="sign-up" />
        </div>
        <p className="auth-foot muted">
          Have an account? <Link href="/sign-in">Sign in</Link>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
