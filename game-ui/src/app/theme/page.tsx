"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CURRENT_TOKENS,
  THEME_PRESETS,
  applyThemeTokens,
  cssBlockFor,
  darkCssBlockFor,
  getLastAppliedTokens,
  resolveDarkPalette,
  resolvePalette,
  type ThemeTokens,
} from "@/lib/theme";
import { Badge, BoxSection, Button, Card, Mono, ProgressBar } from "@/components/ui";

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function HexField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  // Re-sync the local draft when `value` changes for a reason other than
  // this field's own onChange (e.g. a preset button updating every field
  // at once) -- adjusted during render rather than via an effect, per
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    setDraft(value);
  }

  const colorId = `${id}-color`;
  const textId = `${id}-hex`;

  return (
    <div>
      <label htmlFor={colorId} className="block font-mono text-[10.5px] tracking-[0.08em] uppercase text-text-faint mb-1.5">
        {label}
      </label>
      <div className="flex items-center gap-2.5">
        <input
          id={colorId}
          type="color"
          value={HEX_RE.test(draft) ? draft : value}
          onChange={(e) => {
            setDraft(e.target.value);
            onChange(e.target.value);
          }}
          className="w-10 h-10 rounded border border-border cursor-pointer bg-transparent p-0.5"
        />
        <label htmlFor={textId} className="sr-only">
          {label}, hex text entry
        </label>
        <input
          id={textId}
          type="text"
          value={draft}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            if (HEX_RE.test(next)) onChange(next);
          }}
          className={`w-28 bg-ink-sunken border rounded px-2.5 py-2.5 font-mono text-sm ${
            HEX_RE.test(draft) ? "border-border text-text" : "border-loss text-loss"
          }`}
        />
      </div>
    </div>
  );
}

