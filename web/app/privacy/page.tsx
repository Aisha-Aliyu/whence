import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/chrome";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page reading">
        <h1>Privacy</h1>
        <p>Whence is a portfolio project. This page says what it keeps, where, and for how long.</p>

        <h2>What we keep</h2>
        <ul>
          <li>Your email address and a hash of your password, kept by Supabase Auth.</li>
          <li>The names of your workspaces and who belongs to them.</li>
          <li>
            The text of the documents you upload, split into passages, and a vector for each passage that makes it
            searchable. The uploaded file itself is not kept.
          </li>
        </ul>
        <p>
          Questions and answers are not stored. The server log records how many tokens each answer used, not what
          was asked.
        </p>

        <h2>Who processes it</h2>
        <ul>
          <li>Supabase stores the database and runs sign-in.</li>
          <li>Render runs the API, the server that reads the database and asks Cloudflare for answers.</li>
          <li>
            Cloudflare Workers AI turns passages and questions into vectors and writes the answers. Cloudflare says
            it does not use this content to train models.
          </li>
          <li>Vercel hosts this website.</li>
        </ul>

        <h2>Cookies</h2>
        <p>
          Only the cookies that keep you signed in, and scripts in the page cannot read them. There are no analytics
          or advertising cookies.
        </p>

        <h2>Deleting your data</h2>
        <p>
          Delete a document and its file and passages are removed from storage at once, so no new answer can use
          them. An answer already on someone&apos;s screen stays there until they reload the page. A workspace owner
          can delete the whole workspace. To delete your account, open an issue on the project&apos;s GitHub page.
        </p>

        <h2>What not to upload</h2>
        <p>
          This is a demo. Do not upload personal data about other people, health or financial records, or anything
          confidential.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
