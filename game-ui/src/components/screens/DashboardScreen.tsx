"use client";

import { contingencyStaffingBonus, useGameState } from "@/lib/gameState";
import { composeFullName } from "@/lib/identity";
import {
  GROWTH_INORGANIC,
  GROWTH_ORGANIC,
  MECHANIC_CONTINGENCY_STAFFING,
  PAGE_RD,
  PAGE_TERMINAL,
  RD_TRACKS,
  RESOURCE_LAND,
  RESOURCE_REPUTATION,
  STAT_ALERT_LEVEL,
  STAT_NETWORTH,
  STAT_TAM,
  STAT_TAM_SHORT,
  VERB_RAID,
} from "@/lib/terminology";
import { formatMoney } from "@/lib/format";
import { BoxSection, Button, Mono, ProgressBar, SectionHeader } from "../ui";
import { Avatar } from "../Avatar";
import { DESK_KEY_TO_NAME, type DeskKey } from "@/lib/types";
import { useState } from "react";

export function DashboardScreen() {
  const { player, networth, desks, staffing, actionLog, organicHeadroom, growOrganically } = useGameState();
  const [growMessage, setGrowMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const quarterPct = ((player.quarterHoursTotal - player.quarterHoursRemaining) / player.quarterHoursTotal) * 100;
  const totalStaff = staffing.analysts + staffing.executionTraders + staffing.strategists + staffing.riskStaff;
  const tamPct = (player.scale / player.tam) * 100;
  const contingencyBonus = contingencyStaffingBonus(player.capital, player.alertLevel);
  const rdAverage = Math.round(RD_TRACKS.reduce((sum, t) => sum + player.researchTracks[t], 0) / RD_TRACKS.length);

  function handleGrow() {
    const res = growOrganically();
    setGrowMessage({ ok: res.ok, text: res.message });
  }

  return (
    <div id="terminal">
      <SectionHeader
        title={PAGE_TERMINAL}
        dek={`${composeFullName(player.identity)} · ${player.archetype} archetype · originating from ${player.originCollection} · Fund member`}
        avatar={<Avatar id="terminal-portrait" seed={player.identity.coreName} size={84} shape="rounded" />}
      />

      <BoxSection title="Standing" meta={`Quarter ${player.quarter}`}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-5 md:gap-6">
          <div>
            <div className="text-xs text-text-faint mb-1">{STAT_NETWORTH}</div>
            <Mono className="text-xl md:text-2xl text-gain">{formatMoney(networth)}</Mono>
            <div className="text-xs text-text-faint mt-1">peak: {formatMoney(player.peakNetworth)}</div>
          </div>
          <div>
            <div className="text-xs text-text-faint mb-1">{RESOURCE_REPUTATION}</div>
            <Mono className={player.reputation >= 60 ? "text-gain text-xl md:text-2xl" : "text-loss text-xl md:text-2xl"}>
              {player.reputation} / 100
            </Mono>
            <div className="text-xs text-text-faint mt-1">{player.reputation >= 60 ? "in good standing" : "under scrutiny"}</div>
          </div>
          <div className="col-span-2">
            <div className="text-xs text-text-faint mb-1">Quarter progress</div>
            <div className="flex items-baseline gap-2 mb-2">
              <Mono className="text-lg">{player.quarterHoursRemaining}h</Mono>
              <span className="text-text-faint text-xs">remaining of {player.quarterHoursTotal}h</span>
            </div>
            <ProgressBar value={quarterPct} tone="wire" height={6} />
            <div className="text-xs text-text-faint mt-2">{PAGE_RD} meter (avg. across 4 tracks): {rdAverage}%</div>
          </div>
        </div>
      </BoxSection>

      <BoxSection title={RESOURCE_LAND} meta={`${STAT_TAM_SHORT} ${player.tam.toLocaleString()}`}>
        <div className="flex items-baseline justify-between flex-wrap gap-1.5 mb-2">
          <div>
            <Mono className="text-2xl text-text">{Math.round(player.scale).toLocaleString()}</Mono>
            <span className="text-text-faint text-xs ml-2">of {player.tam.toLocaleString()} {STAT_TAM_SHORT}</span>
          </div>
          <span className="text-xs text-text-faint">
            {organicHeadroom > 0 ? `${organicHeadroom.toLocaleString()} headroom left` : `${STAT_TAM_SHORT} exhausted`}
          </span>
        </div>
        <ProgressBar value={tamPct} tone={organicHeadroom > 0 ? "brass" : "loss"} height={8} />
        <p className="text-text-dim text-[13px] mt-3 mb-3">
          {organicHeadroom > 0 ? (
            <>
              {GROWTH_ORGANIC} is peaceful growth, capped by your {STAT_TAM}. Once it&apos;s exhausted, {GROWTH_INORGANIC} —
              {" "}{VERB_RAID} raids that capture a slice of a target&apos;s {RESOURCE_LAND} — becomes the only path to grow further.
            </>
          ) : (
            <>
              Your {STAT_TAM_SHORT} is exhausted -- {GROWTH_ORGANIC} is no longer available. {GROWTH_INORGANIC} via {VERB_RAID}{" "}
              is the only remaining path to grow {RESOURCE_LAND} further.
            </>
          )}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button id="grow-organically-button" onClick={handleGrow} disabled={organicHeadroom <= 0}>
            {GROWTH_ORGANIC}
          </Button>
          {growMessage && (
            <span className={`text-xs ${growMessage.ok ? "text-gain" : "text-loss"}`}>{growMessage.text}</span>
          )}
        </div>
      </BoxSection>

      <BoxSection title="Desk Allocation snapshot" meta={`${totalStaff} total headcount`}>
        <div className="flex flex-col gap-2.5">
          {(Object.keys(desks) as DeskKey[]).map((k) => (
            <div key={k} className="flex items-center gap-3">
              <div className="text-xs text-text-dim w-28 shrink-0">{DESK_KEY_TO_NAME[k]}</div>
              <ProgressBar value={desks[k]} height={6} />
              <div className="font-mono text-xs text-text w-10 text-right">{desks[k]}%</div>
            </div>
          ))}
        </div>
      </BoxSection>

      <BoxSection title={MECHANIC_CONTINGENCY_STAFFING} meta={`${STAT_ALERT_LEVEL} ${player.alertLevel}`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-6">
          <div>
            <div className="text-xs text-text-faint mb-1">{STAT_ALERT_LEVEL}</div>
            <Mono className={player.alertLevel >= 50 ? "text-loss text-xl" : "text-wire text-xl"}>{player.alertLevel} / 100</Mono>
          </div>
          <div className="flex-1 w-full">
            <ProgressBar value={player.alertLevel} tone={player.alertLevel >= 50 ? "loss" : "wire"} height={6} />
            <p className="text-text-dim text-[13px] mt-2.5 mb-0">
              Idle Capital passively converts into Execution capacity as {STAT_ALERT_LEVEL} rises with recent incoming
              activity -- currently a <span className="text-text">+{Math.round(contingencyBonus * 100)}%</span> effective
              boost to your {VERB_RAID} power, with no manual hiring required.
            </p>
          </div>
        </div>
      </BoxSection>

      <BoxSection title="Recent activity">
        {actionLog.length === 0 ? (
          <p className="text-sm text-text-dim m-0">No actions taken yet this Quarter. Head to Actions to make a move.</p>
        ) : (
          <ul className="flex flex-col gap-2.5 m-0 p-0 list-none">
            {actionLog.slice(0, 5).map((a) => (
              <li key={a.id} className="text-sm border-b border-border last:border-0 pb-2.5 last:pb-0">
                <span className={a.blocked ? "text-wire" : a.success ? "text-gain" : "text-loss"}>
                  {a.blocked ? "BLOCKED" : a.success ? "SUCCESS" : "FAILED"}
                </span>{" "}
                <span className="text-text-dim font-mono text-xs">
                  {a.verb} → {a.targetName}
                </span>
                <div className="text-text-faint text-xs mt-0.5">{a.narrative}</div>
              </li>
            ))}
          </ul>
        )}
      </BoxSection>
    </div>
  );
}
