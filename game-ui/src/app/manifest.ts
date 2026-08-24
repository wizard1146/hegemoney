import type { MetadataRoute } from "next";

// Required for `output: "export"` -- see src/app/icon-192/route.tsx for why.
export const dynamic = "force-static";

// Mirrors next.config.ts's basePath logic exactly -- manifest.ts returns a
// plain JSON object, which (unlike next/link or next/image) Next does not
// automatically rewrite for basePath, so icon src URLs need it by hand.
const isGithubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGithubPages ? "/hegemoney" : "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hegemoney — Desk Terminal",
    short_name: "Hegemoney",
    description: "Clickable prototype of the Hegemoney trading-desk game client.",
    start_url: `${basePath}/`,
    display: "standalone",
    background_color: "#fcfcfa",
    theme_color: "#bcdb3b",
    icons: [
      { src: `${basePath}/icon-192`, sizes: "192x192", type: "image/png" },
      { src: `${basePath}/icon-512`, sizes: "512x512", type: "image/png" },
    ],
  };
}
