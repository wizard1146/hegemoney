"use client";

import { useId, useMemo } from "react";
import { avatarSpecFor } from "@/lib/avatarSpec";

/**
 * Placeholder stand-in for CONCEPT.md §2.4's reactive on-chain render.
 * Real rendering reads a trader's live token-bound-account balances at
 * `tokenURI()` time and composites art accordingly -- none of that exists
 * yet, so this generates a deterministic (same seed -> same look, every
 * time) gradient + geometric pattern instead. Not meant to look like the
 * real thing, just to mark "this is where the live render goes" and give
 * each mock trader a visually distinct identity in the meantime.
 *
 * Same generation logic (src/lib/avatarSpec.ts) backs both the large
 * Terminal portrait and the small header avatar here, and also the app's
 * own logo/favicon/OG image (src/lib/avatarMarkImage.tsx, for contexts that
 * can't render this DOM component) -- one deterministic mark, several
 * renderers.
 */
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
  const largestShapeIndex = spec.shapes.reduce((best, s, i) => (s.r > spec.shapes[best].r ? i : best), 0);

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
            <stop offset="0%" stopColor={spec.brandColor ?? `hsl(${spec.hueA} 55% 46%)`} />
            <stop offset="100%" stopColor={spec.brandColor ? "#22270f" : `hsl(${spec.hueB} 48% 28%)`} />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill={`url(#${gradId})`} />
        {spec.shapes.map((s, i) => {
          const fill = spec.brandColor && i === largestShapeIndex ? spec.brandColor : `hsl(${s.hue} 65% 60%)`;
          return s.kind === "circle" ? (
            <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill={fill} opacity={s.opacity} />
          ) : (
            <rect
              key={i}
              x={s.cx - s.r}
              y={s.cy - s.r}
              width={s.r * 2}
              height={s.r * 2}
              fill={fill}
              opacity={s.opacity}
              transform={`rotate(${Math.round(s.r * 7) % 360} ${s.cx} ${s.cy})`}
            />
          );
        })}
      </svg>
    </div>
  );
}
