"use server";

import { redirect } from "next/navigation";
import { config } from "@/lib/config";
import { tooOften } from "@/lib/limits";
import { safePath } from "@/lib/safe-path";
import { Credentials } from "@/lib/schemas";
import { supabase } from "@/lib/supabase";

export type FormState = { error?: string; notice?: string };

const INVALID = "Enter your email and a password of 8 to 72 characters.";
const BUSY = "Too many attempts. Wait a few minutes and try again.";

function credentials(form: FormData) {
  return Credentials.safeParse({ email: form.get("email"), password: form.get("password") });
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const limited = await tooOften("sign-in");
  if (limited) return { error: limited };
  const parsed = credentials(form);
  if (!parsed.success) return { error: INVALID };
  const { error } = await (await supabase()).auth.signInWithPassword(parsed.data);
  if (error) {
    // One message for a wrong email and a wrong password, so nobody can test
    // which email addresses have accounts.
    return { error: error.status === 429 ? BUSY : "That email and password do not match an account." };
  }
  redirect(safePath(form.get("next")));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const limited = await tooOften("sign-in");
  if (limited) return { error: limited };
  const parsed = credentials(form);
  if (!parsed.success) return { error: INVALID };
  const { data, error } = await (await supabase()).auth.signUp({
    ...parsed.data,
    options: { emailRedirectTo: `${config().siteUrl}/auth/callback` },
  });
  if (error) {
    return {
      error: error.status === 429 ? BUSY : "We could not create that account. Check the email address and try again.",
    };
  }
  if (data.session) redirect("/workspaces");
  return { notice: "Check your email for a link to confirm your account, then sign in." };
}

export async function signOut(): Promise<void> {
  // Local scope clears this browser's session cookies first, so the device is
  // signed out even if the call that revokes the session at Supabase fails.
  await (await supabase()).auth.signOut({ scope: "local" });
  redirect("/");
}
