"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { formatMoney } from "./format";
import {
  ACTION_HARVEST_AUM,
  ACTION_RUSH_BUILD_OUT,
  ARCHETYPES,
  DESK_EXECUTION,
  GROUP_EXECUTION_DESK,
  GROWTH_INORGANIC,
  GROWTH_ORGANIC,
  RESOURCE_CAPITAL,
  RESOURCE_EDGE,
  RESOURCE_LAND,
  RESOURCE_SOLDIERS,
  ROLE_ANALYSTS,
  ROLE_CONSULTANTS,
  ROLE_EXECUTION_TRADERS,
  ROLE_MANAGING_DIRECTORS_SHORT,
  ROLE_RISK_STAFF,
  ROLE_STRATEGISTS,
  STAT_HARVEST_CAPACITY,
  STAT_TAM_SHORT,
  TRACK_EXECUTION_RESEARCH,
  TRACK_RESEARCH_DESK_INTELLIGENCE,
  TRACK_TRADING_FLOOR_RESEARCH,
  TRACK_TREASURY_RESEARCH,
  VERB_ESPIONAGE,
  VERB_MARKET_MOVE,
  VERB_RAID,
  type ArchetypeName,
  type RDTrackName,
} from "./terminology";
import { INITIAL_PLAYER, OPPONENT_TRADERS } from "./mockData";
import { composeFullName } from "./identity";
import type {
  BlotterEntry,
  CommittedMD,
  DeskAllocation,
  DeskKey,
  HarvestOperation,
  HarvestResult,
  OpponentTrader,
  PlayerState,
  Staffing,
} from "./types";

// --- Tunable constants (deliberately simple -- UI clickability over sim fidelity) ---

export const CAPACITY_PER_STAFF = 220;
export const REALLOCATION_COST_RATE = 0.04; // Capital cost per point of ratio reallocated, scaled by Operating Base
export const RUSH_MULTIPLIER = 2; // Rush Build-Out pays this multiple of the normal cost
export const HIRE_BASE_COST: Record<keyof Staffing, number> = {
  analysts: 380,
  executionTraders: 420,
  strategists: 440,
  riskStaff: 360,
};
export const HIRE_COST_GROWTH = 0.16;
export const FIRE_REFUND_RATE = 0.5;
export const MATCHMAKING_BAND = 0.55; // target must have networth >= 55% of attacker's peak networth
export const MATCHMAKING_UPPER_MULT = 2.2; // target must have networth <= 220% of attacker's peak networth
export const NEW_TRADER_PROTECTION_HOURS = 36;

// Organic/Inorganic Growth (CONCEPT.md §2.11)
export const ORGANIC_GROWTH_INCREMENT = 2_500; // Operating Base gained per Organic Growth action
export const ORGANIC_GROWTH_CAPITAL_PER_UNIT = 14;

// Consultants
export const CONSULTANT_BASE_COST = 900;
export const CONSULTANT_COST_GROWTH = 0.22;
export const CONSULTANT_POWER_PER_UNIT = 0.05; // multiplicative Execution power boost, per Consultant

// Contingency Staffing / Alert Level
export const ALERT_LEVEL_DECAY_PER_TICK = 2;
export const ALERT_LEVEL_FLOOR = 8;
export const ALERT_LEVEL_RISE: Record<Verb, number> = {} as Record<Verb, number>; // filled below, after Verb type exists

// Managing Directors
export const MD_RESERVED_FOR_DEFENSE = 1;
export const MD_ASSIGNMENT_HOURS: Record<string, number> = {};

// Fundraising / "Soldiers" harvest operations -- new mechanic, not yet in
// CONCEPT.md (see NOTES.md). All constants below are deliberately simple,
// picked-not-tuned prototype numbers, same spirit as RESEARCH_INVEST_COST
// etc. above -- provisional, balance TBD.
export const HARVEST_AUM_INCREMENT = 1_000; // player-chosen target AUM must be a multiple of this
export const HARVEST_SOLDIERS_PER_INCREMENT = 1; // Soldiers committed per 1,000 AUM targeted
export const HARVEST_CAPITAL_PER_INCREMENT = 1_300; // Capital committed per 1,000 AUM targeted
export const HARVEST_HOURS = 6; // hours until an operation resolves
export const HARVEST_FAILURE_RATE = 0.22; // ~22% chance of failure on resolve
export const HARVEST_SLOTS_PER_EXECUTION_PCT = 20; // one concurrent Harvest Operation slot per ~20% Execution allocation

/** Concurrent Harvest Operation cap, tied to Execution desk allocation -- 0% (or near it) yields 0 slots, the "AUM not properly deployed" restriction. */
export function maxConcurrentHarvests(executionPct: number) {
  return Math.max(0, Math.floor(executionPct / HARVEST_SLOTS_PER_EXECUTION_PCT));
}

