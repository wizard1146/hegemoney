import { ImageResponse } from "next/og";
import { avatarMarkElement } from "@/lib/avatarMarkImage";
import { APP_LOGO_SEED } from "@/lib/avatarSpec";

// Required for `output: "export"` -- see src/app/icon-192/route.tsx for why.
export const dynamic = "force-static";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(avatarMarkElement(APP_LOGO_SEED, 180), { ...size });
}
