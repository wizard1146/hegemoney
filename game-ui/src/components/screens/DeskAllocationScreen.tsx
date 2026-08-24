"use client";

import { useState } from "react";
import {
  DESK_KEY_TO_TRACK,
  REALLOCATION_COST_RATE,
  RUSH_MULTIPLIER,
  deskCapacity,
  deskEffectivenessPct,
  useGameState,
} from "@/lib/gameState";
import { REALLOCATION_HISTORY } from "@/lib/mockData";
import {
  ACTION_RUSH_BUILD_OUT,
  CREDIT_REALLOCATION,
  DESK_COMPLIANCE,
  DESK_EXECUTION,
  DESK_RESEARCH,
  DESK_TO_VERB,
  DESK_TRADING_FLOOR,
  RESOURCE_CAPITAL,
  RESOURCE_EDGE,
  RESOURCE_LAND,
} from "@/lib/terminology";
import { formatMoney } from "@/lib/format";
import { Badge, Button, BoxSection, Card, Label, Mono, ProgressBar, SectionHeader, SubTabs, Table, td, th } from "../ui";
import type { DeskAllocation, DeskKey, Staffing } from "@/lib/types";

const DESK_META: { key: DeskKey; name: string; verb: string; effectLabel: string; blurb: string }[] = [
  { key: "research", name: DESK_RESEARCH, verb: DESK_TO_VERB[DESK_RESEARCH] ?? "", effectLabel: `${DESK_TO_VERB[DESK_RESEARCH]} effectiveness`, blurb: "Powers Espionage runs and generates this Quarter's Research meter." },
  { key: "execution", name: DESK_EXECUTION, verb: DESK_TO_VERB[DESK_EXECUTION] ?? "", effectLabel: `${DESK_TO_VERB[DESK_EXECUTION]} effectiveness`, blurb: "Powers raid effectiveness and defends your book when raided." },
  { key: "tradingFloor", name: DESK_TRADING_FLOOR, verb: DESK_TO_VERB[DESK_TRADING_FLOOR] ?? "", effectLabel: `${DESK_TO_VERB[DESK_TRADING_FLOOR]} effectiveness`, blurb: `Generates ${RESOURCE_EDGE} and powers market-moving plays.` },
  { key: "compliance", name: DESK_COMPLIANCE, verb: "Defense", effectLabel: "Overhead reduction", blurb: "Reduces Overhead burn and softens damage taken from raids." },
];

const DESK_KEY_TO_STAFF_KEY: Record<DeskKey, keyof Staffing> = {
  research: "analysts",
  execution: "executionTraders",
  tradingFloor: "strategists",
  compliance: "riskStaff",
};

type Tab = "allocate" | "history";

