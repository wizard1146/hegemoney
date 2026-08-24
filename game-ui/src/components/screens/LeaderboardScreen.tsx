"use client";

import { useMemo, useState } from "react";
import { useGameState } from "@/lib/gameState";
import { composeFullName } from "@/lib/identity";
import { FUNDS, LEADERBOARD_EXTRA_TRADERS, OPPONENT_TRADERS } from "@/lib/mockData";
import { FOUNDING_COLLECTIONS, RESOURCE_REPUTATION, STAT_NETWORTH, type FoundingCollection } from "@/lib/terminology";
import { formatMoney } from "@/lib/format";
import { Label, Mono, SectionHeader, Table, td, th } from "../ui";

type Tab = "traders" | "funds";
type CollectionFilter = "All" | FoundingCollection;

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function LeaderboardScreen() {
  const { player, networth } = useGameState();
  const [tab, setTab] = useState<Tab>("traders");
  const [filter, setFilter] = useState<CollectionFilter>("All");

  const traderRows = useMemo(() => {
    const all = [
      { id: "you", name: composeFullName(player.identity), archetype: player.archetype, fundName: "Tessellate Capital", originCollection: player.originCollection, networth, reputation: player.reputation, isYou: true },
      ...[...OPPONENT_TRADERS, ...LEADERBOARD_EXTRA_TRADERS].map((t) => ({
        id: t.id,
        name: composeFullName(t.identity),
        archetype: t.archetype,
        fundName: t.fundName,
        originCollection: t.originCollection,
        networth: t.networth,
        reputation: t.reputation,
        isYou: false,
      })),
    ]
      .filter((t) => filter === "All" || t.originCollection === filter)
      .sort((a, b) => b.networth - a.networth);
    return all;
  }, [player, networth, filter]);

  const fundRows = useMemo(() => {
    return [...FUNDS]
      .filter((f) => filter === "All" || f.originCollection === filter)
      .sort((a, b) => b.aggregateNetworth - a.aggregateNetworth);
  }, [filter]);

  return (
    <div id="leaderboard">
      <SectionHeader title="Leaderboard" dek="Ranked standings across every Trader and Fund this Quarter. Filter by originating collection to see a single founding community's field." />

      <div role="tablist" className="flex items-center gap-2 mb-5">
        <button
          id="leaderboard-tab-traders"
          role="tab"
          aria-selected={tab === "traders"}
          onClick={() => setTab("traders")}
          className={`font-mono text-xs uppercase tracking-wide px-4 py-2.5 md:py-2 rounded-md border cursor-pointer ${tab === "traders" ? "border-brass bg-ink-raised text-text" : "border-border bg-transparent text-text-dim"}`}
        >
          Traders
        </button>
        <button
          id="leaderboard-tab-funds"
          role="tab"
          aria-selected={tab === "funds"}
          onClick={() => setTab("funds")}
          className={`font-mono text-xs uppercase tracking-wide px-4 py-2.5 md:py-2 rounded-md border cursor-pointer ${tab === "funds" ? "border-brass bg-ink-raised text-text" : "border-border bg-transparent text-text-dim"}`}
        >
          Funds
        </button>
      </div>

      <div className="mb-6">
        <Label id="collection-filter-label">Filter by originating collection</Label>
        <div aria-labelledby="collection-filter-label" className="flex flex-wrap gap-2 mt-2.5">
          {(["All", ...FOUNDING_COLLECTIONS] as CollectionFilter[]).map((c) => (
            <button
              key={c}
              id={`collection-filter-${slug(c)}`}
              aria-pressed={filter === c}
              onClick={() => setFilter(c)}
              className={`font-mono text-[11px] uppercase tracking-wide px-3 py-2 md:py-1.5 rounded border cursor-pointer ${filter === c ? "border-wire text-wire" : "border-border text-text-faint hover:text-text-dim"}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {tab === "traders" ? (
        <Table>
          <thead>
            <tr>
              <th className={th}>Rank</th>
              <th className={th}>Trader</th>
              <th className={th}>Archetype</th>
              <th className={th}>Fund</th>
              <th className={th}>Origin</th>
              <th className={th}>{STAT_NETWORTH}</th>
              <th className={th}>{RESOURCE_REPUTATION}</th>
            </tr>
          </thead>
          <tbody>
            {traderRows.map((t, i) => (
              <tr key={t.id} className={t.isYou ? "bg-ink-sunken/40" : ""}>
                <td className={`${td} font-mono text-text-faint`}>#{i + 1}</td>
                <td className={`${td} font-medium`}>
                  {t.name} {t.isYou && <span className="text-brass font-mono text-[10px] ml-1.5">(you)</span>}
                </td>
                <td className={`${td} text-text-dim`}>{t.archetype}</td>
                <td className={`${td} text-text-dim`}>{t.fundName ?? "Unlisted"}</td>
                <td className={`${td} text-text-faint text-xs`}>{t.originCollection ?? "—"}</td>
                <td className={`${td} font-mono tabular-nums`}>{formatMoney(t.networth)}</td>
                <td className={`${td} font-mono tabular-nums`}>{t.reputation}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <Table>
          <thead>
            <tr>
              <th className={th}>Rank</th>
              <th className={th}>Fund</th>
              <th className={th}>Origin</th>
              <th className={th}>Members</th>
              <th className={th}>Aggregate {STAT_NETWORTH}</th>
            </tr>
          </thead>
          <tbody>
            {fundRows.map((f, i) => (
              <tr key={f.id} className={f.id === player.fundId ? "bg-ink-sunken/40" : ""}>
                <td className={`${td} font-mono text-text-faint`}>#{i + 1}</td>
                <td className={`${td} font-medium`}>
                  {f.name} <span className="text-text-faint font-mono text-[10px] ml-1">{f.tag}</span>
                  {f.id === player.fundId && <span className="text-brass font-mono text-[10px] ml-1.5">(yours)</span>}
                </td>
                <td className={`${td} text-text-faint text-xs`}>{f.originCollection ?? "Mixed"}</td>
                <td className={`${td} font-mono tabular-nums`}>{f.memberCount} / {f.memberCap}</td>
                <td className={`${td} font-mono tabular-nums`}>
                  <Mono className="text-gain">{formatMoney(f.aggregateNetworth)}</Mono>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
