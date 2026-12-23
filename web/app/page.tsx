import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { WakeServer } from "@/components/wake";

export default function HomePage() {
  return (
    <>
      <WakeServer />
      <SiteHeader />
      <main id="main" className="page">
        <section className="hero">
          <h1>Ask your team&apos;s documents. Check every answer against its sources.</h1>
          <p className="lead">
            Upload your handbooks, policies and notes, then ask in plain words. Whence tells its model to answer only
            from those documents and to cite the passage behind each sentence. You can open every citation, and an
            answer with an uncited sentence says so.
          </p>
          <div className="actions">
            <Link href="/sign-up" className="button primary">
              Create an account
            </Link>
            <Link href="/sign-in" className="button">
              Sign in
            </Link>
          </div>
        </section>

        <section className="reading" aria-labelledby="how">
          <h2 id="how">How it works</h2>
          <ol className="steps">
            <li>Create a workspace for your team. Only its members can see what is in it.</li>
            <li>
              Upload PDF, Markdown or text files. Whence keeps their text as passages, with page numbers for PDFs and
              section headings for Markdown.
            </li>
            <li>
              Ask a question. The answer streams in with numbered citations. Select one to read the exact passage.
              When the documents do not cover the question, Whence is told to say so and shows the closest passages.
            </li>
          </ol>
        </section>

        <section className="reading" aria-labelledby="limits">
          <h2 id="limits">What to expect</h2>
          <p>
            Answers come from a language model, so they can be wrong. The model is told to use only the passages it
            was given, and every citation it writes is checked against the passages the search returned. One
            team&apos;s documents never reach another team&apos;s answers: the database itself refuses to return them.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
