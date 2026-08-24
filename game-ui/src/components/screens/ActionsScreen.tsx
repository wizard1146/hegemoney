"use client";

import { useState } from "react";
import { useGameState, type ActionResult, type Verb } from "@/lib/gameState";
import { composeFullName } from "@/lib/identity";
import { formatMoney } from "@/lib/format";
import {
  PAGE_PIT,
  RESOURCE_CAPITAL,
  RESOURCE_EDGE,
  RESOURCE_EDGE_PLURAL,
  RESOURCE_LAND,
  RESOURCE_REPUTATION,
  ROLE_MANAGING_DIRECTORS,
  ROLE_MANAGING_DIRECTORS_SHORT,
  STAT_EXTRACTION_RANGE,
  STAT_NETWORTH,
  VERB_ESPIONAGE,
  VERB_MARKET_MOVE,
  VERB_RAID,
} from "@/lib/terminology";
import { Badge, BoxSection, Button, Card, Label, Mono, ProgressBar, SectionHeader, Table, td, th } from "../ui";
import type { OpponentTrader } from "@/lib/types";

const VERB_META: { verb: Verb; blurb: string; gated: boolean }[] = [
  { verb: VERB_RAID, blurb: `Takes a bounded share of a target's ${RESOURCE_CAPITAL} and ${RESOURCE_LAND}. Gated by the ${STAT_NETWORTH} matchmaking band.`, gated: true },
  { verb: VERB_ESPIONAGE, blurb: `A stealth information/resource run. Not gated by ${STAT_NETWORTH}.`, gated: false },
  { verb: VERB_MARKET_MOVE, blurb: `Buffs your position or debuffs a target, fueled by ${RESOURCE_EDGE}. Not gated by ${STAT_NETWORTH}.`, gated: false },
];

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function ActionsScreen() {
  const { player, opponents, canTarget, performAction, extractionRange, mdAvailable, mdReserved } = useGameState();
  const [selectedTarget, setSelectedTarget] = useState<OpponentTrader | null>(null);
  const [selectedVerb, setSelectedVerb] = useState<Verb>(VERB_RAID);
  const [lastResult, setLastResult] = useState<ActionResult | null>(null);

  const gatedVerb = VERB_META.find((v) => v.verb === selectedVerb)?.gated ?? false;
  const noMdAvailable = mdAvailable <= 0;

  function commit() {
    if (!selectedTarget) return;
    if (gatedVerb && !canTarget(selectedTarget)) return;
    if (noMdAvailable) return;
    const result = performAction(selectedVerb, selectedTarget);
    setLastResult(result);
  }

  return (
    <div id="the-pit">
      <SectionHeader
        title={PAGE_PIT}
        dek={`Choose a verb, choose a target, commit. The ${STAT_NETWORTH} matchmaking band only restricts targeting for the raid verb — ${VERB_ESPIONAGE} and ${VERB_MARKET_MOVE} are open to any target.`}
      />

      <BoxSection title={ROLE_MANAGING_DIRECTORS} meta={`${mdAvailable} available / ${player.managingDirectorsTotal} total`}>
        <p className="text-text-dim text-[13.5px] m-0 mb-3">
          Every verb action requires committing an {ROLE_MANAGING_DIRECTORS_SHORT}-led team to run it, and{" "}
          {mdReserved} must always stay uncommitted, reserved for defense. Committed{" "}
          {ROLE_MANAGING_DIRECTORS_SHORT} return automatically once their assignment completes.
        </p>
        <ProgressBar value={mdAvailable} max={Math.max(player.managingDirectorsTotal - mdReserved, 1)} height={6} tone={noMdAvailable ? "loss" : "brass"} />
        {player.committedMDs.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1.5 m-0 p-0 list-none">
            {player.committedMDs.map((m) => (
              <li key={m.id} className="text-xs font-mono text-text-dim flex items-center justify-between">
                <span>
                  {m.verb} → {m.targetName}
                </span>
                <span className="text-text-faint">{m.hoursRemaining}h remaining</span>
              </li>
            ))}
          </ul>
        )}
        {noMdAvailable && (
          <div className="text-xs mt-3 text-loss">
            No {ROLE_MANAGING_DIRECTORS_SHORT} available -- wait for one to return before committing another action.
          </div>
        )}
      </BoxSection>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {VERB_META.map((meta) => (
          <button
            key={meta.verb}
            id={`verb-${slug(meta.verb)}-button`}
            onClick={() => setSelectedVerb(meta.verb)}
            className={`text-left rounded-md border px-5 py-4 cursor-pointer transition-colors ${
              selectedVerb === meta.verb ? "border-brass bg-ink-raised" : "border-border bg-ink-raised hover:border-brass-soft"
            }`}
          >
            <h3 className="text-[19px] mb-1.5">{meta.verb}</h3>
            <p className="text-text-dim text-[13px] m-0">{meta.blurb}</p>
            {meta.gated && (
              <div className="mt-2.5">
                <Badge tone="risk">Networth gated</Badge>
              </div>
            )}
          </button>
        ))}
      </div>

      {gatedVerb && (
        <div className="mb-4 flex items-center gap-2.5 font-mono text-[13px]">
          <span className="text-text-faint uppercase tracking-[0.06em] text-[11px]">{STAT_EXTRACTION_RANGE}:</span>
          <span className="text-text">
            {STAT_NETWORTH} {formatMoney(extractionRange.min)} – {formatMoney(extractionRange.max)}
          </span>
        </div>
      )}

      <Label>Select a target</Label>
      <div className="mt-2.5 mb-6">
        <Table>
          <thead>
            <tr>
              <th className={th}>Trader</th>
              <th className={th}>Archetype</th>
              <th className={th}>Fund</th>
              <th className={th}>{STAT_NETWORTH}</th>
              <th className={th}>{RESOURCE_REPUTATION}</th>
              <th className={th}>Status</th>
              <th className={th}></th>
            </tr>
          </thead>
          <tbody>
            {opponents.map((t) => {
              const eligible = !gatedVerb || canTarget(t);
              const isSelected = selectedTarget?.id === t.id;
              return (
                <tr key={t.id} className={!eligible ? "opacity-40" : ""}>
                  <td className={`${td} font-medium`}>{composeFullName(t.identity)}</td>
                  <td className={td}>{t.archetype}</td>
                  <td className={`${td} text-text-dim`}>{t.fundName ?? "Unlisted"}</td>
                  <td className={`${td} font-mono tabular-nums`}>{formatMoney(t.networth)}</td>
                  <td className={`${td} font-mono tabular-nums`}>{t.reputation}</td>
                  <td className={td}>
                    {t.protected ? (
                      <Badge tone="tbd">Protected</Badge>
                    ) : !eligible ? (
                      <Badge tone="risk">Out of range</Badge>
                    ) : (
                      <Badge tone="locked">Eligible</Badge>
                    )}
                  </td>
                  <td className={td}>
                    <Button
                      id={`select-target-${t.id}-button`}
                      variant={isSelected ? "primary" : "secondary"}
                      disabled={!eligible || t.protected}
                      onClick={() => setSelectedTarget(t)}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </div>

      <Card>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <Label>Commit action</Label>
            <div className="mt-1.5 text-sm text-text-dim">
              {selectedTarget ? (
                <>
                  <span className="text-text">{selectedVerb}</span> against{" "}
                  <span className="text-text">{composeFullName(selectedTarget.identity)}</span>
                  {selectedVerb === VERB_MARKET_MOVE && (
                    <span className="text-text-faint"> · costs up to 180 {RESOURCE_EDGE_PLURAL} (have {Math.round(player.alpha)})</span>
                  )}
                </>
              ) : (
                "Select a target above to commit an action."
              )}
            </div>
          </div>
          <Button
            id="commit-action-button"
            onClick={commit}
            disabled={!selectedTarget || (gatedVerb && !canTarget(selectedTarget)) || noMdAvailable}
          >
            Commit {selectedVerb}
          </Button>
        </div>

        {lastResult && (
          <div className={`mt-5 pt-5 border-t border-border`}>
            <div
              className={`text-sm font-mono uppercase tracking-wide ${
                lastResult.blocked ? "text-wire" : lastResult.success ? "text-gain" : "text-loss"
              }`}
            >
              {lastResult.blocked ? "Blocked" : lastResult.success ? "Success" : "Failed"}
            </div>
            <p className="text-sm text-text mt-1.5 mb-2.5">{lastResult.narrative}</p>
            {!lastResult.blocked && (
              <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-mono text-text-dim">
                <span>{RESOURCE_CAPITAL} <Mono className={lastResult.capitalDelta >= 0 ? "text-gain" : "text-loss"}>{lastResult.capitalDelta >= 0 ? "+" : "-"}{formatMoney(Math.abs(lastResult.capitalDelta))}</Mono></span>
                <span>{RESOURCE_LAND} <Mono className={lastResult.scaleDelta >= 0 ? "text-gain" : "text-loss"}>{lastResult.scaleDelta >= 0 ? "+" : ""}{lastResult.scaleDelta.toLocaleString()}</Mono></span>
                <span>{RESOURCE_REPUTATION} <Mono className={lastResult.reputationDelta >= 0 ? "text-gain" : "text-loss"}>{lastResult.reputationDelta >= 0 ? "+" : ""}{lastResult.reputationDelta}</Mono></span>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
