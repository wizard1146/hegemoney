import { avatarSpecFor } from "./avatarSpec";

/**
 * Renders the same deterministic avatar spec as Avatar.tsx, but as a plain
 * flexbox/CSS div tree instead of an <svg> element tree. `ImageResponse`
 * (used by icon.tsx/apple-icon.tsx/opengraph-image.tsx/twitter-image.tsx and
 * the manifest icon routes) renders JSX through Satori, which only supports
 * a flexbox/CSS subset -- not arbitrary nested SVG elements like
 * <linearGradient>/<circle>, which is what the DOM <Avatar> uses. Same
 * spec, same visual result, a renderer Satori can actually handle. Verified
 * by reading the generated PNG output after a real build, not assumed --
 * see NOTES.md.
 */
export function avatarMarkElement(seed: string, size: number, radius: number = 0) {
  const spec = avatarSpecFor(seed);
  const largestShapeIndex = spec.shapes.reduce((best, s, i) => (s.r > spec.shapes[best].r ? i : best), 0);
  const gradient = spec.brandColor
    ? `linear-gradient(${spec.angle}deg, ${spec.brandColor}, #22270f)`
    : `linear-gradient(${spec.angle}deg, hsl(${spec.hueA}, 55%, 46%), hsl(${spec.hueB}, 48%, 28%))`;
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        position: "relative",
        borderRadius: radius,
        overflow: "hidden",
        backgroundImage: gradient,
      }}
    >
      {spec.shapes.map((s, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            position: "absolute",
            left: `${s.cx - s.r}%`,
            top: `${s.cy - s.r}%`,
            width: `${s.r * 2}%`,
            height: `${s.r * 2}%`,
            borderRadius: s.kind === "circle" ? 9999 : 0,
            backgroundColor: spec.brandColor && i === largestShapeIndex ? spec.brandColor : `hsl(${s.hue}, 65%, 60%)`,
            opacity: s.opacity,
          }}
        />
      ))}
    </div>
  );
}

/** The composed OG/Twitter card: mark + wordmark + tagline, on the app's light neutral bg. */
export function ogCardElement(seed: string) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#fcfcfa",
      }}
    >
      <div style={{ display: "flex", marginBottom: 36 }}>{avatarMarkElement(seed, 220, 44)}</div>
      <div style={{ display: "flex", fontSize: 68, fontWeight: 600, color: "#22211b" }}>Hegemoney</div>
      <div style={{ display: "flex", fontSize: 28, color: "#646254", marginTop: 14 }}>
        Desk Terminal — trading-desk hedge-fund prototype
      </div>
    </div>
  );
}