function CopyBlock({ id, title, code }: { id: string; title: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="font-mono text-[10.5px] tracking-[0.08em] uppercase text-text-faint">{title}</div>
        <Button
          id={id}
          variant="secondary"
          onClick={() => {
            navigator.clipboard?.writeText(code).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="rounded-md border border-border bg-ink-sunken px-4 py-3.5 text-xs font-mono text-text overflow-x-auto whitespace-pre select-all">
        {code}
      </pre>
    </div>
  );
}

export default function ThemeToolPage() {
  // Seed local UI state from whatever was last applied this session (module
  // state, not React state -- see theme.ts) rather than resetting to
  // Current every time this route is revisited. A lazy initializer reads it
  // once on mount without needing an effect.
  const [tokens, setTokens] = useState<ThemeTokens>(() => getLastAppliedTokens());

  function apply(next: ThemeTokens) {
    setTokens(next);
    applyThemeTokens(next);
  }

  const activePresetId = THEME_PRESETS.find(
    (p) =>
      p.tokens.accent.toLowerCase() === tokens.accent.toLowerCase() &&
      p.tokens.secondary.toLowerCase() === tokens.secondary.toLowerCase() &&
      p.tokens.neutralWarmth === tokens.neutralWarmth
  )?.id;

  const lightPalette = resolvePalette(tokens);
  const darkPalette = resolveDarkPalette(tokens);

  return (
    <div id="theme-tool" className="min-h-screen bg-ink px-5 py-8 md:px-14 md:py-10 max-w-[1100px] mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
        <Link href="/" className="font-mono text-[11px] text-text-faint hover:text-brass">
          &larr; Back to app
        </Link>
        <Link href="/settings" className="font-mono text-[11px] text-text-faint hover:text-brass">
          Settings
        </Link>
      </div>

      <div className="mb-8">
        <div className="font-mono text-[11px] tracking-[0.14em] text-brass uppercase mb-1.5">Dev tool -- not part of the game</div>
        <h1 className="text-[28px] md:text-[34px] mb-2">Theme Tool</h1>
        <p className="text-text-dim text-[14.5px] md:text-[15.5px] max-w-[68ch] m-0">
          Presets and manual controls apply live to real CSS custom properties on the whole app -- pick a preset or tune
          the sliders below, then jump back to any screen to see it for real. This only changes runtime state (no
          backend, no file writes); use the Export panel at the bottom to copy the CSS block into{" "}
          <span className="font-mono text-text">globals.css</span> to make a choice permanent.
        </p>
      </div>

      <BoxSection title="Curated presets" meta="Click to apply">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {THEME_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                id={`preset-${preset.id}-button`}
                onClick={() => apply(preset.tokens)}
                className={`text-left rounded-md border px-4 py-4 cursor-pointer transition-colors ${
                  active ? "border-brass bg-ink-sunken" : "border-border bg-ink-raised hover:border-brass-soft"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[16px]" style={{ fontFamily: "var(--font-display)" }}>
                    {preset.name}
                  </span>
                  {active && <Badge tone="locked">Active</Badge>}
                </div>
                <div className="flex gap-1.5 mb-3">
                  {[preset.tokens.accent, preset.tokens.accentSoft, preset.tokens.secondary].map((c, i) => (
                    <span key={i} className="w-7 h-7 rounded border border-border" style={{ background: c }} />
                  ))}
                  <span
                    className="w-7 h-7 rounded border border-border"
                    style={{ background: `hsl(${90 - preset.tokens.neutralWarmth * 0.5} 10% 92%)` }}
                    title="neutral warmth"
                  />
                </div>
                <p className="text-text-dim text-[12.5px] m-0">{preset.blurb}</p>
              </button>
            );
          })}
        </div>
      </BoxSection>

      <BoxSection title="Manual fine-tuning" meta="Live-applies as you type">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
          <HexField
            id="accent"
            label="Accent (--brass)"
            value={tokens.accent}
            onChange={(hex) => apply({ ...tokens, accent: hex })}
          />
          <HexField
            id="accent-soft"
            label="Accent soft / hover (--brass-soft)"
            value={tokens.accentSoft}
            onChange={(hex) => apply({ ...tokens, accentSoft: hex })}
          />
          <HexField
            id="secondary"
            label="Secondary (--wire)"
            value={tokens.secondary}
            onChange={(hex) => apply({ ...tokens, secondary: hex })}
          />
          <div>
            <label htmlFor="neutral-warmth" className="block font-mono text-[10.5px] tracking-[0.08em] uppercase text-text-faint mb-1.5">
              Neutral warmth
            </label>
            <div className="flex items-center gap-3">
              <input
                id="neutral-warmth"
                type="range"
                min={0}
                max={100}
                value={tokens.neutralWarmth}
                onChange={(e) => apply({ ...tokens, neutralWarmth: Number(e.target.value) })}
                className="flex-1"
              />
              <Mono className="text-text w-10 text-right">{tokens.neutralWarmth}</Mono>
            </div>
            <p className="text-text-faint text-[12px] mt-1.5 mb-0">0 = today&apos;s cool/muted greys, 100 = warm cream.</p>
          </div>
        </div>
        <Button id="reset-to-current-button" variant="secondary" onClick={() => apply(CURRENT_TOKENS)}>
          Reset to Current
        </Button>
      </BoxSection>

      <BoxSection title="Live preview" meta="Real app components, this page">
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <Button id="preview-primary-button" onClick={() => {}}>
            Primary action
          </Button>
          <Button id="preview-secondary-button" variant="secondary" onClick={() => {}}>
            Secondary
          </Button>
          <Badge tone="locked">Unlocked</Badge>
          <Badge tone="tbd">Locked</Badge>
          <Badge tone="risk">Risk</Badge>
        </div>
        <Card className="mb-4">
          <div className="text-xs text-text-faint mb-1">Sample stat</div>
          <Mono className="text-2xl text-gain">128,450</Mono>
          <div className="mt-3">
            <ProgressBar value={64} />
          </div>
        </Card>
        <p className="text-text-dim text-[13px] m-0">
          This panel is a quick sanity check -- for the real test, use the &ldquo;Back to app&rdquo; link above and click
          around The Terminal, The Pit, or the Leaderboard.
        </p>
      </BoxSection>

      <BoxSection title="Export" meta="Paste into globals.css to make permanent">
        <div className="flex flex-col gap-5">
          <CopyBlock id="copy-light-block-button" title="Light :root block" code={cssBlockFor(lightPalette, ":root")} />
          <CopyBlock
            id="copy-dark-block-button"
            title="Dark block (proportionally derived, not hand-tuned)"
            code={darkCssBlockFor(darkPalette)}
          />
        </div>
      </BoxSection>
    </div>
  );
}
