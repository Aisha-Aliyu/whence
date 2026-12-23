import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/chrome";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page reading">
        <h1>Terms</h1>
        <p>
          Whence is a portfolio project, offered free and as it is, with no promise that it will stay online or keep
          your data. Use it to try the product, not for work you depend on.
        </p>

        <h2>Using it fairly</h2>
        <ul>
          <li>Upload only documents you have the right to share.</li>
          <li>Do not try to reach other people&apos;s workspaces, overload the service or get around its limits.</li>
          <li>Accounts that break these rules can be deleted.</li>
        </ul>

        <h2>Answers</h2>
        <p>
          Answers come from a language model and can be wrong. Each one is meant to cite its sources: read them before
          you rely on an answer.
        </p>

        <h2>Limits</h2>
        <p>
          Each account can ask 30 questions and upload 20 files an hour, and files can be up to 4 MB. The free model
          quota is shared, so on a busy day answers can stop until midnight UTC.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
