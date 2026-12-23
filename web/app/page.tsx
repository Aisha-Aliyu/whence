import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page">
        <section className="hero">
          <h1>Answers from your team&apos;s documents, with the passage behind every claim.</h1>
          <p className="lead">
            Upload your handbooks, policies and notes, then ask in plain words. Whence answers from those
            documents only, and every sentence links to the passage it came from. When the documents do not
            say, it tells you so.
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
            <li>Upload PDF, Markdown or text files. Whence keeps their text, split into passages with page numbers.</li>
            <li>
              Ask a question. The answer streams in with a numbered citation after each sentence. Select a citation
              to read the exact passage.
            </li>
          </ol>
        </section>

        <section className="reading" aria-labelledby="limits">
          <h2 id="limits">What it will not do</h2>
          <p>
            It does not answer from general knowledge. The model is told to use only the passages it was given, and
            every citation is checked against the passages the search returned. One team&apos;s documents never appear
            in another team&apos;s answers: the database itself refuses to return them.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
