import type { Metadata } from "next";
import { Newsreader, IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { PAGE_TERMINAL } from "@/lib/terminology";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

// Resolves relative OG/Twitter image URLs (opengraph-image.tsx,
// twitter-image.tsx) against the real deployed origin instead of Next's
// localhost:3000 fallback -- matches next.config.ts's basePath logic.
const isGithubPages = process.env.GITHUB_PAGES === "true";

export const metadata: Metadata = {
  metadataBase: new URL(isGithubPages ? "https://wizard1146.github.io/hegemoney/" : "http://localhost:3412"),
  title: `Hegemoney — ${PAGE_TERMINAL}`,
  description: "Clickable prototype of the Hegemoney trading-desk game client.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${plexSans.variable} ${plexMono.variable} h-full`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
