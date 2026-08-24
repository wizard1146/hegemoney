"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useGameState } from "@/lib/gameState";
import { composeFullName } from "@/lib/identity";
import { Avatar } from "./Avatar";
import {
  GROUP_EXECUTION_DESK,
  GROUP_FRONT_OFFICE,
  GROUP_SPECIAL_SITUATIONS,
  PAGE_BLOTTER,
  PAGE_FUND,
  PAGE_PIT,
  PAGE_PNL,
  PAGE_RD,
  PAGE_TERMINAL,
  RESOURCE_ALPHA,
  RESOURCE_CAPITAL,
  RESOURCE_CAPITAL_SHORT,
  RESOURCE_LAND,
  RESOURCE_LAND_SHORT,
  RESOURCE_OVERHEAD,
  RESOURCE_OVERHEAD_SHORT,
  RESOURCE_REPUTATION,
  ROLE_MANAGING_DIRECTORS,
  STAT_NETWORTH,
  STAT_NETWORTH_SHORT,
} from "@/lib/terminology";

/** Compact number formatting for #top-stat-bar at phone width -- 12,400 -> "12.4K". */
function formatCompact(n: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export type ViewId =
  | "dashboard"
  | "desks"
  | "staffing"
  | "actions"
  | "fund"
  | "leaderboard"
  | "progression"
  | "pnl"
  | "blotter";

interface NavItem {
  id: ViewId;
  label: string;
  fkey: string;
}

// Grouped like Utopia's actual sidebar (Throne/Kingdom/News together;
// Explore/Growth/Sciences together; Thievery/War Room/Targets separately)
// rather than one flat list -- group labels per CONCEPT.md §2.15. P&L
// Statement and The Blotter (§2.16/§2.17) join Front Office -- they're
// trend/breakdown/history reporting on the Trader's own standing, same
// cluster as Throne/Kingdom/News in real Utopia, not new Execution-Desk-
// style build screens or Special-Situations-style PvP screens.
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: GROUP_FRONT_OFFICE,
    items: [
      { id: "dashboard", label: PAGE_TERMINAL, fkey: "F1" },
      { id: "fund", label: PAGE_FUND, fkey: "F2" },
      { id: "leaderboard", label: "Leaderboard", fkey: "F3" },
      { id: "pnl", label: PAGE_PNL, fkey: "F8" },
      { id: "blotter", label: PAGE_BLOTTER, fkey: "F9" },
    ],
  },
  {
    label: GROUP_EXECUTION_DESK,
    items: [
      { id: "desks", label: "Desk Allocation", fkey: "F4" },
      { id: "staffing", label: "Staffing", fkey: "F5" },
      { id: "progression", label: PAGE_RD, fkey: "F6" },
    ],
  },
  {
    label: GROUP_SPECIAL_SITUATIONS,
    items: [{ id: "actions", label: PAGE_PIT, fkey: "F7" }],
  },
];