/** How many HARVEST_AUM_INCREMENT chunks a target amount represents -- callers should only ever pass exact multiples. */
export function harvestIncrements(aumTarget: number) {
  return aumTarget / HARVEST_AUM_INCREMENT;
}

export function harvestSoldierCost(aumTarget: number) {
  return harvestIncrements(aumTarget) * HARVEST_SOLDIERS_PER_INCREMENT;
}

export function harvestCapitalCost(aumTarget: number) {
  return harvestIncrements(aumTarget) * HARVEST_CAPITAL_PER_INCREMENT;
}

// R&D tracks (CONCEPT.md §2.16) -- each desk pairs with one track; a track's
// progress feeds a small multiplicative bonus into the matching verb's power,
// same shape as the desk-allocation and staffing bonuses already do.
export const RESEARCH_TRACK_BONUS_MAX = 0.15; // +15% at 100% track progress
export const RESEARCH_INVEST_COST = 220;
export const RESEARCH_FOCUSED_GAIN = 9;
export const RESEARCH_EVEN_GAIN = 3;

export const DESK_KEY_TO_TRACK: Record<DeskKey, RDTrackName> = {
  execution: TRACK_EXECUTION_RESEARCH,
  tradingFloor: TRACK_TRADING_FLOOR_RESEARCH,
  research: TRACK_RESEARCH_DESK_INTELLIGENCE,
  compliance: TRACK_TREASURY_RESEARCH,
};

export const RD_TRACK_BLURB: Record<RDTrackName, string> = {
  [TRACK_EXECUTION_RESEARCH]: `Raises ${VERB_RAID} effectiveness -- pairs with the Execution desk.`,
  [TRACK_TRADING_FLOOR_RESEARCH]: `Raises ${VERB_MARKET_MOVE} effectiveness -- pairs with the Trading Floor desk.`,
  [TRACK_RESEARCH_DESK_INTELLIGENCE]: `Raises ${VERB_ESPIONAGE} effectiveness -- pairs with the Research desk.`,
  [TRACK_TREASURY_RESEARCH]: `Improves general economy -- Capital accrual and Overhead efficiency -- loosely paired with the Compliance desk.`,
};

/** Role label for hire/fire Blotter entries, keyed the same way as HIRE_BASE_COST. */
export const STAFFING_ROLE_LABEL: Record<keyof Staffing, string> = {
  analysts: ROLE_ANALYSTS,
  executionTraders: ROLE_EXECUTION_TRADERS,
  strategists: ROLE_STRATEGISTS,
  riskStaff: ROLE_RISK_STAFF,
};

// Tick loop (drives pending build-outs, MD return timers, Alert Level decay --
// compressed relative to real time so the prototype feels alive when clicked around)
export const TICK_INTERVAL_MS = 3500;
export const TICK_HOURS_PER_TICK = 1;

export const ARCHETYPE_LEAN: Record<
  ArchetypeName,
  { espionage: number; raid: number; market: number; overheadMult: number; capitalMult: number }
> = {
  "Mean Reversion": { espionage: 1.15, raid: 1.0, market: 0.85, overheadMult: 0.9, capitalMult: 1.0 },
  Momentum: { espionage: 0.85, raid: 1.15, market: 1.0, overheadMult: 1.1, capitalMult: 1.05 },
  Arbitrage: { espionage: 1.1, raid: 1.0, market: 1.0, overheadMult: 1.0, capitalMult: 1.0 },
  Value: { espionage: 0.85, raid: 0.85, market: 0.85, overheadMult: 0.85, capitalMult: 1.15 },
  Macro: { espionage: 1.0, raid: 0.9, market: 1.15, overheadMult: 1.0, capitalMult: 0.95 },
};

export function deskCapacity(scale: number, pct: number) {
  return (scale * pct) / 100;
}

export function maxStaffForDesk(scale: number, pct: number) {
  return Math.max(0, Math.floor(deskCapacity(scale, pct) / CAPACITY_PER_STAFF));
}

export function hireCost(role: keyof Staffing, currentCount: number) {
  return Math.round(HIRE_BASE_COST[role] * (1 + currentCount * HIRE_COST_GROWTH));
}

export function consultantCost(current: number) {
  return Math.round(CONSULTANT_BASE_COST * (1 + current * CONSULTANT_COST_GROWTH));
}

export function computeNetworth(p: Pick<PlayerState, "capital" | "scale" | "staffing">) {
  const totalStaff =
    p.staffing.analysts + p.staffing.executionTraders + p.staffing.strategists + p.staffing.riskStaff;
  return Math.round(p.capital + p.scale * 1.35 + totalStaff * 420);
}

export function opponentNetworth(t: Pick<OpponentTrader, "networth">) {
  return t.networth;
}

export function extractionRange(peakNetworth: number) {
  return {
    min: Math.round(peakNetworth * MATCHMAKING_BAND),
    max: Math.round(peakNetworth * MATCHMAKING_UPPER_MULT),
  };
}

