"use client";

import Image from "next/image";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

const markdownComponents: Components = {
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      <Image
        src={src}
        alt={alt ?? ""}
        width={1200}
        height={675}
        unoptimized
        className="h-auto max-w-full rounded-lg"
      />
    ) : null,
};

export function MarkdownPreview({ content }: { content: string }) {
  return (
    <div className="markdown-content text-fg min-h-[50vh] rounded-md border p-4 text-lg leading-8">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
