import { and, desc, eq, isNotNull, lte } from "drizzle-orm";
import { getDb } from "@/db";
import { posts, users } from "@/db/schema";
import { getPublicAuthorAttribution } from "@/lib/authors";

function publishedAtFilter() {
  return and(isNotNull(posts.publishedAt), lte(posts.publishedAt, new Date()));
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
    })
    .from(posts)
    .leftJoin(
      users,
      and(eq(posts.authorId, users.id), eq(users.status, "active")),
    )
    .where(publishedAtFilter())
    .orderBy(desc(posts.publishedAt));

  return publishedPosts.flatMap(
    ({ publishedAt, authorName, authorSlug, ...post }) =>
      publishedAt
        ? [
            {
              ...post,
              publishedAt,
              author: getPublicAuthorAttribution(
                authorName && authorSlug
                  ? { displayName: authorName, slug: authorSlug }
                  : null,
              ),
            },
          ]
        : [],
  );
}

export async function getPublishedSlugs() {
  return await getDb()
    .select({ slug: posts.slug })
    .from(posts)
    .where(publishedAtFilter());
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
    })
    .from(posts)
    .leftJoin(
      users,
      and(eq(posts.authorId, users.id), eq(users.status, "active")),
    )
    .where(and(eq(posts.slug, slug), publishedAtFilter()))
    .limit(1);

  if (!post?.publishedAt) return undefined;

  const { publishedAt, authorName, authorSlug, ...rest } = post;
  return {
    ...rest,
    publishedAt,
    author: getPublicAuthorAttribution(
      authorName && authorSlug
        ? { displayName: authorName, slug: authorSlug }
        : null,
    ),
  };
}