function formatElapsed(ms: number) {
  const s = Math.floor(ms / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

function LastUpdatedIndicator() {
  const { lastUpdated } = useGameState();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="font-mono text-[10.5px] text-text-faint">
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-brass mr-1.5 align-middle" />
      {lastUpdated === null || now === null
        ? "Current as of Quarter start -- lazy accrual, no actions taken yet this session"
        : `Current as of ${formatElapsed(now - lastUpdated)} -- lazy accrual, updates on your next action`}
    </span>
  );
}

function TopStatBar() {
  const { player, networth } = useGameState();
  const cells: { label: string; shortLabel: string; value: string; compact: string }[] = [
    { label: RESOURCE_CAPITAL, shortLabel: RESOURCE_CAPITAL_SHORT, value: Math.round(player.capital).toLocaleString(), compact: formatCompact(player.capital) },
    { label: RESOURCE_OVERHEAD, shortLabel: RESOURCE_OVERHEAD_SHORT, value: Math.round(player.overhead).toLocaleString(), compact: formatCompact(player.overhead) },
    { label: RESOURCE_ALPHA, shortLabel: RESOURCE_ALPHA, value: Math.round(player.alpha).toLocaleString(), compact: formatCompact(player.alpha) },
    { label: RESOURCE_LAND, shortLabel: RESOURCE_LAND_SHORT, value: Math.round(player.scale).toLocaleString(), compact: formatCompact(player.scale) },
    { label: STAT_NETWORTH, shortLabel: STAT_NETWORTH_SHORT, value: networth.toLocaleString(), compact: formatCompact(networth) },
  ];
  return (
    <div
      id="top-stat-bar"
      role="status"
      aria-label="Trader resource summary"
      className="flex items-stretch border border-border rounded-md bg-ink-raised"
    >
      {cells.map((c, i) => (
        <div
          key={c.label}
          className={`flex flex-1 md:flex-none flex-col justify-center items-center md:items-stretch px-1 md:px-5 py-2 md:py-3 md:min-w-[118px] ${i > 0 ? "border-l border-border" : ""}`}
        >
          <span className="font-mono text-[9px] md:text-[10px] tracking-[0.06em] md:tracking-[0.08em] uppercase text-text-faint mb-0.5 md:mb-1">
            <span className="md:hidden">{c.shortLabel}</span>
            <span className="hidden md:inline">{c.label}</span>
          </span>
          <span className="font-mono text-[12px] md:text-[17px] tabular-nums text-text">
            <span className="md:hidden">{c.compact}</span>
            <span className="hidden md:inline">{c.value}</span>
          </span>
        </div>
      ))}
      <div className="flex flex-col justify-center items-center md:items-end px-1 md:px-5 py-2 md:py-3 md:min-w-[150px] border-l border-border md:ml-auto text-center md:text-right">
        <span className="font-mono text-[9px] md:text-[10px] tracking-[0.06em] md:tracking-[0.08em] uppercase text-text-faint mb-0.5 md:mb-1">
          <span className="md:hidden">Q{player.quarter}</span>
          <span className="hidden md:inline">Quarter {player.quarter}</span>
        </span>
        <span className="font-mono text-[12px] md:text-[13px] tabular-nums text-text">
          <span className="md:hidden">{player.quarterHoursRemaining}h</span>
          <span className="hidden md:inline">{player.quarterHoursRemaining}h remaining</span>
        </span>
      </div>
    </div>
  );
}

function HamburgerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <line x1="2.5" y1="5.5" x2="17.5" y2="5.5" />
      <line x1="2.5" y1="10" x2="17.5" y2="10" />
      <line x1="2.5" y1="14.5" x2="17.5" y2="14.5" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <line x1="3" y1="3" x2="15" y2="15" />
      <line x1="15" y1="3" x2="3" y2="15" />
    </svg>
  );
}

