"use client";

import { useEffect, useState } from "react";
import { useGameState } from "@/lib/gameState";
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
  RESOURCE_LAND,
  RESOURCE_OVERHEAD,
  RESOURCE_REPUTATION,
  ROLE_MANAGING_DIRECTORS,
  STAT_NETWORTH,
} from "@/lib/terminology";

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
  const cells: { label: string; value: string }[] = [
    { label: RESOURCE_CAPITAL, value: Math.round(player.capital).toLocaleString() },
    { label: RESOURCE_OVERHEAD, value: Math.round(player.overhead).toLocaleString() },
    { label: RESOURCE_ALPHA, value: Math.round(player.alpha).toLocaleString() },
    { label: RESOURCE_LAND, value: Math.round(player.scale).toLocaleString() },
    { label: STAT_NETWORTH, value: networth.toLocaleString() },
  ];
  return (
    <div className="flex items-stretch border border-border rounded-md bg-ink-raised overflow-x-auto">
      {cells.map((c, i) => (
        <div
          key={c.label}
          className={`flex flex-col justify-center px-5 py-3 min-w-[118px] shrink-0 ${i > 0 ? "border-l border-border" : ""}`}
        >
          <span className="font-mono text-[10px] tracking-[0.08em] uppercase text-text-faint mb-1">{c.label}</span>
          <span className="font-mono text-[17px] tabular-nums text-text">{c.value}</span>
        </div>
      ))}
      <div className="flex flex-col justify-center px-5 py-3 min-w-[150px] shrink-0 border-l border-border ml-auto text-right">
        <span className="font-mono text-[10px] tracking-[0.08em] uppercase text-text-faint mb-1">
          Quarter {player.quarter}
        </span>
        <span className="font-mono text-[13px] tabular-nums text-text">{player.quarterHoursRemaining}h remaining</span>
      </div>
    </div>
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
  const { player } = useGameState();

  return (
    <div className="grid min-h-screen" style={{ gridTemplateColumns: "248px 1fr" }}>
      <aside className="bg-ink-sunken border-r border-border py-7 flex flex-col gap-6 sticky top-0 h-screen overflow-y-auto">
        <div className="px-6 flex flex-col gap-1">
          <div className="font-mono text-[11px] tracking-[0.14em] text-brass uppercase">Hegemoney</div>
          <h1 className="text-[22px] -tracking-[0.01em]">Desk Terminal</h1>
          <div className="font-mono text-[11px] text-text-faint tracking-[0.02em]">
            {player.name} · {player.archetype}
          </div>
        </div>

        <nav className="flex flex-col gap-5 px-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="px-3 mb-1 font-mono text-[10px] tracking-[0.1em] uppercase text-text-faint">
                {group.label}
              </div>
              <div className="flex flex-col gap-px">
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex items-baseline gap-2.5 px-3 py-2.5 rounded text-[13.5px] text-left cursor-pointer transition-colors ${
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

        <div className="mt-auto px-6 font-mono text-[10.5px] text-text-faint leading-relaxed">
          <div>
            {RESOURCE_REPUTATION}: <span className="text-text">{player.reputation}</span>
          </div>
          <div>
            {ROLE_MANAGING_DIRECTORS}: <span className="text-text">{player.managingDirectorsTotal}</span>
          </div>
        </div>
      </aside>

      <main className="px-14 py-8 pb-24 max-w-[1180px]">
        <TopStatBar />
        <div className="flex items-center justify-between mt-2.5 mb-8">
          <span className="font-mono text-[10.5px] text-text-faint">
            {player.name} <span className="text-brass mx-1">·</span> {player.archetype}
          </span>
          <LastUpdatedIndicator />
        </div>
        {children}
      </main>
    </div>
  );
}
