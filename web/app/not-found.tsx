import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page reading">
        <h1>Page not found</h1>
        <p>This page does not exist, or it belongs to a workspace you are not part of.</p>
        <p>
          <Link href="/">Go to the home page</Link> or <Link href="/workspaces">your workspaces</Link>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
