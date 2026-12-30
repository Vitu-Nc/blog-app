import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportForm } from "@/app/report/report-form";
import { getPublishedPostBySlug } from "@/lib/posts";
import { isValidReportPostSlug } from "@/lib/moderation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Report a post",
  robots: { index: false, follow: false },
};

type ReportPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ReportPage({ params }: ReportPageProps) {
  const { slug } = await params;
  if (!isValidReportPostSlug(slug)) notFound();

  const post = await getPublishedPostBySlug(slug);
  if (!post) notFound();

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:px-10 sm:py-20"
    >
      <Link
        href={`/blog/${encodeURIComponent(post.slug)}`}
        className="text-accent text-sm font-medium underline-offset-4 hover:underline focus-visible:underline"
      >
        &larr; Back to post
      </Link>
      <h1 className="text-fg mt-10 font-serif text-4xl">Report this post</h1>
      <p className="text-muted mt-3">
        Report: <span className="text-fg">{post.title}</span>
      </p>
      <ReportForm slug={post.slug} />
    </main>
  );
}
