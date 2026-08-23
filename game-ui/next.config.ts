import type { NextConfig } from "next";

// Set by the GitHub Actions Pages workflow only -- local `next dev` (port
// 3412) and local `next build` stay unprefixed so nothing here affects the
// dev experience, only the deployed Pages build.
const isGithubPages = process.env.GITHUB_PAGES === "true";
const repoName = "hegemoney";

const nextConfig: NextConfig = {
  /* config options here */
  // Hides the Next.js dev-mode route indicator badge -- this is a game-client
  // mockup, not a Next.js reference project, so that UI chrome reads as a
  // stray element rather than useful framework context.
  devIndicators: false,

  // GitHub Pages serves this repo from https://wizard1146.github.io/hegemoney/,
  // a subpath, not the domain root -- basePath/assetPrefix make every route
  // and asset URL resolve correctly there. Static export because Pages only
  // serves static files, no Node server (this app has no API routes, so
  // nothing is lost).
  output: "export",
  basePath: isGithubPages ? `/${repoName}` : "",
  assetPrefix: isGithubPages ? `/${repoName}/` : "",
  images: { unoptimized: true },
};

export default nextConfig;
