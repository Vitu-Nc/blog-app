import { getPublishedPosts } from "@/lib/posts";
import { escapeXml, getRssCreatorXml } from "@/lib/rss";
import { getSiteUrl } from "@/lib/site-url";

export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const posts = await getPublishedPosts();
  const items = posts
    .map((post) => {
      const postUrl = new URL(
        `/blog/${encodeURIComponent(post.slug)}`,
        siteUrl,
      ).toString();
      const urlXml = escapeXml(postUrl);
      const authorXml = getRssCreatorXml(post.author?.displayName ?? null);

      return `<item>
  <title>${escapeXml(post.title)}</title>
  <link>${urlXml}</link>
  <guid isPermaLink="true">${urlXml}</guid>
  <description>${escapeXml(post.excerpt)}</description>
${authorXml ? `  ${authorXml}\n` : ""}  <pubDate>${escapeXml(post.publishedAt.toUTCString())}</pubDate>
</item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Blog Malawi</title>
    <link>${escapeXml(siteUrl.toString())}</link>
    <description>Stories and ideas from Malawi.</description>
    <language>en</language>
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
