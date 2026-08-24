"use client";

import { useMemo } from "react";
import { ARCHETYPE_LEAN, STAFFING_ROLE_LABEL, maxStaffForDesk, useGameState } from "@/lib/gameState";
import { CAREER_STATS_BASELINE, LEADERBOARD_EXTRA_TRADERS, OPPONENT_TRADERS, RECENT_TRENDS } from "@/lib/mockData";
import {
  PAGE_CAREER_STATS,
  PAGE_PNL,
  RESOURCE_CAPITAL,
  RESOURCE_LAND,
  RESOURCE_OVERHEAD,
  RESOURCE_REPUTATION,
  SECTION_RECENT_TRENDS,
  STAT_NETWORTH,
  VERB_ESPIONAGE,
  VERB_MARKET_MOVE,
  VERB_RAID,
} from "@/lib/terminology";
import { formatMoney } from "@/lib/format";
import { BoxSection, Mono, ProgressBar, SectionHeader, Table, td, th } from "../ui";
import type { Staffing } from "@/lib/types";

const PASSIVE_INCOME_BASE = 640;

export function PnlScreen() {
  const { player, networth, actionLog } = useGameState();

  const deskPctByRole: Record<keyof Staffing, number> = {
    analysts: player.deskAllocation.research,
    executionTraders: player.deskAllocation.execution,
    strategists: player.deskAllocation.tradingFloor,
    riskStaff: player.deskAllocation.compliance,
  };

  const headcountRows = (Object.keys(player.staffing) as (keyof Staffing)[]).map((role) => {
    const current = player.staffing[role];
    const max = maxStaffForDesk(player.scale, deskPctByRole[role]);
    return { role, label: STAFFING_ROLE_LABEL[role], current, max, unfilled: Math.max(0, max - current) };
  });
  const totalCurrent = headcountRows.reduce((sum, r) => sum + r.current, 0);
  const totalMax = headcountRows.reduce((sum, r) => sum + r.max, 0);
  const employmentRate = totalMax > 0 ? Math.round((totalCurrent / totalMax) * 100) : 0;

  const rank = useMemo(() => {
    const field = [
      { id: "you", networth },
      ...OPPONENT_TRADERS.map((t) => ({ id: t.id, networth: t.networth })),
      ...LEADERBOARD_EXTRA_TRADERS.map((t) => ({ id: t.id, networth: t.networth })),
    ].sort((a, b) => b.networth - a.networth);
    return field.findIndex((t) => t.id === "you") + 1;
  }, [networth]);

  const income = Math.round(PASSIVE_INCOME_BASE * ARCHETYPE_LEAN[player.archetype].capitalMult);

  const career = useMemo(() => {
    const attempts = (verb: string) => actionLog.filter((a) => a.verb === verb && !a.blocked).length;
    const wins = (verb: string) => actionLog.filter((a) => a.verb === verb && !a.blocked && a.success).length;
    return {
      peakNetworth: Math.max(CAREER_STATS_BASELINE.peakNetworth, player.peakNetworth),
      peakScale: Math.max(CAREER_STATS_BASELINE.peakScale, player.peakScale),
      peakReputation: Math.max(CAREER_STATS_BASELINE.peakReputation, player.peakReputation),
      raidAttempts: CAREER_STATS_BASELINE.raidAttempts + attempts(VERB_RAID),
      raidWins: CAREER_STATS_BASELINE.raidWins + wins(VERB_RAID),
      winsAgainstLargerOpponents: CAREER_STATS_BASELINE.winsAgainstLargerOpponents,
      espionageAttempts: CAREER_STATS_BASELINE.espionageAttempts + attempts(VERB_ESPIONAGE),
      espionageSuccesses: CAREER_STATS_BASELINE.espionageSuccesses + wins(VERB_ESPIONAGE),
      marketMoveAttempts: CAREER_STATS_BASELINE.marketMoveAttempts + attempts(VERB_MARKET_MOVE),
      marketMoveSuccesses: CAREER_STATS_BASELINE.marketMoveSuccesses + wins(VERB_MARKET_MOVE),
    };
  }, [actionLog, player.peakNetworth, player.peakScale, player.peakReputation]);

  return (
    <div id="pnl-statement">
      <SectionHeader
        title={PAGE_PNL}
        dek="A breakdown of this Trader's health three ways -- headcount, economy, and trend -- distinct from the live snapshot on The Terminal."
      />

      <BoxSection title="Headcount" meta={`${employmentRate}% employment rate`}>
        <Table>
          <thead>
            <tr>
              <th className={th}>Role</th>
              <th className={th}>Filled</th>
              <th className={th}>Desk capacity</th>
              <th className={th}>Unfilled</th>
            </tr>
          </thead>
          <tbody>
            {headcountRows.map((r) => (
              <tr key={r.role}>
                <td className={`${td} font-medium`}>{r.label}</td>
                <td className={`${td} font-mono tabular-nums`}>{r.current}</td>
                <td className={`${td} font-mono tabular-nums`}>{r.max}</td>
                <td className={`${td} font-mono tabular-nums ${r.unfilled > 0 ? "text-wire" : "text-text-faint"}`}>{r.unfilled}</td>
              </tr>
            ))}
          </tbody>
        </Table>
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-text-faint">Employment rate ({totalCurrent} / {totalMax} desk capacity filled)</span>
            <Mono className="text-text">{employmentRate}%</Mono>
          </div>
          <ProgressBar value={employmentRate} height={6} />
        </div>
      </BoxSection>

      <BoxSection title="Economy">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 mb-5">
          <div>
            <div className="text-xs text-text-faint mb-1">Income</div>
            <Mono className="text-2xl text-gain">+{formatMoney(income)}</Mono>
            <div className="text-xs text-text-faint mt-1">passive {RESOURCE_CAPITAL} accrual / day, archetype-adjusted</div>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_OVERHEAD} burn</div>
            <Mono className="text-2xl text-loss">-{formatMoney(player.overhead)}</Mono>
            <div className="text-xs text-text-faint mt-1">upkeep, offset by Compliance desk allocation</div>
          </div>
        </div>
        <div className="border-t border-border pt-4 grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-6">
          <div>
            <div className="text-xs text-text-faint mb-1">{STAT_NETWORTH}</div>
            <Mono className="text-lg text-text">{formatMoney(networth)}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_LAND}</div>
            <Mono className="text-lg text-text">{Math.round(player.scale).toLocaleString()}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_REPUTATION}</div>
            <Mono className="text-lg text-text">{player.reputation}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">Rank</div>
            <Mono className="text-lg text-wire">#{rank}</Mono>
          </div>
        </div>
      </BoxSection>

      <BoxSection title={SECTION_RECENT_TRENDS}>
        <Table>
          <thead>
            <tr>
              <th className={th}>Resource</th>
              <th className={th}>Yesterday</th>
              <th className={th}>This month</th>
              <th className={th}>Last month</th>
            </tr>
          </thead>
          <tbody>
            {RECENT_TRENDS.map((row) => (
              <tr key={row.resource}>
                <td className={`${td} font-medium`}>{row.resource}</td>
                {[row.yesterday, row.thisMonth, row.lastMonth].map((v, i) => (
                  <td key={i} className={`${td} font-mono tabular-nums ${v >= 0 ? "text-gain" : "text-loss"}`}>
                    {v >= 0 ? "+" : "-"}
                    {row.isMoney ? formatMoney(Math.abs(v)) : Math.abs(v).toLocaleString()}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      </BoxSection>

      <BoxSection title={PAGE_CAREER_STATS} meta="Lifetime record">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6 mb-5">
          <div>
            <div className="text-xs text-text-faint mb-1">Peak {STAT_NETWORTH}</div>
            <Mono className="text-lg text-gain">{formatMoney(career.peakNetworth)}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">Peak {RESOURCE_LAND}</div>
            <Mono className="text-lg text-text">{career.peakScale.toLocaleString()}</Mono>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">Peak {RESOURCE_REPUTATION}</div>
            <Mono className="text-lg text-text">{career.peakReputation}</Mono>
          </div>
        </div>
        <Table>
          <thead>
            <tr>
              <th className={th}>Verb</th>
              <th className={th}>Attempts</th>
              <th className={th}>Successes</th>
              <th className={th}>Win rate</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={`${td} font-medium`}>{VERB_RAID}</td>
              <td className={`${td} font-mono tabular-nums`}>{career.raidAttempts.toLocaleString()}</td>
              <td className={`${td} font-mono tabular-nums`}>{career.raidWins.toLocaleString()}</td>
              <td className={`${td} font-mono tabular-nums`}>{Math.round((career.raidWins / Math.max(1, career.raidAttempts)) * 100)}%</td>
            </tr>
            <tr>
              <td className={`${td} font-medium`}>{VERB_ESPIONAGE}</td>
              <td className={`${td} font-mono tabular-nums`}>{career.espionageAttempts.toLocaleString()}</td>
              <td className={`${td} font-mono tabular-nums`}>{career.espionageSuccesses.toLocaleString()}</td>
              <td className={`${td} font-mono tabular-nums`}>{Math.round((career.espionageSuccesses / Math.max(1, career.espionageAttempts)) * 100)}%</td>
            </tr>
            <tr>
              <td className={`${td} font-medium`}>{VERB_MARKET_MOVE}</td>
              <td className={`${td} font-mono tabular-nums`}>{career.marketMoveAttempts.toLocaleString()}</td>
              <td className={`${td} font-mono tabular-nums`}>{career.marketMoveSuccesses.toLocaleString()}</td>
              <td className={`${td} font-mono tabular-nums`}>{Math.round((career.marketMoveSuccesses / Math.max(1, career.marketMoveAttempts)) * 100)}%</td>
            </tr>
          </tbody>
        </Table>
        <p className="text-text-faint text-xs mt-3 mb-0">
          {career.winsAgainstLargerOpponents.toLocaleString()} lifetime {VERB_RAID} wins against targets near the top of
          the Extraction Range. Totals blend a mocked pre-Quarter baseline with this session&apos;s live actions.
        </p>
      </BoxSection>
    </div>
  );
}