/** Idle Capital converting passively into Execution capacity -- Contingency Staffing's rate scales with Alert Level. */
export function contingencyStaffingBonus(capital: number, alertLevel: number) {
  return Math.min(0.35, (capital / 40_000) * (alertLevel / 100) * 0.12);
}

/**
 * The desk/staffing/R&D-driven effectiveness bonus (%) for whichever verb a
 * desk powers -- the same three components (`deskPct`, `staffCount`,
 * `trackPct`) that feed `performAction`'s effectivePower calc, exposed as a
 * pure function so Desk Allocation can preview it before/after a change
 * (CONCEPT.md §2.16's marginal-value UX pattern) without duplicating the math.
 */
export function deskEffectivenessPct(deskPct: number, staffCount: number, trackPct: number) {
  return Math.round((deskPct / 200 + 0.06 * staffCount + (trackPct / 100) * RESEARCH_TRACK_BONUS_MAX) * 100);
}

export function summarizeDeskDelta(current: DeskAllocation, next: DeskAllocation) {
  const names: Record<keyof DeskAllocation, string> = {
    research: "Research",
    execution: "Execution",
    tradingFloor: "Trading Floor",
    compliance: "Compliance",
  };
  const parts: string[] = [];
  (Object.keys(current) as (keyof DeskAllocation)[]).forEach((k) => {
    if (current[k] !== next[k]) parts.push(`${names[k]} ${current[k]}% -> ${next[k]}%`);
  });
  return parts.join(", ") || "No change";
}

export type Verb = typeof VERB_RAID | typeof VERB_ESPIONAGE | typeof VERB_MARKET_MOVE;

ALERT_LEVEL_RISE[VERB_RAID] = 5;
ALERT_LEVEL_RISE[VERB_ESPIONAGE] = 2;
ALERT_LEVEL_RISE[VERB_MARKET_MOVE] = 1;

MD_ASSIGNMENT_HOURS[VERB_RAID] = 7;
MD_ASSIGNMENT_HOURS[VERB_ESPIONAGE] = 4;
MD_ASSIGNMENT_HOURS[VERB_MARKET_MOVE] = 3;

export interface ActionResult {
  id: string;
  verb: Verb;
  targetName: string;
  success: boolean;
  blocked: boolean;
  capitalDelta: number;
  scaleDelta: number;
  reputationDelta: number;
  narrative: string;
  timestamp: string;
}

interface GameStateValue {
  player: PlayerState;
  opponents: OpponentTrader[];
  networth: number;
  desks: DeskAllocation;
  staffing: Staffing;
  actionLog: ActionResult[];
  blotter: BlotterEntry[];
  lastUpdated: number | null;
  extractionRange: { min: number; max: number };
  organicHeadroom: number;
  mdAvailable: number;
  mdReserved: number;
  /** Available Soldiers -- Execution Traders headcount minus however many are currently committed to active Harvest Operations. */
  soldiersAvailable: number;
  soldiersCommitted: number;
  /** Concurrent Harvest Operation cap, tied to Execution desk allocation. */
  harvestCapacity: number;
  harvestSlotsAvailable: number;
  setDeskAllocation: (next: DeskAllocation, rush: boolean) => { ok: boolean; message: string };
  rushPendingBuildOut: () => { ok: boolean; message: string };
  hireStaff: (role: keyof Staffing) => { ok: boolean; message: string };
  fireStaff: (role: keyof Staffing) => void;
  growOrganically: () => { ok: boolean; message: string };
  hireConsultant: () => { ok: boolean; message: string };
  releaseConsultant: () => void;
  investResearch: (mode: "even" | "focused", focusTrack?: RDTrackName) => { ok: boolean; message: string };
  sendHarvestOperation: (aumTarget: number) => { ok: boolean; message: string };
  performAction: (verb: Verb, target: OpponentTrader) => ActionResult;
  canTarget: (target: OpponentTrader) => boolean;
  setArchetype: (a: ArchetypeName) => void;
}

const GameStateContext = createContext<GameStateValue | null>(null);

let actionIdCounter = 0;
let mdIdCounter = 0;
let blotterIdCounter = 0;
let harvestIdCounter = 0;
let harvestResultIdCounter = 0;

