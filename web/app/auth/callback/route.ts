import { NextResponse, type NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";

/** The link in the confirmation email lands here with a one-time code. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const { error } = await (await supabase()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/workspaces", request.url));
  }
  return NextResponse.redirect(new URL("/sign-in?link=expired", request.url));
}
