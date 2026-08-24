import { ImageResponse } from "next/og";
import { avatarMarkElement } from "@/lib/avatarMarkImage";
import { APP_LOGO_SEED } from "@/lib/avatarSpec";

// Required for `output: "export"` -- see icon-192/route.tsx.
export const dynamic = "force-static";

// See icon-192/route.tsx -- same reasoning, larger manifest icon size.
export async function GET() {
  return new ImageResponse(avatarMarkElement(APP_LOGO_SEED, 512, 64), { width: 512, height: 512 });
}
