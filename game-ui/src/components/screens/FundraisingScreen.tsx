"use client";

import { useState } from "react";
import {
  HARVEST_CAPITAL_COST,
  HARVEST_FAILURE_RATE,
  HARVEST_HOURS,
  HARVEST_SLOTS_PER_EXECUTION_PCT,
  HARVEST_SOLDIER_COST,
  useGameState,
} from "@/lib/gameState";
import { formatMoney } from "@/lib/format";
import {
  ACTION_HARVEST_AUM,
  DESK_EXECUTION,
  GROUP_EXECUTION_DESK,
  PAGE_FUNDRAISING,
  RESOURCE_CAPITAL,
  RESOURCE_LAND,
  RESOURCE_SOLDIERS,
  ROLE_EXECUTION_TRADERS,
  SECTION_HARVEST_OPERATIONS,
  STAT_HARVEST_CAPACITY,
  STAT_TAM_SHORT,
} from "@/lib/terminology";
import { Badge, BoxSection, Button, Card, Label, ProgressBar, SectionHeader, Table, td, th } from "../ui";

export function FundraisingScreen() {
  const {
    player,
    organicHeadroom,
    soldiersAvailable,
    soldiersCommitted,
    harvestCapacity,
    harvestSlotsAvailable,
    sendHarvestOperation,
  } = useGameState();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const restricted = harvestCapacity <= 0;
  const failurePct = Math.round(HARVEST_FAILURE_RATE * 100);
  const disabled =
    restricted ||
    harvestSlotsAvailable <= 0 ||
    organicHeadroom <= 0 ||
    soldiersAvailable < HARVEST_SOLDIER_COST ||
    player.capital < HARVEST_CAPITAL_COST;

  function send() {
    const res = sendHarvestOperation();
    setMessage({ ok: res.ok, text: res.message });
  }

  return (
    <div id="fundraising">
      <SectionHeader
        title={PAGE_FUNDRAISING}
        dek={`Send ${RESOURCE_SOLDIERS} out to harvest ${RESOURCE_LAND} within your existing ${STAT_TAM_SHORT} headroom -- a richer, riskier front-end onto the same growth ceiling ${RESOURCE_LAND} already grows against elsewhere on the Dashboard.`}
      />

      {restricted && (
        <div
          id="fundraising-restricted-banner"
          role="alert"
          className="mb-6 rounded-md border border-loss bg-loss/10 px-4 py-3 text-sm text-loss"
        >
          {RESOURCE_LAND} not properly deployed to {DESK_EXECUTION} -- {PAGE_FUNDRAISING} needs at least{" "}
          {HARVEST_SLOTS_PER_EXECUTION_PCT}% of your {GROUP_EXECUTION_DESK} allocation on {DESK_EXECUTION} to open a
          single {STAT_HARVEST_CAPACITY} slot. Currently {player.deskAllocation.execution}% -- reallocate on Desk
          Allocation to unlock this screen.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <Label>Available {RESOURCE_LAND} to harvest</Label>
          <div className="font-mono text-2xl tabular-nums text-text mt-1.5">{organicHeadroom.toLocaleString()}</div>
          <div className="text-xs text-text-faint mt-1">{STAT_TAM_SHORT}-capped, same headroom as Organic Growth</div>
        </Card>
        <Card>
          <Label>{RESOURCE_SOLDIERS} available</Label>
          <div className="font-mono text-2xl tabular-nums text-text mt-1.5">{soldiersAvailable}</div>
          <div className="text-xs text-text-faint mt-1">
            {soldiersCommitted} committed / {player.staffing.executionTraders} {ROLE_EXECUTION_TRADERS}
          </div>
        </Card>
        <Card>
          <Label>{STAT_HARVEST_CAPACITY}</Label>
          <div className="font-mono text-2xl tabular-nums text-text mt-1.5">
            {harvestSlotsAvailable} / {harvestCapacity}
          </div>
          <div className="text-xs text-text-faint mt-1">
            slots free, tied to {DESK_EXECUTION} allocation ({player.deskAllocation.execution}%)
          </div>
        </Card>
        <Card>
          <Label>Failure risk</Label>
          <div className="font-mono text-2xl tabular-nums text-loss mt-1.5">{failurePct}%</div>
          <div className="text-xs text-text-faint mt-1">{RESOURCE_CAPITAL} is not refunded on failure</div>
        </Card>
      </div>

      <BoxSection
        title={ACTION_HARVEST_AUM}
        meta={`${formatMoney(HARVEST_CAPITAL_COST)} + ${HARVEST_SOLDIER_COST} ${RESOURCE_SOLDIERS} per attempt`}
      >
        <p className="text-text-dim text-[13.5px] m-0 mb-3">
          Each attempt commits {HARVEST_SOLDIER_COST} {RESOURCE_SOLDIERS} and {formatMoney(HARVEST_CAPITAL_COST)}{" "}
          {RESOURCE_CAPITAL} for {HARVEST_HOURS}h. On success, {RESOURCE_LAND} grows (capped by remaining{" "}
          {STAT_TAM_SHORT} headroom) and the {RESOURCE_SOLDIERS} return to the pool. On failure ({failurePct}%
          chance), the {RESOURCE_CAPITAL} is lost for good -- but the {RESOURCE_SOLDIERS} still return, not lost,
          only the operation failed.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button id="send-harvest-button" onClick={send} disabled={disabled}>
            {ACTION_HARVEST_AUM}
          </Button>
          {message && <span className={`text-sm ${message.ok ? "text-gain" : "text-loss"}`}>{message.text}</span>}
        </div>
      </BoxSection>

      <BoxSection title={SECTION_HARVEST_OPERATIONS} meta={`${player.activeHarvests.length} active`}>
        {player.activeHarvests.length === 0 ? (
          <p className="text-text-dim text-[13.5px] m-0">No {ACTION_HARVEST_AUM} operations in progress.</p>
        ) : (
          <ul id="active-harvest-list" className="flex flex-col gap-3 m-0 p-0 list-none">
            {player.activeHarvests.map((h) => (
              <li key={h.id} className="rounded border border-border bg-ink-sunken px-3 py-2.5">
                <div className="flex items-center justify-between text-xs font-mono text-text-dim mb-1.5">
                  <span>
                    {h.soldiersCommitted} {RESOURCE_SOLDIERS} · {formatMoney(h.capitalCommitted)}
                  </span>
                  <span>
                    {h.hoursRemaining}h / {h.hoursTotal}h remaining
                  </span>
                </div>
                <ProgressBar value={h.hoursTotal - h.hoursRemaining} max={h.hoursTotal} tone="wire" height={6} />
              </li>
            ))}
          </ul>
        )}
      </BoxSection>

      {player.recentHarvestResults.length > 0 && (
        <>
          <Label id="recent-harvest-results-label">Recent Harvest Operation results</Label>
          <div className="mt-2.5">
            <Table>
              <thead>
                <tr>
                  <th className={th}>Result</th>
                  <th className={th}>{RESOURCE_SOLDIERS}</th>
                  <th className={th}>{RESOURCE_CAPITAL} committed</th>
                  <th className={th}>{RESOURCE_LAND} gained</th>
                </tr>
              </thead>
              <tbody>
                {player.recentHarvestResults.map((r) => (
                  <tr key={r.id}>
                    <td className={td}>
                      <Badge tone={r.success ? "locked" : "risk"}>{r.success ? "Success" : "Failed"}</Badge>
                    </td>
                    <td className={`${td} font-mono tabular-nums`}>{r.soldiersCommitted}</td>
                    <td className={`${td} font-mono tabular-nums`}>{formatMoney(r.capitalCommitted)}</td>
                    <td className={`${td} font-mono tabular-nums`}>
                      {r.success ? `+${r.aumGained.toLocaleString()}` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
