import { ImageResponse } from "next/og";
import { avatarMarkElement } from "@/lib/avatarMarkImage";
import { APP_LOGO_SEED } from "@/lib/avatarSpec";

// Required for `output: "export"` -- see src/app/icon-192/route.tsx for why.
export const dynamic = "force-static";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(avatarMarkElement(APP_LOGO_SEED, 32), { ...size });
}