export function AppShell({
  active,
  onNavigate,
  children,
}: {
  active: ViewId;
  onNavigate: (v: ViewId) => void;
  children: React.ReactNode;
}) {
  const { player, networth } = useGameState();
  const [navOpen, setNavOpen] = useState(false);

  function navigate(id: ViewId) {
    onNavigate(id);
    setNavOpen(false);
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen">
      {/* Mobile nav backdrop */}
      {navOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={() => setNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id="sidebar-nav"
        aria-label="Primary navigation"
        className={`bg-ink-sunken border-r border-border py-7 flex flex-col gap-6 overflow-y-auto
          fixed inset-y-0 left-0 w-[280px] z-50 transition-transform duration-200 ease-out
          ${navOpen ? "translate-x-0" : "-translate-x-full"}
          md:static md:translate-x-0 md:w-[248px] md:shrink-0 md:sticky md:top-0 md:h-screen md:z-auto`}
      >
        <div className="px-6 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <div className="font-mono text-[11px] tracking-[0.14em] text-brass uppercase">Hegemoney</div>
            <h1 className="text-[22px] -tracking-[0.01em]">Desk Terminal</h1>
            <div className="font-mono text-[11px] text-text-faint tracking-[0.02em]">
              {composeFullName(player.identity)} · {player.archetype}
            </div>
          </div>
          <button
            id="nav-close-button"
            onClick={() => setNavOpen(false)}
            aria-label="Close navigation"
            className="md:hidden text-text-faint hover:text-text p-1.5 -mr-1.5 -mt-1 cursor-pointer"
          >
            <CloseIcon />
          </button>
        </div>

        <nav id="site-nav" className="flex flex-col gap-5 px-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="px-3 mb-1 font-mono text-[10px] tracking-[0.1em] uppercase text-text-faint">
                {group.label}
              </div>
              <div className="flex flex-col gap-px">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    id={`nav-${item.id}`}
                    onClick={() => navigate(item.id)}
                    aria-current={active === item.id ? "page" : undefined}
                    className={`flex items-baseline gap-2.5 px-3 py-3 md:py-2.5 rounded text-[14px] md:text-[13.5px] text-left cursor-pointer transition-colors ${
                      active === item.id
                        ? "bg-ink-raised text-text shadow-[inset_2px_0_0_var(--brass)]"
                        : "text-text-dim hover:bg-ink-raised hover:text-text"
                    }`}
                  >
                    <span
                      className={`font-mono text-[10.5px] min-w-[22px] ${active === item.id ? "text-brass" : "text-text-faint"}`}
                    >
                      {item.fkey}
                    </span>
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Standalone, not one of the grouped nav sections above -- a real
            Next.js route (not the SPA's view-switching), pushed to the
            bottom of the nav the way settings links commonly sit apart from
            primary nav elsewhere. */}
        <div className="mt-auto px-3">
          <Link
            id="nav-settings"
            href="/settings"
            className="flex items-baseline gap-2.5 px-3 py-3 md:py-2.5 rounded text-[14px] md:text-[13.5px] text-left text-text-dim hover:bg-ink-raised hover:text-text transition-colors"
          >
            <span className="font-mono text-[10.5px] min-w-[22px] text-text-faint">--</span>
            Settings
          </Link>
        </div>

        <div className="px-6 font-mono text-[10.5px] text-text-faint leading-relaxed">
          <div>
            {RESOURCE_REPUTATION}: <span className="text-text">{player.reputation}</span>
          </div>
          <div>
            {ROLE_MANAGING_DIRECTORS}: <span className="text-text">{player.managingDirectorsTotal}</span>
          </div>
        </div>
      </aside>

      <main id="main-content" className="flex-1 min-w-0 pb-24">
        {/* Sticky header: mobile hamburger row (mobile only) + TopStatBar (always) */}
        <div id="app-header" className="sticky top-0 z-30 bg-ink border-b border-border md:border-b-0 px-4 pt-3 pb-3 md:px-14 md:pt-8 md:pb-0 max-w-[1180px]">
          <div className="flex items-center gap-3 mb-3">
            <div className="md:hidden">
              <button
                id="nav-open-button"
                onClick={() => setNavOpen(true)}
                aria-label="Open navigation"
                className="text-text p-1.5 -ml-1.5 cursor-pointer"
              >
                <HamburgerIcon />
              </button>
            </div>
            {/* Personal identity next to the personal avatar -- coreName only
                (compact), not the Fund's name (that belongs on the Fund
                screen). Positioned before #top-stat-bar, left of
                #header-avatar. See NOTES.md. */}
            <div id="trader-identity-compact" className="flex items-center gap-2 ml-auto min-w-0">
              <span className="font-mono text-[13px] text-text truncate max-w-[90px] md:max-w-[160px]">
                {player.identity.coreName}
              </span>
              <span className="font-mono text-[11px] text-text-faint shrink-0">{formatCompact(networth)}</span>
            </div>
            {/* Persistent identity avatar, GitHub-style -- stays visible even with the
                mobile nav drawer closed, same placeholder-render logic as The Terminal's portrait.
                Seeded by coreName, not the full composed name, so the avatar stays stable if a
                title/epithet ever changes independently of who the person is. */}
            <Avatar id="header-avatar" seed={player.identity.coreName} size={34} shape="circle" />
          </div>
          <TopStatBar />
        </div>

        <div className="px-4 md:px-14 max-w-[1180px]">
          <div className="flex items-center justify-between mt-2.5 mb-8 flex-wrap gap-2">
            <span className="font-mono text-[10.5px] text-text-faint">
              {composeFullName(player.identity)} <span className="text-brass mx-1">·</span> {player.archetype}
            </span>
            <LastUpdatedIndicator />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
