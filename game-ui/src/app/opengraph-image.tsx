import { ImageResponse } from "next/og";
import { ogCardElement } from "@/lib/avatarMarkImage";
import { APP_LOGO_SEED } from "@/lib/avatarSpec";

// Required for `output: "export"` -- see icon-192/route.tsx for why.
export const dynamic = "force-static";

export const alt = "Hegemoney — Desk Terminal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(ogCardElement(APP_LOGO_SEED), { ...size });
}
