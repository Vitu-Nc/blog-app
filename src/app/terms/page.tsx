import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms",
};

export default function TermsPage() {
  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10 sm:py-20"
    >
      <h1 className="text-fg font-serif text-4xl">Terms of use</h1>
      <div className="text-muted mt-8 space-y-6 leading-7">
        <p>
          Blog Malawi is a community space for sharing ideas and stories. Use it
          lawfully and respectfully, and do not post threats, harassment, hate,
          spam, private information shared without consent, or content that
          infringes another person&apos;s rights.
        </p>
        <p>
          Authors are responsible for the material they publish. The site
          administrators may review reports, restrict accounts, or remove
          material that appears to break these rules or creates a safety or
          legal concern.
        </p>
        <p>
          To request review or removal of content, use the report link on the
          post, or email{" "}
          <a
            href="mailto:blogmalawimdubz@gmail.com"
            className="text-accent underline-offset-4 hover:underline focus-visible:underline"
          >
            blogmalawimdubz@gmail.com
          </a>{" "}
          with the post URL and the reason for your request. Reports are
          reviewed by an administrator; submitting one does not guarantee
          removal.
        </p>
        {/* OPTIONAL: keep only if authors can really delete their own posts. */}
        <p>
          Authors keep the rights to what they write. By publishing here, you
          allow the site to display your work.
        </p>
        <p>Last updated: 29 December 2026.</p>
      </div>
    </main>
  );
}
