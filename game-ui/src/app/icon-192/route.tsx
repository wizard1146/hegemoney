import { ImageResponse } from "next/og";
import { avatarMarkElement } from "@/lib/avatarMarkImage";
import { APP_LOGO_SEED } from "@/lib/avatarSpec";

// Required for `output: "export"` -- without this, `next build` fails with
// "dynamic = force-static/revalidate not configured" for this route. Fully
// deterministic output (fixed seed, no request data), so force-static is
// exactly right, not a workaround.
export const dynamic = "force-static";

// Plain Route Handler (not the icon.tsx/apple-icon.tsx metadata convention)
// so this has a fixed, predictable URL for manifest.ts's icons array to
// reference directly -- the metadata-convention routes' generated URLs
// aren't meant to be hand-referenced elsewhere.
export async function GET() {
  return new ImageResponse(avatarMarkElement(APP_LOGO_SEED, 192, 24), { width: 192, height: 192 });
}
