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
          post or contact the site administrators with the post URL and reason
          for your request. Reports are reviewed by an administrator; submitting
          one does not guarantee removal.
        </p>
        <p>
          These terms are a draft for this community and should be reviewed and
          adapted before being treated as final.
        </p>
      </div>
    </main>
  );
}
