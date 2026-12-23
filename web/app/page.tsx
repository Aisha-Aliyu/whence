import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/chrome";
import { Mark } from "@/components/icon";
import { WakeServer } from "@/components/wake";

export default function HomePage() {
  return (
    <>
      <WakeServer />
      <SiteHeader />
      <main id="main" className="page">
        <section className="hero">
          <div>
            <h1>Ask your team&apos;s documents. Check every answer against its sources.</h1>
            <p className="lead">
              Upload your handbooks, policies and notes, then ask in plain words. Every sentence in the answer links to
              the passage it came from, and an answer with an uncited sentence says so.
            </p>
            <div className="actions">
              <Link href="/sign-up" className="button primary">
                Create an account
              </Link>
              <Link href="/sign-in" className="button">
                Sign in
              </Link>
            </div>
          </div>
          <figure className="preview">
            <div className="preview-window" aria-hidden="true">
              <div className="preview-bar">
                <Mark size={18} />
                People team
              </div>
              <p className="question">How many days of paid leave do full-time staff get?</p>
              <div className="reply">
                <span className="reply-mark">
                  <Mark size={20} />
                </span>
                <div className="reply-body">
                  <p className="answer">
                    Full-time staff get 25 days of paid leave each year.<span className="cite">1</span>
                  </p>
                  <ul className="sources">
                    <li>
                      <span className="source">
                        <span className="source-number">1</span>
                        <span>handbook.pdf, page 4, Paid leave</span>
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            <figcaption>
              An example answer. Each number opens the exact passage it cites, here page 4 of a staff handbook.
            </figcaption>
          </figure>
        </section>

        <section className="section" aria-labelledby="how">
          <h2 id="how">How it works</h2>
          <ol className="steps">
            <li>
              <div>
                <h3>Create a workspace</h3>
                <p>One for each team. Only its members can see what is in it.</p>
              </div>
            </li>
            <li>
              <div>
                <h3>Upload documents</h3>
                <p>
                  PDF, Markdown or text files. Whence keeps their text as passages, with page numbers for PDFs and
                  section headings for Markdown.
                </p>
              </div>
            </li>
            <li>
              <div>
                <h3>Ask and check</h3>
                <p>
                  The answer streams in with numbered citations. Select one to read the exact passage. When the
                  documents do not cover the question, Whence is told to say so and shows the closest passages.
                </p>
              </div>
            </li>
          </ol>
        </section>

        <section className="section" aria-labelledby="limits">
          <h2 id="limits">What to expect</h2>
          <p className="reading">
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
