import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getSiteUrl } from "@/lib/site-url";
import { themeBootstrapScript } from "@/lib/theme";
import "./globals.css";

const siteName = "Blog Malawi";
const description = "Stories and ideas from Malawi.";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  description,
  openGraph: {
    type: "website",
    siteName,
    title: siteName,
    description,
  },
  twitter: {
    card: "summary",
    title: siteName,
    description,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body className="bg-bg text-fg flex min-h-full flex-col">
        <a
          href="#main-content"
          className="skip-link bg-fg text-bg fixed top-2 left-2 z-50 -translate-y-20 rounded-md px-4 py-2 focus:translate-y-0"
        >
          Skip to content
        </a>
        <header className="border-border border-b">
          <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 py-2 sm:px-10 sm:py-3">
            <div className="flex min-w-0 flex-1 items-center justify-between gap-1 sm:gap-4">
              <Link
                href="/"
                className="text-fg flex min-h-11 shrink-0 items-center font-serif text-lg font-semibold tracking-tight"
              >
                {siteName}
              </Link>
              <nav
                aria-label="Primary navigation"
                className="flex min-w-0 items-center justify-end gap-1 sm:gap-2"
              >
                <Link
                  href="/"
                  className="text-fg flex min-h-11 min-w-11 items-center justify-center rounded-md px-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:underline"
                >
                  Home
                </Link>
                <Link
                  href="/settings"
                  className="text-fg flex min-h-11 items-center justify-center rounded-md px-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:underline"
                >
                  Settings
                </Link>
                <Link
                  href="/feed.xml"
                  className="text-accent flex min-h-11 items-center justify-center rounded-md px-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:underline"
                >
                  RSS
                </Link>
              </nav>
            </div>
          </div>
        </header>
        {children}
        <footer className="border-border border-t">
          <nav
            aria-label="Legal information"
            className="mx-auto flex w-full max-w-5xl flex-wrap gap-4 px-4 py-5 sm:px-10"
          >
            <Link
              href="/terms"
              className="text-muted inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:underline"
            >
              Terms
            </Link>
            <Link
              href="/privacy"
              className="text-muted inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:underline"
            >
              Privacy
            </Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}
