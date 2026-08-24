"use client";

import { useState } from "react";
import { CONSULTANT_POWER_PER_UNIT, consultantCost, hireCost, maxStaffForDesk, useGameState } from "@/lib/gameState";
import {
  DESK_COMPLIANCE,
  DESK_EXECUTION,
  DESK_RESEARCH,
  DESK_TRADING_FLOOR,
  MECHANIC_CONTINGENCY_STAFFING,
  RESOURCE_CAPITAL,
  RESOURCE_EDGE,
  ROLE_ANALYSTS,
  ROLE_CONSULTANTS,
  ROLE_EXECUTION_TRADERS,
  ROLE_RISK_STAFF,
  ROLE_STRATEGISTS,
  STAT_ALERT_LEVEL,
  VERB_RAID,
} from "@/lib/terminology";
import { formatMoney } from "@/lib/format";
import { BoxSection, Button, Mono, ProgressBar, SectionHeader, SubTabs } from "../ui";
import type { Staffing } from "@/lib/types";

const ROLE_META: { key: keyof Staffing; role: string; desk: string; deskPctKey: "research" | "execution" | "tradingFloor" | "compliance"; blurb: string }[] = [
  { key: "analysts", role: ROLE_ANALYSTS, desk: DESK_RESEARCH, deskPctKey: "research", blurb: "Multiplies Espionage effectiveness and Research-meter generation." },
  { key: "executionTraders", role: ROLE_EXECUTION_TRADERS, desk: DESK_EXECUTION, deskPctKey: "execution", blurb: "Multiplies raid effectiveness and book defense." },
  { key: "strategists", role: ROLE_STRATEGISTS, desk: DESK_TRADING_FLOOR, deskPctKey: "tradingFloor", blurb: `Multiplies ${RESOURCE_EDGE} generation and market-move effectiveness.` },
  { key: "riskStaff", role: ROLE_RISK_STAFF, desk: DESK_COMPLIANCE, deskPctKey: "compliance", blurb: "Reduces Overhead burn and raid damage taken." },
];

type Tab = "desks" | "consultants";

export function StaffingScreen() {
  const { player, hireStaff, fireStaff, hireConsultant, releaseConsultant } = useGameState();
  const [tab, setTab] = useState<Tab>("desks");
  const [message, setMessage] = useState<{ ok: boolean; text: string; role: string } | null>(null);
  const [consultantMessage, setConsultantMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const totalStaff =
    player.staffing.analysts + player.staffing.executionTraders + player.staffing.strategists + player.staffing.riskStaff;
  const nextConsultantCost = consultantCost(player.consultants);

  return (
    <div id="staffing">
      <SectionHeader
        title="Staffing"
        dek={`Hire staff into each role, gated by the matching desk's capacity, or bring on ${ROLE_CONSULTANTS} -- a non-desk-gated way to buy temporary Execution capacity directly with ${RESOURCE_CAPITAL}.`}
      />

      <SubTabs<Tab>
        tabs={[
          { id: "desks", label: "Desk Roles" },
          { id: "consultants", label: ROLE_CONSULTANTS },
        ]}
        active={tab}
        onChange={setTab}
        idPrefix="staffing"
      />

      {tab === "desks" ? (
        <>
          <BoxSection title="Headcount summary" meta={`${totalStaff} total`}>
            <div className="text-sm text-text-dim">
              Total headcount across all four desks: <Mono className="text-text">{totalStaff}</Mono>
            </div>
          </BoxSection>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROLE_META.map((meta) => {
              const deskPct = player.deskAllocation[meta.deskPctKey];
              const max = maxStaffForDesk(player.scale, deskPct);
              const current = player.staffing[meta.key];
              const cost = hireCost(meta.key, current);
              const atCap = current >= max;

              return (
                <BoxSection key={meta.key} title={meta.role} meta={`${meta.desk} desk`}>
                  <p className="text-text-dim text-[13.5px] m-0 mb-4">{meta.blurb}</p>

                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs text-text-faint">Headcount</span>
                    <Mono className="text-text">
                      {current} / {max}
                    </Mono>
                  </div>
                  <ProgressBar value={current} max={Math.max(max, 1)} height={6} tone={atCap ? "wire" : "brass"} />

                  <div className="flex flex-wrap items-center gap-3 mt-4">
                    <Button
                      id={`hire-${meta.key}-button`}
                      onClick={() => {
                        const res = hireStaff(meta.key);
                        setMessage({ ok: res.ok, text: res.message, role: meta.role });
                      }}
                      disabled={atCap}
                    >
                      Hire — {formatMoney(cost)} {RESOURCE_CAPITAL}
                    </Button>
                    <Button
                      id={`fire-${meta.key}-button`}
                      variant="secondary"
                      onClick={() => fireStaff(meta.key)}
                      disabled={current === 0}
                    >
                      Let go
                    </Button>
                  </div>
                  {message?.role === meta.role && (
                    <div className={`text-xs mt-2 ${message.ok ? "text-gain" : "text-loss"}`}>{message.text}</div>
                  )}
                  {atCap && (
                    <div className="text-xs mt-2 text-text-faint">
                      Desk capacity full — increase {meta.desk} allocation to hire more.
                    </div>
                  )}
                </BoxSection>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <BoxSection title={MECHANIC_CONTINGENCY_STAFFING} meta={`${STAT_ALERT_LEVEL} ${player.alertLevel}`}>
            <p className="text-text-dim text-[13.5px] m-0">
              Separately from deliberate hiring, idle Capital passively converts into Execution capacity over time, at a
              rate tied to {STAT_ALERT_LEVEL} -- which rises the more you&apos;ve been attacked recently. No manual hiring
              needed; it&apos;s a background pressure, not a role you staff directly. See the Dashboard for your current rate.
            </p>
          </BoxSection>

          <BoxSection title={ROLE_CONSULTANTS} meta={`${player.consultants} active`}>
            <p className="text-text-dim text-[13.5px] m-0 mb-4">
              Pay Capital directly for a temporary Execution capacity boost -- not gated by desk capacity the way the four
              desk-gated roles are. Each active {ROLE_CONSULTANTS} unit adds roughly {Math.round(CONSULTANT_POWER_PER_UNIT * 100)}% to
              your {VERB_RAID} effectiveness.
            </p>

            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-text-faint">Active {ROLE_CONSULTANTS}</span>
              <Mono className="text-text">{player.consultants}</Mono>
            </div>
            <ProgressBar value={Math.min(player.consultants, 10)} max={10} height={6} tone="wire" />

            <div className="flex flex-wrap items-center gap-3 mt-4">
              <Button
                id="engage-consultant-button"
                onClick={() => {
                  const res = hireConsultant();
                  setConsultantMessage({ ok: res.ok, text: res.message });
                }}
              >
                Engage — {formatMoney(nextConsultantCost)} {RESOURCE_CAPITAL}
              </Button>
              <Button
                id="release-consultant-button"
                variant="secondary"
                onClick={releaseConsultant}
                disabled={player.consultants === 0}
              >
                Release one
              </Button>
            </div>
            {consultantMessage && (
              <div className={`text-xs mt-2 ${consultantMessage.ok ? "text-gain" : "text-loss"}`}>{consultantMessage.text}</div>
            )}
          </BoxSection>
        </>
      )}
    </div>
  );
}
