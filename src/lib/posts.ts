import { and, desc, eq, isNotNull, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/db";
import { posts, users } from "@/db/schema";
import { isPublicPostAuthorVisible } from "@/lib/moderation";

function publishedAtFilter() {
  return and(isNotNull(posts.publishedAt), lte(posts.publishedAt, new Date()));
}

function visibleAuthorFilter() {
  return or(isNull(users.id), eq(users.status, "active"));
}

export async function getPublishedPosts() {
  const publishedPosts = await getDb()
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      publishedAt: posts.publishedAt,
      authorName: users.displayName,
      authorSlug: users.slug,
      authorStatus: users.status,
    })
    .from(posts)
    .leftJoin(users, eq(posts.authorId, users.id))
    .where(and(publishedAtFilter(), visibleAuthorFilter()))
    .orderBy(desc(posts.publishedAt));

  return publishedPosts.flatMap(
    ({ publishedAt, authorName, authorSlug, authorStatus, ...post }) =>
      publishedAt
        ? [
            {
              ...post,
              publishedAt,
              author:
                isPublicPostAuthorVisible(authorStatus) &&
                authorName &&
                authorSlug
                  ? { displayName: authorName, slug: authorSlug }
                  : null,
            },
          ]
        : [],
  );
}

export async function getPublishedSlugs() {
  return await getDb()
    .select({ slug: posts.slug })
    .from(posts)
    .leftJoin(users, eq(posts.authorId, users.id))
    .where(and(publishedAtFilter(), visibleAuthorFilter()));
}

export async function getPublishedPostBySlug(slug: string) {
  const [post] = await getDb()
    .select({
      id: posts.id,
      slug: posts.slug,
      title: posts.title,
      excerpt: posts.excerpt,
      content: posts.content,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
      authorName: users.displayName,
      authorSlug: users.slug,
      authorStatus: users.status,
    })
    .from(posts)
    .leftJoin(users, eq(posts.authorId, users.id))
    .where(
      and(eq(posts.slug, slug), publishedAtFilter(), visibleAuthorFilter()),
    )
    .limit(1);

  if (!post?.publishedAt) return undefined;

  const { publishedAt, authorName, authorSlug, authorStatus, ...rest } = post;
  return {
    ...rest,
    publishedAt,
    author:
      isPublicPostAuthorVisible(authorStatus) && authorName && authorSlug
        ? { displayName: authorName, slug: authorSlug }
        : null,
  };
}
