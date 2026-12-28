import type { Metadata } from "next";
import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { postReports, posts } from "@/db/schema";
import { requireAdmin } from "@/lib/admin-auth";
import { resolvePostReport } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Post reports",
  robots: { index: false, follow: false },
};

function formatDate(value: Date) {
  return `${value.toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  })} UTC`;
}

export default async function AdminReportsPage() {
  const admin = await requireAdmin();
  if (!admin) notFound();

  const reports = await getDb()
    .select({
      report: postReports,
      postSlug: posts.slug,
      postTitle: posts.title,
    })
    .from(postReports)
    .innerJoin(posts, eq(postReports.postId, posts.id))
    .where(eq(postReports.status, "open"))
    .orderBy(asc(postReports.createdAt));

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-4xl flex-1 px-5 py-10 sm:px-8 sm:py-16"
    >
      <header className="border-border border-b pb-6">
        <h1 className="text-fg font-serif text-4xl">Open post reports</h1>
      </header>
      {reports.length ? (
        <ul className="divide-border divide-y">
          {reports.map(({ report, postSlug, postTitle }) => (
            <li key={report.id} className="py-6">
              <article>
                <h2 className="text-fg font-serif text-2xl">
                  <Link
                    href={`/blog/${encodeURIComponent(postSlug)}`}
                    className="underline-offset-4 hover:underline focus-visible:underline"
                  >
                    {postTitle}
                  </Link>
                </h2>
                <dl className="text-muted mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-fg font-medium">Reason</dt>
                    <dd className="mt-1 capitalize">{report.reason}</dd>
                  </div>
                  <div>
                    <dt className="text-fg font-medium">Received</dt>
                    <dd className="mt-1">{formatDate(report.createdAt)}</dd>
                  </div>
                  {report.reporterEmail && (
                    <div>
                      <dt className="text-fg font-medium">Contact email</dt>
                      <dd className="mt-1 break-all">{report.reporterEmail}</dd>
                    </div>
                  )}
                </dl>
                {report.details && (
                  <p className="text-muted mt-4 break-words whitespace-pre-wrap">
                    {report.details}
                  </p>
                )}
                <form action={resolvePostReport}>
                  <input type="hidden" name="reportId" value={report.id} />
                  <button
                    type="submit"
                    className="border-border mt-5 inline-flex min-h-12 items-center justify-center rounded-md border px-5 py-3 font-medium"
                  >
                    Mark resolved
                    <span className="sr-only">: {postTitle}</span>
                  </button>
                </form>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted mt-8">There are no open reports.</p>
      )}
    </main>
  );
}