export function GameStateProvider({ children }: { children: React.ReactNode }) {
  const [player, setPlayer] = useState<PlayerState>(INITIAL_PLAYER);
  const [opponents, setOpponents] = useState<OpponentTrader[]>(OPPONENT_TRADERS);
  const [actionLog, setActionLog] = useState<ActionResult[]>([]);
  const [blotter, setBlotter] = useState<BlotterEntry[]>([]);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const touch = useCallback(() => setLastUpdated(Date.now()), []);
  const logBlotter = useCallback((category: BlotterEntry["category"], label: string) => {
    setBlotter((log) => [{ id: `bl-${++blotterIdCounter}`, timestamp: "just now", category, label }, ...log].slice(0, 40));
  }, []);

  const networth = useMemo(() => computeNetworth(player), [player]);
  const extRange = useMemo(() => extractionRange(player.peakNetworth), [player.peakNetworth]);
  const organicHeadroom = Math.max(0, player.tam - player.scale);
  const mdAvailable = Math.max(
    0,
    player.managingDirectorsTotal - MD_RESERVED_FOR_DEFENSE - player.committedMDs.length
  );
  const soldiersCommitted = player.activeHarvests.reduce((sum, h) => sum + h.soldiersCommitted, 0);
  const soldiersAvailable = Math.max(0, player.staffing.executionTraders - soldiersCommitted);
  const harvestCapacity = maxConcurrentHarvests(player.deskAllocation.execution);
  const harvestSlotsAvailable = Math.max(0, harvestCapacity - player.activeHarvests.length);

  // Tick loop: drives pending Desk Allocation build-outs, Managing Director
  // return timers, and Alert Level decay. Compressed relative to real time
  // so the prototype feels like a live operating app when clicked around --
  // the underlying design is still lazy/pull accrual (§2.6), not a real
  // server tick; this is a UI liveliness device, not a simulated keeper.
  useEffect(() => {
    const id = setInterval(() => {
      setPlayer((p) => {
        let next = p;

        if (p.pendingBuildOut) {
          const hoursRemaining = p.pendingBuildOut.hoursRemaining - TICK_HOURS_PER_TICK;
          if (hoursRemaining <= 0) {
            next = { ...next, deskAllocation: p.pendingBuildOut.target, pendingBuildOut: null };
          } else {
            next = { ...next, pendingBuildOut: { ...p.pendingBuildOut, hoursRemaining } };
          }
        }

        if (p.committedMDs.length > 0) {
          const committedMDs = p.committedMDs
            .map((m) => ({ ...m, hoursRemaining: m.hoursRemaining - TICK_HOURS_PER_TICK }))
            .filter((m) => m.hoursRemaining > 0);
          next = { ...next, committedMDs };
        }

        if (p.alertLevel > ALERT_LEVEL_FLOOR) {
          next = { ...next, alertLevel: Math.max(ALERT_LEVEL_FLOOR, p.alertLevel - ALERT_LEVEL_DECAY_PER_TICK) };
        }

        if (p.activeHarvests.length > 0) {
          let scale = next.scale;
          let peakScale = next.peakScale;
          const stillActive: HarvestOperation[] = [];
          const newResults: HarvestResult[] = [];
          for (const h of p.activeHarvests) {
            const hoursRemaining = h.hoursRemaining - TICK_HOURS_PER_TICK;
            if (hoursRemaining > 0) {
              stillActive.push({ ...h, hoursRemaining });
              continue;
            }
            // Resolve: committed Soldiers always return to the pool (they're
            // simply no longer listed in activeHarvests below); committed
            // Capital was already spent up front and is never refunded.
            const success = Math.random() >= HARVEST_FAILURE_RATE;
            let aumGained = 0;
            if (success) {
              const headroom = Math.max(0, p.tam - scale);
              aumGained = Math.min(h.aumTarget, headroom);
              scale += aumGained;
              peakScale = Math.max(peakScale, scale);
            }
            newResults.push({
              id: `hvr-${++harvestResultIdCounter}`,
              success,
              aumTarget: h.aumTarget,
              soldiersCommitted: h.soldiersCommitted,
              capitalCommitted: h.capitalCommitted,
              aumGained,
            });
          }
          next = {
            ...next,
            activeHarvests: stillActive,
            scale,
            peakScale,
            recentHarvestResults:
              newResults.length > 0 ? [...newResults, ...p.recentHarvestResults].slice(0, 6) : p.recentHarvestResults,
          };
        }

        return next;
      });
    }, TICK_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  const setDeskAllocation = useCallback(
    (next: DeskAllocation, rush: boolean) => {
      const sum = next.research + next.execution + next.tradingFloor + next.compliance;
      if (Math.round(sum) !== 100) {
        return { ok: false, message: `Allocation must sum to 100% (currently ${Math.round(sum)}%).` };
      }
      const delta =
        Math.abs(next.research - player.deskAllocation.research) +
        Math.abs(next.execution - player.deskAllocation.execution) +
        Math.abs(next.tradingFloor - player.deskAllocation.tradingFloor) +
        Math.abs(next.compliance - player.deskAllocation.compliance);
      if (delta === 0) return { ok: true, message: "No change." };

      const label = summarizeDeskDelta(player.deskAllocation, next);
      const normalCost = Math.round((delta / 100) * player.scale * REALLOCATION_COST_RATE);

      if (player.reallocationCreditsRemaining > 0) {
        const remaining = player.reallocationCreditsRemaining - 1;
        setPlayer((p) => ({ ...p, deskAllocation: next, reallocationCreditsRemaining: remaining }));
        touch();
        logBlotter("Reallocation", `Reallocation order (free credit): ${label}`);
        return {
          ok: true,
          message: `Reallocated free using a Reallocation Credit (${remaining} remaining this Quarter).`,
        };
      }

      if (player.pendingBuildOut) {
        return {
          ok: false,
          message: "A build-out is already in progress -- Rush it to completion or wait before queuing another.",
        };
      }

      if (rush) {
        const cost = normalCost * RUSH_MULTIPLIER;
        if (cost > player.capital) {
          return { ok: false, message: `${ACTION_RUSH_BUILD_OUT} needs ${formatMoney(cost)}; you have ${formatMoney(player.capital)}.` };
        }
        setPlayer((p) => ({ ...p, deskAllocation: next, capital: p.capital - cost }));
        touch();
        logBlotter("Reallocation", `Reallocation order (${ACTION_RUSH_BUILD_OUT}): ${label}`);
        return { ok: true, message: `${ACTION_RUSH_BUILD_OUT} complete: ${label}, for ${formatMoney(cost)}.` };
      }

      if (normalCost > player.capital) {
        return { ok: false, message: `Reallocation needs ${formatMoney(normalCost)}; you have ${formatMoney(player.capital)}.` };
      }
      const hours = Math.max(4, Math.round(6 + delta / 8));
      setPlayer((p) => ({
        ...p,
        capital: p.capital - normalCost,
        pendingBuildOut: { target: next, label, hoursRemaining: hours, hoursTotal: hours, rushCost: normalCost },
      }));
      touch();
      logBlotter("Reallocation", `Reallocation order queued: ${label}`);
      return {
        ok: true,
        message: `Queued: ${label}. Completes in ${hours}h, or ${ACTION_RUSH_BUILD_OUT} now for ${formatMoney(normalCost)} more.`,
      };
    },
    [player, touch, logBlotter]
  );

  const rushPendingBuildOut = useCallback(() => {
    const pending = player.pendingBuildOut;
    if (!pending) return { ok: false, message: "No build-out in progress." };
    if (pending.rushCost > player.capital) {
      return { ok: false, message: `${ACTION_RUSH_BUILD_OUT} needs ${formatMoney(pending.rushCost)} more.` };
    }
    setPlayer((p) => ({ ...p, capital: p.capital - pending.rushCost, deskAllocation: pending.target, pendingBuildOut: null }));
    touch();
    logBlotter("Reallocation", `Build-out rushed to completion: ${pending.label}`);
    return { ok: true, message: `Build-out rushed to completion: ${pending.label}.` };
  }, [player.pendingBuildOut, player.capital, touch, logBlotter]);

  const hireStaff = useCallback(
    (role: keyof Staffing) => {
      const deskPctByRole: Record<keyof Staffing, number> = {
        analysts: player.deskAllocation.research,
        executionTraders: player.deskAllocation.execution,
        strategists: player.deskAllocation.tradingFloor,
        riskStaff: player.deskAllocation.compliance,
      };
      const max = maxStaffForDesk(player.scale, deskPctByRole[role]);
      const current = player.staffing[role];
      if (current >= max) {
        return { ok: false, message: `Desk capacity full -- expand allocation to hire more.` };
      }
      const cost = hireCost(role, current);
      if (cost > player.capital) {
        return { ok: false, message: `Hiring costs ${formatMoney(cost)}; you only have ${formatMoney(player.capital)}.` };
      }
      setPlayer((p) => ({
        ...p,
        capital: p.capital - cost,
        staffing: { ...p.staffing, [role]: p.staffing[role] + 1 },
      }));
      touch();
      logBlotter("Staffing", `Hired 1 ${STAFFING_ROLE_LABEL[role]}`);
      return { ok: true, message: `Hired for ${formatMoney(cost)}.` };
    },
    [player.deskAllocation, player.scale, player.staffing, player.capital, touch, logBlotter]
  );

  const fireStaff = useCallback(
    (role: keyof Staffing) => {
      setPlayer((p) => {
        if (p.staffing[role] <= 0) return p;
        const refund = Math.round(hireCost(role, p.staffing[role] - 1) * FIRE_REFUND_RATE);
        return {
          ...p,
          capital: p.capital + refund,
          staffing: { ...p.staffing, [role]: p.staffing[role] - 1 },
        };
      });
      touch();
      logBlotter("Staffing", `Released 1 ${STAFFING_ROLE_LABEL[role]}`);
    },
    [touch, logBlotter]
  );

  const growOrganically = useCallback(() => {
    const headroom = player.tam - player.scale;
    if (headroom <= 0) {
      return {
        ok: false,
        message: `${STAT_TAM_SHORT} exhausted -- ${GROWTH_ORGANIC} is unavailable. ${GROWTH_INORGANIC} (${VERB_RAID}) is the only remaining path.`,
      };
    }
    const amount = Math.min(ORGANIC_GROWTH_INCREMENT, headroom);
    const cost = Math.round(amount * ORGANIC_GROWTH_CAPITAL_PER_UNIT);
    if (cost > player.capital) {
      return { ok: false, message: `${GROWTH_ORGANIC} needs ${formatMoney(cost)}; you have ${formatMoney(player.capital)}.` };
    }
    setPlayer((p) => ({ ...p, capital: p.capital - cost, scale: p.scale + amount, peakScale: Math.max(p.peakScale, p.scale + amount) }));
    touch();
    logBlotter("Organic Growth", `Organic Growth order: +${amount.toLocaleString()} Operating Base`);
    return { ok: true, message: `Grew ${RESOURCE_LAND} by ${amount.toLocaleString()} for ${formatMoney(cost)}.` };
  }, [player.tam, player.scale, player.capital, touch, logBlotter]);

  const hireConsultant = useCallback(() => {
    const cost = consultantCost(player.consultants);
    if (cost > player.capital) {
      return { ok: false, message: `${ROLE_CONSULTANTS} cost ${formatMoney(cost)}; you have ${formatMoney(player.capital)}.` };
    }
    setPlayer((p) => ({ ...p, capital: p.capital - cost, consultants: p.consultants + 1 }));
    touch();
    logBlotter("Consultants", `Engaged 1 ${ROLE_CONSULTANTS.slice(0, -1)}`);
    return { ok: true, message: `Engaged a Consultant for ${formatMoney(cost)}.` };
  }, [player.consultants, player.capital, touch, logBlotter]);

  const releaseConsultant = useCallback(() => {
    setPlayer((p) => (p.consultants <= 0 ? p : { ...p, consultants: p.consultants - 1 }));
    touch();
    logBlotter("Consultants", `Released 1 ${ROLE_CONSULTANTS.slice(0, -1)}`);
  }, [touch, logBlotter]);

  const investResearch = useCallback(
    (mode: "even" | "focused", focusTrack?: RDTrackName) => {
      if (RESEARCH_INVEST_COST > player.capital) {
        return { ok: false, message: `Investing needs ${formatMoney(RESEARCH_INVEST_COST)}; you have ${formatMoney(player.capital)}.` };
      }
      if (mode === "focused" && !focusTrack) {
        return { ok: false, message: "Choose a track to focus research on." };
      }
      setPlayer((p) => {
        const tracks = { ...p.researchTracks };
        if (mode === "focused" && focusTrack) {
          tracks[focusTrack] = Math.min(100, tracks[focusTrack] + RESEARCH_FOCUSED_GAIN);
        } else {
          (Object.keys(tracks) as RDTrackName[]).forEach((k) => {
            tracks[k] = Math.min(100, tracks[k] + RESEARCH_EVEN_GAIN);
          });
        }
        return { ...p, capital: p.capital - RESEARCH_INVEST_COST, researchTracks: tracks };
      });
      touch();
      const label = mode === "focused" && focusTrack ? focusTrack : "an even split across all four tracks";
      logBlotter("R&D", `R&D investment: ${label}`);
      return { ok: true, message: `Invested ${formatMoney(RESEARCH_INVEST_COST)} in ${label}.` };
    },
    [player.capital, touch, logBlotter]
  );

  const sendHarvestOperation = useCallback(
    (aumTarget: number) => {
      if (harvestCapacity <= 0) {
        return {
          ok: false,
          message: `${RESOURCE_LAND} not properly deployed to ${DESK_EXECUTION} -- allocate at least ${HARVEST_SLOTS_PER_EXECUTION_PCT}% of ${GROUP_EXECUTION_DESK} to ${DESK_EXECUTION} to open a ${STAT_HARVEST_CAPACITY} slot.`,
        };
      }
      if (harvestSlotsAvailable <= 0) {
        return { ok: false, message: `All ${harvestCapacity} ${STAT_HARVEST_CAPACITY} slots are in use -- wait for one to resolve.` };
      }
      if (organicHeadroom <= 0) {
        return { ok: false, message: `${STAT_TAM_SHORT} exhausted -- no ${RESOURCE_LAND} headroom left to harvest.` };
      }
      if (!Number.isFinite(aumTarget) || aumTarget < HARVEST_AUM_INCREMENT || aumTarget % HARVEST_AUM_INCREMENT !== 0) {
        return { ok: false, message: `Target ${RESOURCE_LAND} must be a multiple of ${HARVEST_AUM_INCREMENT.toLocaleString()}.` };
      }
      if (aumTarget > organicHeadroom) {
        return { ok: false, message: `Target ${RESOURCE_LAND} can't exceed remaining ${STAT_TAM_SHORT} headroom (${organicHeadroom.toLocaleString()}).` };
      }
      const soldierCost = harvestSoldierCost(aumTarget);
      const capitalCost = harvestCapitalCost(aumTarget);
      if (soldiersAvailable < soldierCost) {
        return {
          ok: false,
          message: `${ACTION_HARVEST_AUM} needs ${soldierCost} ${RESOURCE_SOLDIERS}; only ${soldiersAvailable} available.`,
        };
      }
      if (capitalCost > player.capital) {
        return {
          ok: false,
          message: `${ACTION_HARVEST_AUM} needs ${formatMoney(capitalCost)}; you have ${formatMoney(player.capital)}.`,
        };
      }
      const op: HarvestOperation = {
        id: `hv-${++harvestIdCounter}`,
        aumTarget,
        soldiersCommitted: soldierCost,
        capitalCommitted: capitalCost,
        hoursRemaining: HARVEST_HOURS,
        hoursTotal: HARVEST_HOURS,
      };
      setPlayer((p) => ({
        ...p,
        capital: p.capital - capitalCost,
        activeHarvests: [...p.activeHarvests, op],
      }));
      touch();
      logBlotter(
        "Fundraising",
        `${ACTION_HARVEST_AUM}: targeting ${aumTarget.toLocaleString()} ${RESOURCE_LAND} for ${soldierCost} ${RESOURCE_SOLDIERS} + ${formatMoney(capitalCost)} ${RESOURCE_CAPITAL}`
      );
      return {
        ok: true,
        message: `Sent ${soldierCost} ${RESOURCE_SOLDIERS} to ${ACTION_HARVEST_AUM} ${aumTarget.toLocaleString()} ${RESOURCE_LAND} for ${formatMoney(capitalCost)}. Resolves in ${HARVEST_HOURS}h.`,
      };
    },
    [harvestCapacity, harvestSlotsAvailable, organicHeadroom, soldiersAvailable, player.capital, touch, logBlotter]
  );

  const canTarget = useCallback(
    (target: OpponentTrader) => {
      if (target.protected) return false;
      const range = extractionRange(player.peakNetworth);
      return target.networth >= range.min && target.networth <= range.max;
    },
    [player.peakNetworth]
  );

  const performAction = useCallback(
    (verb: Verb, target: OpponentTrader): ActionResult => {
      const targetFullName = composeFullName(target.identity);
      if (mdAvailable <= 0) {
        const result: ActionResult = {
          id: `act-${++actionIdCounter}`,
          verb,
          targetName: targetFullName,
          success: false,
          blocked: true,
          capitalDelta: 0,
          scaleDelta: 0,
          reputationDelta: 0,
          narrative: `No ${ROLE_MANAGING_DIRECTORS_SHORT} available to lead this action -- at least one must always stay uncommitted for defense.`,
          timestamp: "just now",
        };
        setActionLog((log) => [result, ...log].slice(0, 20));
        return result;
      }

      const lean = ARCHETYPE_LEAN[player.archetype];
      let power = 1;
      let desk: DeskKey = "research";
      if (verb === VERB_RAID) {
        power = lean.raid;
        desk = "execution";
      } else if (verb === VERB_ESPIONAGE) {
        power = lean.espionage;
        desk = "research";
      } else {
        power = lean.market;
        desk = "tradingFloor";
      }
      const deskPct = player.deskAllocation[desk];
      const staffCount =
        desk === "execution"
          ? player.staffing.executionTraders
          : desk === "research"
            ? player.staffing.analysts
            : player.staffing.strategists;
      const trackPct = player.researchTracks[DESK_KEY_TO_TRACK[desk]] ?? 0;
      let effectivePower =
        power * (1 + 0.06 * staffCount) * (1 + deskPct / 200) * (1 + (trackPct / 100) * RESEARCH_TRACK_BONUS_MAX);
      if (verb === VERB_RAID) {
        effectivePower *= 1 + CONSULTANT_POWER_PER_UNIT * player.consultants;
        effectivePower *= 1 + contingencyStaffingBonus(player.capital, player.alertLevel);
      }
      const defense = 1 + target.reputation / 160;
      const roll = defense * (0.65 + Math.random() * 0.5);
      const success = effectivePower > roll;

      let capitalDelta = 0;
      let scaleDelta = 0;
      let reputationDelta = 0;
      let narrative = "";

      if (verb === VERB_RAID) {
        if (success) {
          capitalDelta = Math.round(target.capital * 0.12);
          scaleDelta = Math.round(target.scale * 0.06);
          narrative = `${VERB_RAID} succeeded against ${targetFullName} -- captured Capital and ${GROWTH_INORGANIC} to Operating Base.`;
        } else {
          capitalDelta = -Math.round(player.capital * 0.03);
          narrative = `${VERB_RAID} against ${targetFullName} was rebuffed by their Compliance desk -- took losses on the way in.`;
        }
        const nearBandEdge = target.networth < player.peakNetworth * (MATCHMAKING_BAND + 0.1);
        reputationDelta = success ? (nearBandEdge ? -3 : 1) : -1;
      } else if (verb === VERB_ESPIONAGE) {
        if (success) {
          capitalDelta = Math.round(target.capital * 0.04);
          narrative = `${VERB_ESPIONAGE} run against ${targetFullName} came back clean -- pulled desk intel and a skim of Capital.`;
          reputationDelta = 0;
        } else {
          narrative = `${VERB_ESPIONAGE} run against ${targetFullName} was detected -- no resources moved.`;
          reputationDelta = -1;
        }
      } else {
        if (success) {
          narrative = `${VERB_MARKET_MOVE} landed on ${targetFullName} -- their next moves run at a disadvantage this Quarter.`;
          reputationDelta = 0;
        } else {
          narrative = `${VERB_MARKET_MOVE} fizzled against ${targetFullName} -- ${RESOURCE_EDGE} spent, no effect landed.`;
          reputationDelta = 0;
        }
      }

      const alphaCost = verb === VERB_MARKET_MOVE ? Math.min(player.alpha, 180) : 0;
      const mdEntry: CommittedMD = {
        id: `md-${++mdIdCounter}`,
        verb,
        targetName: targetFullName,
        hoursRemaining: MD_ASSIGNMENT_HOURS[verb] ?? 4,
        hoursTotal: MD_ASSIGNMENT_HOURS[verb] ?? 4,
      };
      const alertRise = ALERT_LEVEL_RISE[verb] ?? 2;

      setPlayer((p) => {
        const nextCapital = Math.max(0, p.capital + capitalDelta);
        const nextScale = Math.max(0, p.scale + scaleDelta);
        const nextReputation = Math.min(100, Math.max(0, p.reputation + reputationDelta));
        const nextAlpha = Math.max(0, p.alpha - alphaCost);
        const nextNetworth = computeNetworth({ capital: nextCapital, scale: nextScale, staffing: p.staffing });
        return {
          ...p,
          capital: nextCapital,
          scale: nextScale,
          reputation: nextReputation,
          alpha: nextAlpha,
          alertLevel: Math.min(100, p.alertLevel + alertRise),
          committedMDs: [...p.committedMDs, mdEntry],
          peakNetworth: Math.max(p.peakNetworth, nextNetworth),
          peakScale: Math.max(p.peakScale, nextScale),
          peakReputation: Math.max(p.peakReputation, nextReputation),
        };
      });
      touch();
      logBlotter("Verb Action", `${verb} launched against ${targetFullName} -- ${success ? "succeeded" : "failed"}`);

      if (verb === VERB_RAID && success) {
        setOpponents((prev) =>
          prev.map((o) =>
            o.id === target.id
              ? { ...o, capital: Math.max(0, o.capital - capitalDelta), scale: Math.max(0, o.scale - scaleDelta) }
              : o
          )
        );
      }

      const result: ActionResult = {
        id: `act-${++actionIdCounter}`,
        verb,
        targetName: targetFullName,
        success,
        blocked: false,
        capitalDelta,
        scaleDelta,
        reputationDelta,
        narrative,
        timestamp: "just now",
      };
      setActionLog((log) => [result, ...log].slice(0, 20));
      return result;
    },
    [player, mdAvailable, touch, logBlotter]
  );

  const setArchetype = useCallback(
    (a: ArchetypeName) => {
      setPlayer((p) => ({ ...p, archetype: a }));
      touch();
    },
    [touch]
  );

  const value: GameStateValue = {
    player,
    opponents,
    networth,
    desks: player.deskAllocation,
    staffing: player.staffing,
    actionLog,
    blotter,
    lastUpdated,
    extractionRange: extRange,
    organicHeadroom,
    mdAvailable,
    mdReserved: MD_RESERVED_FOR_DEFENSE,
    soldiersAvailable,
    soldiersCommitted,
    harvestCapacity,
    harvestSlotsAvailable,
    setDeskAllocation,
    rushPendingBuildOut,
    hireStaff,
    fireStaff,
    growOrganically,
    hireConsultant,
    releaseConsultant,
    investResearch,
    sendHarvestOperation,
    performAction,
    canTarget,
    setArchetype,
  };

  return <GameStateContext.Provider value={value}>{children}</GameStateContext.Provider>;
}

export function useGameState() {
  const ctx = useContext(GameStateContext);
  if (!ctx) throw new Error("useGameState must be used within GameStateProvider");
  return ctx;
}

export const ALL_ARCHETYPES = ARCHETYPES;
export { ROLE_ANALYSTS, ROLE_EXECUTION_TRADERS, ROLE_STRATEGISTS, ROLE_RISK_STAFF };
