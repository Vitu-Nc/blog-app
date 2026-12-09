import type { MetadataRoute } from "next";
import { getActiveAuthorsWithPublishedPosts } from "@/lib/authors";
import { getPublishedSlugs } from "@/lib/posts";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const publishedPosts = await getPublishedSlugs();
  const authors = await getActiveAuthorsWithPublishedPosts();

  return [
    {
      url: siteUrl.toString(),
      changeFrequency: "weekly",
    },
    ...publishedPosts.map(({ slug }) => ({
      url: new URL(`/blog/${encodeURIComponent(slug)}`, siteUrl).toString(),
      changeFrequency: "monthly" as const,
    })),
    ...authors.map(({ slug }) => ({
      url: new URL(`/authors/${encodeURIComponent(slug)}`, siteUrl).toString(),
      changeFrequency: "weekly" as const,
    })),
  ];
}
