/**
 * Runtime theme/palette tool -- a dev tool for iterating on the app's
 * accent/secondary/neutral tokens against the *real* app, not isolated
 * swatches. See src/app/theme/page.tsx.
 *
 * Applying a theme sets CSS custom properties directly on <html> via
 * `element.style.setProperty(...)`, which wins over the :root rule in
 * globals.css (inline style always beats a stylesheet rule of equal
 * specificity) and persists across client-side navigation for the rest of
 * the session -- it never touches globals.css itself. Nothing here can
 * write files (static export, no backend); the Export panel's copyable CSS
 * text is how a chosen palette actually gets made permanent.
 */

export interface ThemeTokens {
  accent: string; // --brass
  accentSoft: string; // --brass-soft
  secondary: string; // --wire
  /** 0 (today's cool/muted neutrals) - 100 (warm cream/amber neutrals) */
  neutralWarmth: number;
}

export interface ThemePreset {
  id: string;
  name: string;
  blurb: string;
  tokens: ThemeTokens;
}

/**
 * Today's hardcoded globals.css values, as a ThemeTokens -- the comparison
 * baseline. Ships as the RH Lime preset's tokens with accent overridden to
 * #c9f222 (a punchy Robinhood-lean yellow-lime), per direct instruction to
 * make that the app's actual out-of-the-box look, not just a selectable
 * option. Keep this in sync with globals.css's :root block if it changes.
 */
export const CURRENT_TOKENS: ThemeTokens = {
  accent: "#c9f222",
  accentSoft: "#4cc55e",
  secondary: "#c28f1c",
  neutralWarmth: 65,
};

// --- color math -------------------------------------------------------

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let [r, g, b] = [0, 0, 0];
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/** WCAG-ish relative luminance, 0-1, used only to pick readable button text. */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Picks readable button-label text (near-white or near-black) for a given accent. */
export function onAccentFor(accentHex: string): string {
  return relativeLuminance(accentHex) > 0.42 ? "#12160f" : "#ffffff";
}

function lighten(hex: string, amount: number): string {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h, s, Math.min(96, l + amount));
}

/** Auto-derives a "soft" hover variant when a preset/manual pick doesn't supply one. */
export function autoAccentSoft(accentHex: string): string {
  return lighten(accentHex, 9);
}

// --- neutral warmth -----------------------------------------------------

interface NeutralRoleSpec {
  lightness: number;
  coolHue: number;
  coolSat: number;
  warmHue: number;
  warmSat: number;
}

const NEUTRAL_ROLES: Record<string, NeutralRoleSpec> = {
  ink: { lightness: 98.4, coolHue: 90, coolSat: 8, warmHue: 45, warmSat: 24 },
  inkRaised: { lightness: 100, coolHue: 45, coolSat: 0, warmHue: 45, warmSat: 6 },
  inkSunken: { lightness: 95, coolHue: 90, coolSat: 10, warmHue: 42, warmSat: 28 },
  border: { lightness: 88.5, coolHue: 90, coolSat: 9, warmHue: 38, warmSat: 24 },
  monoBg: { lightness: 95, coolHue: 90, coolSat: 10, warmHue: 42, warmSat: 28 },
  text: { lightness: 12, coolHue: 100, coolSat: 8, warmHue: 30, warmSat: 12 },
  textDim: { lightness: 36, coolHue: 100, coolSat: 6, warmHue: 30, warmSat: 10 },
  textFaint: { lightness: 56, coolHue: 90, coolSat: 5, warmHue: 35, warmSat: 8 },
};

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function neutralHexFor(role: keyof typeof NEUTRAL_ROLES, warmth: number): string {
  const spec = NEUTRAL_ROLES[role];
  const t = Math.max(0, Math.min(100, warmth)) / 100;
  const h = lerp(spec.coolHue, spec.warmHue, t);
  const s = lerp(spec.coolSat, spec.warmSat, t);
  return hslToHex(h, s, spec.lightness);
}

export interface ResolvedPalette {
  ink: string;
  inkRaised: string;
  inkSunken: string;
  text: string;
  textDim: string;
  textFaint: string;
  border: string;
  brass: string;
  brassSoft: string;
  wire: string;
  monoBg: string;
  onAccent: string;
}

export function resolvePalette(tokens: ThemeTokens): ResolvedPalette {
  return {
    ink: neutralHexFor("ink", tokens.neutralWarmth),
    inkRaised: neutralHexFor("inkRaised", tokens.neutralWarmth),
    inkSunken: neutralHexFor("inkSunken", tokens.neutralWarmth),
    text: neutralHexFor("text", tokens.neutralWarmth),
    textDim: neutralHexFor("textDim", tokens.neutralWarmth),
    textFaint: neutralHexFor("textFaint", tokens.neutralWarmth),
    border: neutralHexFor("border", tokens.neutralWarmth),
    brass: tokens.accent,
    brassSoft: tokens.accentSoft,
    wire: tokens.secondary,
    monoBg: neutralHexFor("monoBg", tokens.neutralWarmth),
    onAccent: onAccentFor(tokens.accent),
  };
}

/** A brighter, higher-saturation counterpart for use on a dark background. */
function darkCounterpart(hex: string, opts: { lighten: number; satBoost: number }): string {
  const { h, s, l } = hexToHsl(hex);
  return hslToHex(h, Math.min(90, s + opts.satBoost), Math.min(92, l + opts.lighten));
}

