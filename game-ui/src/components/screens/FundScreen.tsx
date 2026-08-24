"use client";

import { useGameState } from "@/lib/gameState";
import { composeFullName } from "@/lib/identity";
import { FUNDS } from "@/lib/mockData";
import { FUND_LETTERHEAD, FUND_TRACK_RECORD, RESOURCE_EDGE, RESOURCE_EDGE_PLURAL, RESOURCE_CAPITAL, RESOURCE_LAND, STAT_NETWORTH } from "@/lib/terminology";
import { formatMoney } from "@/lib/format";
import { BoxSection, Card, Label, Mono, SectionHeader, Table, td, th } from "../ui";

export function FundScreen() {
  const { player } = useGameState();
  const fund = FUNDS.find((f) => f.id === player.fundId) ?? FUNDS[0];

  return (
    <div id="fund">
      <div
        className="rounded-md border border-border mb-6 h-28 sm:h-36 flex items-end p-4 sm:p-5 relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, hsl(${fund.letterheadHue} 45% 30%), hsl(${fund.letterheadHue + 40} 40% 18%))`,
        }}
        title={`${FUND_LETTERHEAD} (placeholder art)`}
      >
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: "repeating-linear-gradient(45deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 14px)" }} />
        <div className="relative">
          <div className="font-mono text-[10px] tracking-[0.1em] uppercase text-white/70 mb-1">{FUND_LETTERHEAD} (placeholder)</div>
          <div className="text-white text-xl sm:text-2xl" style={{ fontFamily: "var(--font-display)" }}>{fund.name}</div>
        </div>
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-black/30 backdrop-blur-[1px] rounded px-3 py-2 sm:px-3.5 sm:py-2.5">
          <div className="font-mono text-[10px] sm:text-[11px] text-white/90 text-right leading-relaxed whitespace-nowrap">
            <div>Aggr. {STAT_NETWORTH}: <span className="text-white">{formatMoney(fund.aggregateNetworth)}</span></div>
            <div>{RESOURCE_LAND}: <span className="text-white">{fund.pooled.scale.toLocaleString()}</span></div>
            <div>{RESOURCE_EDGE_PLURAL}: <span className="text-white">{fund.pooled.alpha.toLocaleString()}</span></div>
          </div>
        </div>
      </div>

      <SectionHeader title={fund.name} dek={`[${fund.tag}] · ${fund.joinPolicy} · ${fund.memberCount} / ${fund.memberCap} members`} />

      <Label>Member roster</Label>
      <div className="mt-2.5 mb-8">
        <Table>
          <thead>
            <tr>
              <th className={th}>Trader</th>
              <th className={th}>Role</th>
              <th className={th}>Archetype</th>
              <th className={th}>Pedigree</th>
              <th className={th}>{RESOURCE_LAND}</th>
              <th className={th}>NWPA</th>
              <th className={th}>{STAT_NETWORTH}</th>
            </tr>
          </thead>
          <tbody>
            {fund.members.map((m) => {
              const memberFullName = composeFullName(m.identity);
              const isYou = memberFullName === composeFullName(player.identity);
              const nwpa = m.scale > 0 ? m.networth / m.scale : 0;
              return (
              <tr key={memberFullName}>
                <td className={`${td} font-medium`}>
                  {memberFullName} {isYou && <span className="text-brass font-mono text-[10px] ml-1.5">(you)</span>}
                </td>
                <td className={td}>{m.role}</td>
                <td className={`${td} text-text-dim`}>{m.archetype}</td>
                <td className={`${td} text-text-dim`}>{m.pedigree}</td>
                <td className={`${td} font-mono tabular-nums`}>{Math.round(m.scale).toLocaleString()}</td>
                <td className={`${td} font-mono tabular-nums`}>{nwpa.toFixed(2)}x</td>
                <td className={`${td} font-mono tabular-nums`}>{formatMoney(m.networth)}</td>
              </tr>
              );
            })}
          </tbody>
        </Table>
      </div>

      <Card className="mb-8">
        <Label>Fund pool</Label>
        <div className="flex flex-wrap gap-6 sm:gap-8 mt-3">
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_CAPITAL}</div>
            <Mono className="text-2xl text-gain">{formatMoney(fund.pooled.capital)}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_LAND}</div>
            <Mono className="text-2xl text-text">{fund.pooled.scale.toLocaleString()}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_EDGE}</div>
            <Mono className="text-2xl text-wire">{fund.pooled.alpha.toLocaleString()}</Mono>
          </div>
        </div>
      </Card>

      <BoxSection title={FUND_TRACK_RECORD} meta="Own quarter-over-quarter history">
        <p className="text-text-dim text-[13px] m-0 mb-4">
          This Fund&apos;s own leaderboard performance over past Quarters -- not a win/loss log against rivals. Fund-vs-fund
          combat doesn&apos;t exist yet, so there&apos;s nothing to log there; this is deliberately just a record of where the
          Fund itself has stood over time.
        </p>
        <Table>
          <thead>
            <tr>
              <th className={th}>Quarter</th>
              <th className={th}>Leaderboard rank</th>
              <th className={th}>Aggregate {STAT_NETWORTH}</th>
            </tr>
          </thead>
          <tbody>
            {fund.trackRecord.map((r) => (
              <tr key={r.quarter}>
                <td className={`${td} font-mono text-text-faint`}>Q{r.quarter}</td>
                <td className={`${td} font-mono tabular-nums`}>#{r.leaderboardRank}</td>
                <td className={`${td} font-mono tabular-nums`}>{formatMoney(r.aggregateNetworth)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </BoxSection>
    </div>
  );
}
