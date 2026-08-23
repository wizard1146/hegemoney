/**
 * Hegemoney balance simulation core (CONCEPT.md §2.11 Desk Allocation & Staffing).
 *
 * TypeScript port of balance-sim.py, exposed as a pure function so the API
 * route and any future caller can run it with arbitrary tunable parameters.
 * Explicitly provisional -- first-pass Quarter 1 numbers are meant to be
 * revised from real observed data, not treated as final.
 */

import { marketDataProvider } from "./marketData";

export type Verb = "espionage" | "position" | "market";
export type Desk = "research" | "execution" | "trading_floor" | "compliance";
export type Archetype = "Quant" | "Momentum" | "Arbitrage" | "Value" | "Macro";
export type Policy = "raider" | "turtle" | "balanced";

export const DESK_TO_VERB: Record<Exclude<Desk, "compliance">, Verb> = {
  research: "espionage",
  execution: "position",
  trading_floor: "market",
};

export interface ArchetypeLean {
  espionage: number;
  position: number;
  market: number;
  overhead_cost: number;
  capital_prod: number;
}

export const DEFAULT_ARCHETYPES: Record<Archetype, ArchetypeLean> = {
  Quant: { espionage: 1.15, position: 1.0, market: 0.85, overhead_cost: 0.9, capital_prod: 1.0 },
  Momentum: { espionage: 0.85, position: 1.15, market: 1.0, overhead_cost: 1.1, capital_prod: 1.05 },
  Arbitrage: { espionage: 1.1, position: 1.0, market: 1.0, overhead_cost: 1.0, capital_prod: 1.0 },
  Value: { espionage: 0.85, position: 0.85, market: 0.85, overhead_cost: 0.85, capital_prod: 1.15 },
  Macro: { espionage: 1.0, position: 0.9, market: 1.15, overhead_cost: 1.0, capital_prod: 0.95 },
};

export interface TuningParams {
  capitalPerStaff: number;
  staffEffectPerHead: number;
  complianceOverheadReductionPerAlloc: number;
  passiveAumGrowth: number;
  passiveCapitalGrowth: number;
  raidCaptureFraction: number;
  baseOverhead: number;
  ticks: number;
  trials: number;
}

export const DEFAULT_TUNING: TuningParams = {
  capitalPerStaff: 25,
  staffEffectPerHead: 0.1,
  complianceOverheadReductionPerAlloc: 0.35,
  passiveAumGrowth: 2,
  passiveCapitalGrowth: 3,
  raidCaptureFraction: 0.12,
  baseOverhead: 2,
  ticks: 200,
  trials: 20,
};

export interface DeskAllocation {
  research: number;
  execution: number;
  trading_floor: number;
  compliance: number;
}

export interface TraderConfig {
  name: string;
  archetype: Archetype;
  deskAlloc: DeskAllocation;
  policy: Policy;
}

interface TraderState extends TraderConfig {
  capital: number;
  aum: number;
}

export interface TraderResult {
  name: string;
  archetype: Archetype;
  policy: Policy;
  avgFinalCapital: number;
  min: number;
  max: number;
}

// simple seeded RNG so trials are reproducible given the same seed
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function staffCount(t: TraderState, desk: Desk, tuning: TuningParams): number {
  return (t.aum * (t.deskAlloc[desk] ?? 0)) / tuning.capitalPerStaff;
}

function verbPower(
  t: TraderState,
  verb: Verb,
  archetypes: Record<Archetype, ArchetypeLean>,
  tuning: TuningParams
): number {
  const desk = (Object.keys(DESK_TO_VERB) as Array<keyof typeof DESK_TO_VERB>).find(
    (d) => DESK_TO_VERB[d] === verb
  )!;
  const staff = staffCount(t, desk, tuning);
  return archetypes[t.archetype][verb] * (1 + tuning.staffEffectPerHead * staff);
}

function overheadCost(
  t: TraderState,
  archetypes: Record<Archetype, ArchetypeLean>,
  tuning: TuningParams,
  trendMultiplier: number
): number {
  const reduction = 1 - tuning.complianceOverheadReductionPerAlloc * (t.deskAlloc.compliance ?? 0);
  return tuning.baseOverhead * reduction * archetypes[t.archetype].overhead_cost * (2 - trendMultiplier);
}

function tick(
  traders: TraderState[],
  archetypes: Record<Archetype, ArchetypeLean>,
  tuning: TuningParams,
  rng: () => number,
  volatility: number,
  trend: number
) {
  for (const t of traders) {
    t.aum += tuning.passiveAumGrowth;
    t.capital += tuning.passiveCapitalGrowth * archetypes[t.archetype].capital_prod * trend;
    t.capital -= overheadCost(t, archetypes, tuning, trend);
    t.capital = Math.max(t.capital, 0);
  }

  for (const t of traders) {
    if (t.policy !== "raider") continue;
    const others = traders.filter((o) => o !== t);
    if (others.length === 0) continue;
    const target = others.reduce((a, b) => (b.capital > a.capital ? b : a));
    const power = verbPower(t, "position", archetypes, tuning);
    const defense = 1.0 + 0.5 * (target.deskAlloc.compliance ?? 0);
    const roll = defense * (0.7 + rng() * 0.3 * volatility);
    if (power > roll) {
      const capTake = target.capital * tuning.raidCaptureFraction;
      const aumTake = target.aum * tuning.raidCaptureFraction;
      target.capital -= capTake;
      target.aum -= aumTake;
      t.capital += capTake;
      t.aum += aumTake;
    }
  }
}

