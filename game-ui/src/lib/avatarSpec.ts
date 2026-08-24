/**
 * Deterministic (same seed -> same look, every time) gradient + geometric
 * pattern generator -- the shared math behind every placeholder "render" in
 * the app: trader portraits/avatars (Avatar.tsx) and now the app's own
 * logo/branding (favicon, apple touch icon, manifest icons, OG/Twitter card,
 * sidebar logo). Kept seed-agnostic and framework-agnostic on purpose so it
 * can back both a DOM <svg> (Avatar.tsx) and an ImageResponse/Satori div
 * tree (avatarMarkImage.tsx) from the exact same spec -- see NOTES.md.
 */

// Same small deterministic-PRNG shape already used in sim-app/simulation.ts
// (FNV-1a hash -> mulberry32), reused here for stylistic consistency rather
// than inventing a second one.
function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface AvatarSpec {
  hueA: number;
  hueB: number;
  angle: number;
  shapes: { cx: number; cy: number; r: number; hue: number; opacity: number; kind: "circle" | "rect" }[];
  /** Set only for the app's own logo (APP_LOGO_SEED) -- pins the background and
   * largest shape to the literal Robinhood Chain-esque green instead of a
   * random hue, so the mark reads as branded rather than as just another
   * random trader avatar. */
  brandColor?: string;
}

/** All coordinates are on a 0-100 grid (percent-of-box), so any renderer can scale to any size. */
export function avatarSpecFor(seed: string): AvatarSpec {
  const rng = mulberry32(hashSeed(seed));
  const hueA = Math.floor(rng() * 360);
  const hueB = (hueA + 90 + Math.floor(rng() * 140)) % 360;
  const angle = Math.floor(rng() * 360);
  const shapes = Array.from({ length: 3 }, (_, i) => ({
    cx: Math.round(rng() * 100),
    cy: Math.round(rng() * 100),
    r: Math.round(14 + rng() * 26),
    hue: (hueA + 140 + i * 45 + Math.floor(rng() * 40)) % 360,
    opacity: 0.28 + rng() * 0.32,
    kind: rng() > 0.5 ? ("circle" as const) : ("rect" as const),
  }));
  const brandColor = seed === APP_LOGO_SEED ? BRAND_GREEN : undefined;
  return { hueA, hueB, angle, shapes, brandColor };
}

/**
 * The app's own logo seed -- fixed and distinct from any trader, so the
 * in-app/browser-chrome identity never shifts with whichever mock Trader
 * happens to be "current". "Hegemoney" (the project name itself) was picked
 * over a personal handle like "wizard1146" since this mark represents the
 * app, not any one person -- see NOTES.md.
 */
export const APP_LOGO_SEED = "Hegemoney";

/** Robinhood Chain-esque accent, matches the theme's --brass token. */
export const BRAND_GREEN = "#bcdb3b";
