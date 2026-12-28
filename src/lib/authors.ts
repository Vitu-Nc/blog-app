import { and, desc, eq, isNotNull, lte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { posts, users } from "@/db/schema";

const reservedAuthorSlugs = new Set([
  "admin",
  "api",
  "authors",
  "blog",
  "feed",
  "robots",
  "sitemap",
]);

const authorSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine((slug) => !reservedAuthorSlugs.has(slug));

export type PublicAuthorAttribution = {
  displayName: string;
  slug: string;
};

export function isValidAuthorSlug(slug: string): boolean {
  return authorSlugSchema.safeParse(slug).success;
}

export function getPublicAuthorAttribution(
  author: PublicAuthorAttribution | null,
  status: "active" | "disabled" = "active",
): PublicAuthorAttribution | null {
  return author && status === "active" ? author : null;
}

export async function getAuthorBySlug(slug: string) {
  const [author] = await getDb()
    .select({
      id: users.id,
      displayName: users.displayName,
      slug: users.slug,
    })
    .from(users)
    .where(and(eq(users.slug, slug), eq(users.status, "active")))
    .limit(1);

  return author;
}

export async function getPublishedPostsByAuthor(authorId: string) {
  return await getDb()
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      publishedAt: posts.publishedAt,
    })
    .from(posts)
    .innerJoin(
      users,
      and(eq(posts.authorId, users.id), eq(users.status, "active")),
    )
    .where(
      and(
        eq(posts.authorId, authorId),
        isNotNull(posts.publishedAt),
        lte(posts.publishedAt, new Date()),
      ),
    )
    .orderBy(desc(posts.publishedAt));
}

export async function getActiveAuthorsWithPublishedPosts() {
  return await getDb()
    .selectDistinct({ slug: users.slug })
    .from(users)
    .innerJoin(
      posts,
      and(
        eq(posts.authorId, users.id),
        isNotNull(posts.publishedAt),
        lte(posts.publishedAt, new Date()),
      ),
    )
    .where(eq(users.status, "active"));
}