export interface TraderHistoryPoint {
  tick: number;
  capital: number;
  aum: number;
}

export interface SimulationOutput {
  results: TraderResult[];
  /** Per-trader time series, averaged across all trials tick-by-tick */
  history: Record<string, TraderHistoryPoint[]>;
}

export async function runSimulation(
  traderConfigs: TraderConfig[],
  archetypesOverride: Partial<Record<Archetype, Partial<ArchetypeLean>>> | undefined,
  tuningOverride: Partial<TuningParams> | undefined
): Promise<SimulationOutput> {
  const tuning: TuningParams = { ...DEFAULT_TUNING, ...tuningOverride };
  const archetypes: Record<Archetype, ArchetypeLean> = JSON.parse(JSON.stringify(DEFAULT_ARCHETYPES));
  if (archetypesOverride) {
    for (const [name, overrides] of Object.entries(archetypesOverride)) {
      archetypes[name as Archetype] = { ...archetypes[name as Archetype], ...overrides };
    }
  }

  const conditions = await marketDataProvider.getConditions();

  const totals: Record<string, number[]> = {};
  // sum of capital/aum at each tick, across trials -- averaged into history below
  const historySum: Record<string, { capital: number; aum: number }[]> = {};
  for (const cfg of traderConfigs) {
    totals[cfg.name] = [];
    historySum[cfg.name] = Array.from({ length: tuning.ticks }, () => ({ capital: 0, aum: 0 }));
  }

  for (let trial = 0; trial < tuning.trials; trial++) {
    const rng = mulberry32(trial + 1);
    const state: TraderState[] = traderConfigs.map((c) => ({
      ...c,
      capital: 100,
      aum: 100,
    }));
    for (let i = 0; i < tuning.ticks; i++) {
      tick(state, archetypes, tuning, rng, conditions.volatility, conditions.trend);
      for (const t of state) {
        historySum[t.name][i].capital += t.capital;
        historySum[t.name][i].aum += t.aum;
      }
    }
    for (const t of state) totals[t.name].push(t.capital);
  }

  const history: Record<string, TraderHistoryPoint[]> = {};
  for (const cfg of traderConfigs) {
    history[cfg.name] = historySum[cfg.name].map((sum, i) => ({
      tick: i + 1,
      capital: Math.round((sum.capital / tuning.trials) * 10) / 10,
      aum: Math.round((sum.aum / tuning.trials) * 10) / 10,
    }));
  }

  const results = traderConfigs
    .map((cfg) => {
      const vals = totals[cfg.name];
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      return {
        name: cfg.name,
        archetype: cfg.archetype,
        policy: cfg.policy,
        avgFinalCapital: Math.round(avg * 10) / 10,
        min: Math.round(Math.min(...vals) * 10) / 10,
        max: Math.round(Math.max(...vals) * 10) / 10,
      };
    })
    .sort((a, b) => b.avgFinalCapital - a.avgFinalCapital);

  return { results, history };
}

export const DEFAULT_TRADERS: TraderConfig[] = [
  { name: "Raider-Momentum", archetype: "Momentum", deskAlloc: { execution: 0.6, research: 0.1, trading_floor: 0.1, compliance: 0.2 }, policy: "raider" },
  { name: "Turtle-Value", archetype: "Value", deskAlloc: { execution: 0.1, research: 0.1, trading_floor: 0.1, compliance: 0.7 }, policy: "turtle" },
  { name: "Balanced-Quant", archetype: "Quant", deskAlloc: { execution: 0.25, research: 0.25, trading_floor: 0.25, compliance: 0.25 }, policy: "balanced" },
  { name: "Balanced-Momentum", archetype: "Momentum", deskAlloc: { execution: 0.25, research: 0.25, trading_floor: 0.25, compliance: 0.25 }, policy: "balanced" },
  { name: "Raider-Quant", archetype: "Quant", deskAlloc: { execution: 0.6, research: 0.1, trading_floor: 0.1, compliance: 0.2 }, policy: "raider" },
  { name: "Raider-Value", archetype: "Value", deskAlloc: { execution: 0.6, research: 0.1, trading_floor: 0.1, compliance: 0.2 }, policy: "raider" },
  { name: "AllIn-Compliance", archetype: "Quant", deskAlloc: { execution: 0.1, research: 0.1, trading_floor: 0.1, compliance: 0.7 }, policy: "turtle" },
];