export function resolveDarkPalette(tokens: ThemeTokens): ResolvedPalette {
  // Neutral warmth mirrors: near-black backgrounds, near-white text, same hue family.
  const w = Math.max(0, Math.min(100, tokens.neutralWarmth)) / 100;
  const hue = lerp(90, 42, w);
  const sat = lerp(14, 26, w);
  const brass = darkCounterpart(tokens.accent, { lighten: 14, satBoost: 4 });
  const brassSoft = lighten(brass, 8);
  const wire = darkCounterpart(tokens.secondary, { lighten: 16, satBoost: 6 });
  return {
    ink: hslToHex(hue, sat + 4, 8),
    inkRaised: hslToHex(hue, sat + 4, 11.5),
    inkSunken: hslToHex(hue, sat + 4, 5.5),
    text: hslToHex(hue - 5, sat - 6, 91),
    textDim: hslToHex(hue - 5, sat - 8, 66),
    textFaint: hslToHex(hue - 5, sat - 8, 44),
    border: hslToHex(hue, sat, 17),
    brass,
    brassSoft,
    wire,
    monoBg: hslToHex(hue, sat + 4, 9.5),
    onAccent: onAccentFor(brass),
  };
}

// --- applying to the live DOM -------------------------------------------

const CSS_VAR_MAP: Record<keyof ResolvedPalette, string> = {
  ink: "--ink",
  inkRaised: "--ink-raised",
  inkSunken: "--ink-sunken",
  text: "--text",
  textDim: "--text-dim",
  textFaint: "--text-faint",
  border: "--border",
  brass: "--brass",
  brassSoft: "--brass-soft",
  wire: "--wire",
  monoBg: "--mono-bg",
  onAccent: "--on-accent",
};

// Module-level, not React state -- survives client-side navigation between
// routes within the same session so the theme page can pick up where a
// previous visit left off, without needing to read inline styles back out
// (neutralWarmth isn't recoverable from the resolved hex values alone).
let lastAppliedTokens: ThemeTokens = CURRENT_TOKENS;

export function getLastAppliedTokens(): ThemeTokens {
  return lastAppliedTokens;
}

export function applyThemeTokens(tokens: ThemeTokens) {
  lastAppliedTokens = tokens;
  if (typeof document === "undefined") return;
  const palette = resolvePalette(tokens);
  const root = document.documentElement.style;
  (Object.keys(palette) as (keyof ResolvedPalette)[]).forEach((key) => {
    root.setProperty(CSS_VAR_MAP[key], palette[key]);
  });
}

export function clearThemeOverrides() {
  if (typeof document === "undefined") return;
  const root = document.documentElement.style;
  Object.values(CSS_VAR_MAP).forEach((cssVar) => root.removeProperty(cssVar));
}

export function cssBlockFor(palette: ResolvedPalette, selector: string): string {
  return [
    `${selector} {`,
    `  --ink: ${palette.ink};`,
    `  --ink-raised: ${palette.inkRaised};`,
    `  --ink-sunken: ${palette.inkSunken};`,
    `  --text: ${palette.text};`,
    `  --text-dim: ${palette.textDim};`,
    `  --text-faint: ${palette.textFaint};`,
    `  --border: ${palette.border};`,
    `  --brass: ${palette.brass};`,
    `  --brass-soft: ${palette.brassSoft};`,
    `  --wire: ${palette.wire};`,
    `  --mono-bg: ${palette.monoBg};`,
    `  --on-accent: ${palette.onAccent};`,
    `}`,
  ].join("\n");
}

/** Same shape as globals.css's existing dark-mode block (media query wrapping the :root:not selector). */
export function darkCssBlockFor(palette: ResolvedPalette): string {
  const inner = cssBlockFor(palette, ':root:not([data-theme="light"])')
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
  return `@media (prefers-color-scheme: dark) {\n${inner}\n}`;
}

// --- presets --------------------------------------------------------------

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "current",
    name: "Current",
    blurb: "Today's shipped default -- RH Lime's neutrals/secondary with a punchy yellow-lime accent. Comparison baseline.",
    tokens: CURRENT_TOKENS,
  },
  {
    id: "rh-soft",
    name: "RH Soft",
    blurb: "Gentler, safer default -- warmer than Current but still restrained.",
    tokens: { accent: "#3f8f52", accentSoft: "#54a267", secondary: "#a17a1f", neutralWarmth: 35 },
  },
  {
    id: "rh-classic",
    name: "RH Classic",
    blurb: "A confident, balanced Robinhood-lean green on a warm off-white.",
    tokens: { accent: "#16a34a", accentSoft: "#2fb35d", secondary: "#b3811a", neutralWarmth: 55 },
  },
  {
    id: "rh-lime",
    name: "RH Lime",
    blurb: "Closer to RH's actual yellow-leaning brand green -- the most on-brand pick.",
    tokens: { accent: "#2fb344", accentSoft: "#4cc55e", secondary: "#c28f1c", neutralWarmth: 65 },
  },
  {
    id: "rh-bold",
    name: "RH Bold",
    blurb: "Highest saturation -- punchy, closest to RH's #00C805 at full intensity.",
    tokens: { accent: "#00a63e", accentSoft: "#1fbb52", secondary: "#c99418", neutralWarmth: 60 },
  },
];
