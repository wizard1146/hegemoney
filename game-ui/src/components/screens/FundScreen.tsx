"use client";

import { useGameState } from "@/lib/gameState";
import { composeFullName } from "@/lib/identity";
import { FUNDS } from "@/lib/mockData";
import { FUND_LETTERHEAD, FUND_TRACK_RECORD, RESOURCE_ALPHA, RESOURCE_CAPITAL, RESOURCE_LAND, STAT_NETWORTH } from "@/lib/terminology";
import { Badge, BoxSection, Card, Label, Mono, SectionHeader, StatTile, Table, td, th } from "../ui";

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
      </div>

      <SectionHeader title={fund.name} dek={`${fund.tag} · ${fund.joinPolicy} · ${fund.memberCount} / ${fund.memberCap} members · originating community: ${fund.originCollection ?? "Mixed"}`} />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatTile label="Aggregate Networth" value={fund.aggregateNetworth.toLocaleString()} tone="gain" />
        <StatTile label="Leaderboard rank" value={`#${fund.leaderboardRank}`} tone="wire" />
        <StatTile label={`Pooled ${RESOURCE_CAPITAL}`} value={fund.pooled.capital.toLocaleString()} />
        <StatTile label={`Pooled ${RESOURCE_LAND} / ${RESOURCE_ALPHA}`} value={`${fund.pooled.scale.toLocaleString()} / ${fund.pooled.alpha.toLocaleString()}`} />
      </div>

      <Label>Member roster</Label>
      <div className="mt-2.5 mb-8">
        <Table>
          <thead>
            <tr>
              <th className={th}>Trader</th>
              <th className={th}>Role</th>
              <th className={th}>Archetype</th>
              <th className={th}>{STAT_NETWORTH}</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {fund.members.map((m) => {
              const memberFullName = composeFullName(m.identity);
              const isYou = memberFullName === composeFullName(player.identity);
              return (
              <tr key={memberFullName}>
                <td className={`${td} font-medium`}>
                  {memberFullName} {isYou && <span className="text-brass font-mono text-[10px] ml-1.5">(you)</span>}
                </td>
                <td className={td}>{m.role}</td>
                <td className={`${td} text-text-dim`}>{m.archetype}</td>
                <td className={`${td} font-mono tabular-nums`}>{m.networth.toLocaleString()}</td>
                <td className={td}>
                  {m.active ? <Badge tone="locked">Active</Badge> : <Badge tone="tbd">Idle</Badge>}
                </td>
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
            <Mono className="text-2xl text-gain">{fund.pooled.capital.toLocaleString()}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_LAND}</div>
            <Mono className="text-2xl text-text">{fund.pooled.scale.toLocaleString()}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_ALPHA}</div>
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
                <td className={`${td} font-mono tabular-nums`}>{r.aggregateNetworth.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </BoxSection>
    </div>
  );
}