export function DeskAllocationScreen() {
  const { player, setDeskAllocation, rushPendingBuildOut } = useGameState();
  const [tab, setTab] = useState<Tab>("allocate");
  const [draft, setDraft] = useState<DeskAllocation>(player.deskAllocation);
  const [rush, setRush] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [rushMessage, setRushMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const sum = draft.research + draft.execution + draft.tradingFloor + draft.compliance;
  const dirty = JSON.stringify(draft) !== JSON.stringify(player.deskAllocation);
  const delta =
    Math.abs(draft.research - player.deskAllocation.research) +
    Math.abs(draft.execution - player.deskAllocation.execution) +
    Math.abs(draft.tradingFloor - player.deskAllocation.tradingFloor) +
    Math.abs(draft.compliance - player.deskAllocation.compliance);
  const normalCost = Math.round((delta / 100) * player.scale * REALLOCATION_COST_RATE);
  const hasFreeCredit = player.reallocationCreditsRemaining > 0;
  const previewCost = hasFreeCredit ? 0 : rush ? normalCost * RUSH_MULTIPLIER : normalCost;

  function update(key: DeskKey, value: number) {
    setDraft((d) => ({ ...d, [key]: Math.max(0, Math.min(100, value)) }));
    setMessage(null);
  }

  function apply() {
    const res = setDeskAllocation(draft, rush);
    setMessage({ ok: res.ok, text: res.message });
  }

  function reset() {
    setDraft(player.deskAllocation);
    setMessage(null);
  }

  return (
    <div id="desk-allocation">
      <SectionHeader
        title="Desk Allocation"
        dek={`Split your ${RESOURCE_LAND} across the four desks. Allocation must sum to 100%. Reallocating beyond your free ${CREDIT_REALLOCATION} costs ${RESOURCE_CAPITAL} and takes real build time, unless you pay double via ${ACTION_RUSH_BUILD_OUT}.`}
      />

      <SubTabs<Tab>
        tabs={[
          { id: "allocate", label: "Allocate" },
          { id: "history", label: "Build History" },
        ]}
        active={tab}
        onChange={setTab}
        idPrefix="desk-allocation"
      />

      {tab === "allocate" ? (
        <>
          <BoxSection title={CREDIT_REALLOCATION} meta={`${player.reallocationCreditsRemaining} / ${player.reallocationCreditsTotal} remaining this Quarter`}>
            <p className="text-text-dim text-[13.5px] m-0">
              {hasFreeCredit
                ? `Your next reallocation this Quarter is free and instant -- ${player.reallocationCreditsRemaining} credit${player.reallocationCreditsRemaining === 1 ? "" : "s"} left.`
                : `You're out of free credits this Quarter. Reallocations now cost ${RESOURCE_CAPITAL} and take build time, or pay ${RUSH_MULTIPLIER}x via ${ACTION_RUSH_BUILD_OUT} for instant completion.`}
            </p>
          </BoxSection>

          {player.pendingBuildOut && (
            <BoxSection title="Build-out in progress" meta={`${player.pendingBuildOut.hoursRemaining}h remaining`}>
              <p className="text-text-dim text-[13.5px] mb-3">{player.pendingBuildOut.label}</p>
              <ProgressBar
                value={player.pendingBuildOut.hoursTotal - player.pendingBuildOut.hoursRemaining}
                max={player.pendingBuildOut.hoursTotal}
                tone="wire"
                height={6}
              />
              <div className="flex flex-wrap items-center gap-3 mt-4">
                <Button
                  id="rush-pending-buildout-button"
                  onClick={() => {
                    const res = rushPendingBuildOut();
                    setRushMessage({ ok: res.ok, text: res.message });
                  }}
                >
                  {ACTION_RUSH_BUILD_OUT} — {formatMoney(player.pendingBuildOut.rushCost)} more {RESOURCE_CAPITAL}
                </Button>
                {rushMessage && <span className={`text-xs ${rushMessage.ok ? "text-gain" : "text-loss"}`}>{rushMessage.text}</span>}
              </div>
            </BoxSection>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-6">
            <Card className="!py-3 !px-4 flex-1">
              <div className="flex items-center justify-between">
                <Label>Allocation total</Label>
                <Mono className={sum === 100 ? "text-gain" : "text-loss"}>{sum}%</Mono>
              </div>
            </Card>
            <Card className="!py-3 !px-4 flex-1">
              <div className="flex items-center justify-between">
                <Label>Est. cost</Label>
                <Mono className="text-text">{hasFreeCredit ? "Free (credit)" : `${formatMoney(previewCost)} ${RESOURCE_CAPITAL}`}</Mono>
              </div>
            </Card>
            {!hasFreeCredit && (
              <Card className="!py-3 !px-4 flex-1">
                <label htmlFor="rush-build-out-toggle" className="flex items-center justify-between cursor-pointer">
                  <Label>{ACTION_RUSH_BUILD_OUT}</Label>
                  <input
                    id="rush-build-out-toggle"
                    type="checkbox"
                    checked={rush}
                    onChange={(e) => setRush(e.target.checked)}
                    className="w-4 h-4"
                  />
                </label>
              </Card>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DESK_META.map((meta) => {
              const capacity = deskCapacity(player.scale, draft[meta.key]);
              const staffCount = player.staffing[DESK_KEY_TO_STAFF_KEY[meta.key]];
              const trackPct = player.researchTracks[DESK_KEY_TO_TRACK[meta.key]] ?? 0;
              const currentEffect = deskEffectivenessPct(player.deskAllocation[meta.key], staffCount, trackPct);
              const afterEffect = deskEffectivenessPct(draft[meta.key], staffCount, trackPct);
              const marginalDelta = afterEffect - currentEffect;
              return (
                <Card key={meta.key}>
                  <div className="font-mono text-[10.5px] tracking-[0.06em] uppercase text-wire mb-1">{meta.verb}</div>
                  <h3 className="text-[19px] mb-2">{meta.name}</h3>
                  <p className="text-text-dim text-[13.5px] m-0 mb-4">{meta.blurb}</p>

                  <div className="flex items-center gap-3 mb-2">
                    <label htmlFor={`desk-${meta.key}-range`} className="sr-only">
                      {meta.name} allocation percentage, slider
                    </label>
                    <input
                      id={`desk-${meta.key}-range`}
                      type="range"
                      min={0}
                      max={100}
                      value={draft[meta.key]}
                      onChange={(e) => update(meta.key, Number(e.target.value))}
                      className="flex-1"
                    />
                    <label htmlFor={`desk-${meta.key}-number`} className="sr-only">
                      {meta.name} allocation percentage, exact value
                    </label>
                    <input
                      id={`desk-${meta.key}-number`}
                      type="number"
                      min={0}
                      max={100}
                      value={draft[meta.key]}
                      onChange={(e) => update(meta.key, Number(e.target.value))}
                      className="w-16 bg-ink-sunken border border-border rounded px-2 py-1 font-mono text-sm text-right"
                    />
                    <span className="font-mono text-xs text-text-faint">%</span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-faint">Resulting capacity</span>
                    <Mono className="text-text">{Math.round(capacity).toLocaleString()}</Mono>
                  </div>
                  <div className="mt-2 mb-3">
                    <ProgressBar value={draft[meta.key]} height={6} />
                  </div>

                  <div className="rounded border border-border bg-ink-sunken px-3 py-2.5 font-mono text-[11.5px] leading-relaxed">
                    <div className="text-text-faint">
                      current: <span className="text-text">+{currentEffect}% {meta.effectLabel}</span>
                    </div>
                    <div className="text-text-faint">
                      after this change: <span className="text-text">+{afterEffect}% {meta.effectLabel}</span>
                      {marginalDelta !== 0 && (
                        <span className={marginalDelta > 0 ? "text-gain" : "text-loss"}>
                          {" "}({marginalDelta > 0 ? "+" : ""}{marginalDelta}% from this reallocation)
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-6">
            <Button id="apply-allocation-button" onClick={apply} disabled={!dirty || sum !== 100}>
              Apply allocation
            </Button>
            <Button id="reset-allocation-button" variant="secondary" onClick={reset} disabled={!dirty}>
              Reset
            </Button>
            {message && <span className={`text-sm ${message.ok ? "text-gain" : "text-loss"}`}>{message.text}</span>}
          </div>
        </>
      ) : (
        <Table>
          <thead>
            <tr>
              <th className={th}>Quarter</th>
              <th className={th}>Change</th>
              <th className={th}>Method</th>
              <th className={th}>Cost</th>
            </tr>
          </thead>
          <tbody>
            {REALLOCATION_HISTORY.map((h, i) => (
              <tr key={i}>
                <td className={`${td} font-mono text-text-faint`}>Q{h.quarter}</td>
                <td className={td}>{h.label}</td>
                <td className={td}>
                  <Badge tone={h.method === "Credit" ? "locked" : h.method === "Rushed" ? "risk" : "tbd"}>{h.method}</Badge>
                </td>
                <td className={`${td} font-mono tabular-nums`}>{h.cost > 0 ? formatMoney(h.cost) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
