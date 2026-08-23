import Link from "next/link";
import { BoxSection } from "@/components/ui";

const SETTINGS_SECTIONS = [
  {
    href: "/theme",
    name: "Theme Tool",
    blurb: "Preview and adjust the app's accent, secondary, and neutral palette live against the real app.",
  },
];

export default function SettingsPage() {
  return (
    <div id="settings" className="min-h-screen bg-ink px-5 py-8 md:px-14 md:py-10 max-w-[900px] mx-auto">
      <div className="mb-2">
        <Link href="/" className="font-mono text-[11px] text-text-faint hover:text-brass">
          &larr; Back to app
        </Link>
      </div>

      <div className="mb-8">
        <div className="font-mono text-[11px] tracking-[0.14em] text-brass uppercase mb-1.5">Settings</div>
        <h1 className="text-[28px] md:text-[34px] mb-2">Settings</h1>
        <p className="text-text-dim text-[14.5px] md:text-[15.5px] max-w-[68ch] m-0">
          App-level tools and preferences, separate from Trader gameplay -- Theme is the first section here.
        </p>
      </div>

      <BoxSection title="Sections">
        <nav aria-label="Settings sections" className="flex flex-col gap-3">
          {SETTINGS_SECTIONS.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="rounded-md border border-border bg-ink-raised px-4 py-4 hover:border-brass-soft transition-colors"
            >
              <div className="text-[16px] mb-1" style={{ fontFamily: "var(--font-display)" }}>
                {s.name}
              </div>
              <p className="text-text-dim text-[13px] m-0">{s.blurb}</p>
            </Link>
          ))}
        </nav>
      </BoxSection>
    </div>
  );
}
