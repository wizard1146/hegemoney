import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Hides the Next.js dev-mode route indicator badge -- this is a game-client
  // mockup, not a Next.js reference project, so that UI chrome reads as a
  // stray element rather than useful framework context.
  devIndicators: false,
};

export default nextConfig;
