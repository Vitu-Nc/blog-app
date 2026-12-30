import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
};

export default function PrivacyPage() {
  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10 sm:py-20"
    >
      <h1 className="text-fg font-serif text-4xl">Privacy</h1>
      <div className="text-muted mt-8 space-y-6 leading-7">
        <p>
          Blog Malawi stores account email addresses and display names to
          provide sign-in and author attribution. Your display name and any
          posts you publish are shown publicly. Your email address is visible
          only to site administrators. The site also stores drafts and the
          information needed to manage posts.
        </p>
        <p>
          Reports may contain a reason, optional details, and an optional
          contact email. Report information is visible only to administrators.
          A salted hash of the reporter&apos;s IP address is retained to
          enforce report limits; the raw IP address is not stored by the
          reporting feature.
        </p>
        <p>
          A cookie is used to keep you signed in. Your theme preference is
          saved in this browser&apos;s local storage, not in a cookie. The site
          does not use cookies for advertising.
        </p>
        <p>
          Sign-in is provided by Google and GitHub. The site is hosted on
          Vercel and its data is stored with Neon. These services process data
          on the site&apos;s behalf and may keep their own technical logs.
        </p>
        <p>
          To ask what data the site holds about you, or to have it corrected or
          deleted, email{" "}
          <a
            href="mailto:blogmalawimdubz@gmail.com"
            className="text-accent underline-offset-4 hover:underline focus-visible:underline"
          >
            blogmalawimdubz@gmail.com
          </a>
          .
        </p>
        <p>Last updated: 29 December 2026.</p>
      </div>
    </main>
  );
}