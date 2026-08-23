import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-md border border-border bg-ink-raised px-4 py-4 md:px-5 md:py-5 ${className}`}>{children}</div>
  );
}

export function SectionHeader({ title, dek, avatar }: { title: string; dek?: string; avatar?: ReactNode }) {
  const heading = (
    <div className="min-w-0">
      <h2 className="text-[26px] md:text-[32px] mb-1.5">{title}</h2>
      {dek && <p className="text-text-dim text-[14.5px] md:text-[15.5px] max-w-[62ch] m-0">{dek}</p>}
    </div>
  );
  if (!avatar) {
    return <div className="mb-6 md:mb-7">{heading}</div>;
  }
  return (
    <div className="flex items-center gap-4 md:gap-5 mb-6 md:mb-7">
      {avatar}
      {heading}
    </div>
  );
}

export function Mono({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`font-mono tabular-nums ${className}`}>{children}</span>;
}

export function Label({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <div id={id} className="font-mono text-[10.5px] tracking-[0.08em] uppercase text-text-faint">
      {children}
    </div>
  );
}

export function StatTile({
  label,
  value,
  sub,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "gain" | "loss" | "wire";
}) {
  const toneClass =
    tone === "gain" ? "text-gain" : tone === "loss" ? "text-loss" : tone === "wire" ? "text-wire" : "text-text";
  return (
    <div className="rounded-md border border-border bg-ink-raised px-4 py-4 flex flex-col gap-1.5">
      <Label>{label}</Label>
      <div className={`font-mono text-2xl tabular-nums ${toneClass}`}>{value}</div>
      {sub && <div className="text-xs text-text-faint">{sub}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = "brass",
  height = 8,
}: {
  value: number;
  max?: number;
  tone?: "brass" | "wire" | "loss";
  height?: number;
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const bg = tone === "brass" ? "bg-brass" : tone === "wire" ? "bg-wire" : "bg-loss";
  return (
    <div className="w-full rounded-full bg-ink-sunken border border-border overflow-hidden" style={{ height }}>
      <div className={`h-full ${bg} transition-all duration-300`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Badge({
  children,
  tone = "locked",
}: {
  children: ReactNode;
  tone?: "locked" | "tbd" | "risk";
}) {
  const toneClass = tone === "locked" ? "text-gain" : tone === "tbd" ? "text-brass-soft" : "text-loss";
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.06em] uppercase px-2 py-0.5 rounded border ${toneClass}`}
      style={{ borderColor: "currentColor" }}
    >
      <span className="text-[8px]">●</span>
      {children}
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled = false,
  type = "button",
  className = "",
  id,
  ariaLabel,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  id?: string;
  ariaLabel?: string;
}) {
  const base = "font-mono text-xs uppercase tracking-[0.06em] px-4 py-3 md:py-2.5 min-h-[44px] md:min-h-0 rounded-md border transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer";
  const variantClass =
    variant === "primary"
      ? "bg-brass text-on-accent border-brass hover:bg-brass-soft"
      : variant === "danger"
        ? "bg-transparent text-loss border-loss hover:bg-loss/10"
        : "bg-transparent text-text border-border hover:bg-ink-sunken";
  return (
    <button
      id={id}
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`${base} ${variantClass} ${className}`}
    >
      {children}
    </button>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto border border-border rounded-md">
      <table className="w-full border-collapse text-sm min-w-[640px]">{children}</table>
    </div>
  );
}

export const th = "text-left px-3 py-2.5 border-b border-border font-mono text-[10.5px] tracking-[0.08em] uppercase text-text-faint font-medium";
export const td = "text-left px-3 py-2.5 border-b border-border align-top";

/**
 * A dense, titled box with a header bar -- the Utopia "boxed data section"
 * pattern (Wage Rate / Military Strength / Army Availability as separate
 * bordered boxes stacked vertically, each with its own header bar) used in
 * place of a loose card grid on Dashboard and Staffing.
 */
export function BoxSection({
  title,
  meta,
  children,
  className = "",
}: {
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-md border border-border bg-ink-raised overflow-hidden mb-4 ${className}`}>
      <div className="flex items-center justify-between flex-wrap gap-1 px-4 py-2 bg-ink-sunken border-b border-border">
        <span className="font-mono text-[10.5px] tracking-[0.08em] uppercase text-text-dim">{title}</span>
        {meta && <span className="font-mono text-[10.5px] text-text-faint">{meta}</span>}
      </div>
      <div className="px-4 md:px-5 py-4 overflow-x-auto">{children}</div>
    </div>
  );
}

/**
 * Secondary horizontal tab bar within a single screen (Utopia's Military
 * page Train/Release/Draft Calculator pattern) -- distinct from the
 * top-level, grouped sidebar nav.
 */
export function SubTabs<T extends string>({
  tabs,
  active,
  onChange,
  idPrefix,
}: {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
  /** Used to generate stable per-tab ids, e.g. `${idPrefix}-tab-${tab.id}`. */
  idPrefix?: string;
}) {
  return (
    <div role="tablist" className="flex items-center gap-1 mb-6 border-b border-border overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id}
          id={idPrefix ? `${idPrefix}-tab-${t.id}` : undefined}
          role="tab"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={`shrink-0 font-mono text-xs uppercase tracking-[0.06em] px-4 py-3 md:py-2.5 -mb-px border-b-2 cursor-pointer transition-colors ${
            active === t.id
              ? "border-brass text-text"
              : "border-transparent text-text-faint hover:text-text-dim"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
