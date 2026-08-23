"use client";

import { useId, useMemo } from "react";

/**
 * Placeholder stand-in for CONCEPT.md §2.4's reactive on-chain render.
 * Real rendering reads a trader's live token-bound-account balances at
 * `tokenURI()` time and composites art accordingly -- none of that exists
 * yet, so this generates a deterministic (same seed -> same look, every
 * time) gradient + geometric pattern instead. Not meant to look like the
 * real thing, just to mark "this is where the live render goes" and give
 * each mock trader a visually distinct identity in the meantime.
 *
 * Same generation logic backs both the large Terminal portrait and the
 * small header avatar (and anywhere else that wants one later) via this
 * one `Avatar` component, keyed by `seed` -- typically a trader's name.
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

interface AvatarSpec {
  hueA: number;
  hueB: number;
  angle: number;
  shapes: { cx: number; cy: number; r: number; hue: number; opacity: number; kind: "circle" | "rect" }[];
}

function avatarSpecFor(seed: string): AvatarSpec {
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
  return { hueA, hueB, angle, shapes };
}

export function Avatar({
  seed,
  size = 40,
  shape = "circle",
  className = "",
  id,
}: {
  seed: string;
  size?: number;
  shape?: "circle" | "rounded";
  className?: string;
  id?: string;
}) {
  const spec = useMemo(() => avatarSpecFor(seed), [seed]);
  const gradId = useId();
  const radiusClass = shape === "circle" ? "rounded-full" : "rounded-lg";

  return (
    <div
      id={id}
      role="img"
      aria-label={`${seed} placeholder avatar`}
      className={`overflow-hidden border border-border shrink-0 ${radiusClass} ${className}`}
      style={{ width: size, height: size }}
      title={`${seed} -- placeholder render, not the real on-chain art`}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id={gradId} gradientTransform={`rotate(${spec.angle} 0.5 0.5)`}>
            <stop offset="0%" stopColor={`hsl(${spec.hueA} 55% 46%)`} />
            <stop offset="100%" stopColor={`hsl(${spec.hueB} 48% 28%)`} />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill={`url(#${gradId})`} />
        {spec.shapes.map((s, i) =>
          s.kind === "circle" ? (
            <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={`hsl(${s.hue} 65% 60%)`} opacity={s.opacity} />
          ) : (
            <rect
              key={i}
              x={s.cx - s.r}
              y={s.cy - s.r}
              width={s.r * 2}
              height={s.r * 2}
              fill={`hsl(${s.hue} 65% 60%)`}
              opacity={s.opacity}
              transform={`rotate(${Math.round(s.r * 7) % 360} ${s.cx} ${s.cy})`}
            />
          )
        )}
      </svg>
    </div>
  );
}
