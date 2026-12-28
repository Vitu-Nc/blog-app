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
          provide sign-in and author attribution. It stores posts and the
          information needed to manage them. Reports may contain a reason,
          optional details, and an optional contact email. A salted hash of the
          reporter&apos;s IP address is retained to enforce report limits; the
          raw IP address is not stored by the reporting feature.
        </p>
        <p>
          Cookies are used for sign-in and to remember your theme preference.
          The theme choice is saved in this browser. The site does not use
          cookies for advertising.
        </p>
        <p>
          Access to account and report information is limited to administrators.
        </p>
        <p>
          This is placeholder privacy information for a Malawi-based community
          blog, not legal advice. The site owner must review and edit it to
          reflect actual practices and applicable requirements before launch.
        </p>
      </div>
    </main>
  );
}
