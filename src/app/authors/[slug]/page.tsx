import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getActiveAuthorsWithPublishedPosts,
  getAuthorBySlug,
  getPublishedPostsByAuthor,
  isValidAuthorSlug,
} from "@/lib/authors";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 60;
export const dynamicParams = true;

type AuthorPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getActiveAuthorsWithPublishedPosts();
}

export async function generateMetadata({
  params,
}: AuthorPageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidAuthorSlug(slug)) notFound();

  const author = await getAuthorBySlug(slug);
  if (!author) notFound();

  const title = `${author.displayName} | Blog Malawi`;
  const description = `Published writing by ${author.displayName} on Blog Malawi.`;
  const authorUrl = new URL(
    `/authors/${encodeURIComponent(author.slug)}`,
    getSiteUrl(),
  );

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: authorUrl },
    openGraph: {
      type: "website",
      title,
      description,
      url: authorUrl,
      siteName: "Blog Malawi",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { slug } = await params;
  if (!isValidAuthorSlug(slug)) notFound();

  const author = await getAuthorBySlug(slug);
  if (!author) notFound();

  const posts = await getPublishedPostsByAuthor(author.id);

  return (
    <main
      id="main-content"
      className="mx-auto w-full max-w-3xl flex-1 px-6 py-16 sm:px-10 sm:py-24"
    >
      <header className="border-border mb-16 border-b pb-10">
        <p className="text-accent mb-5 text-sm font-medium tracking-[0.18em] uppercase">
          Author
        </p>
        <h1 className="text-fg font-serif text-5xl leading-tight tracking-tight sm:text-6xl">
          {author.displayName}
        </h1>
      </header>

      <section aria-labelledby="author-posts-heading">
        <h2
          id="author-posts-heading"
          className="text-subtle mb-8 text-sm font-semibold tracking-[0.14em] uppercase"
        >
          Published writing
        </h2>
        {posts.length > 0 ? (
          <ul className="divide-border divide-y">
            {posts.map((post) => (
              <li key={post.id} className="py-7 first:pt-0">
                <article>
                  {post.publishedAt && (
                    <time
                      dateTime={post.publishedAt.toISOString()}
                      className="text-subtle text-sm"
                    >
                      {post.publishedAt.toLocaleDateString("en-US", {
                        dateStyle: "long",
                        timeZone: "UTC",
                      })}
                    </time>
                  )}
                  <h3 className="text-fg mt-2 font-serif text-2xl leading-snug">
                    <Link
                      href={`/blog/${encodeURIComponent(post.slug)}`}
                      className="decoration-accent decoration-2 underline-offset-4 hover:underline focus-visible:underline"
                    >
                      {post.title}
                    </Link>
                  </h3>
                  <p className="text-muted mt-2 leading-7">{post.excerpt}</p>
                </article>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">There are no published posts yet.</p>
        )}
      </section>
    </main>
  );
}
