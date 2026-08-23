"""
Hegemoney balance simulation - Desk Allocation & Staffing (CONCEPT.md §2.11).

Purpose: derive first-pass Quarter 1 numbers by simulating bot policies
against each other, not by hand-picking values from pure reasoning.
Explicitly provisional -- see §2.11's scope note. Expected to be revised
for Quarter 2 based on real observed data, same as Utopia/Eternum patch
balance age-to-age.

Design inputs already locked (not what this script decides):
  - Desk/staffing dominates a trader's strength; archetype is a starting
    lean, not the main determinant.
  - Raiding must be necessary to keep pace -- passive-only growth should
    lose to any real raiding policy.
  - Common Capital-cost-per-effect exchange rate across desks/roles, so
    no single desk is a strictly dominant investment.

What this script tunes: whether the numbers below actually produce that
target *behavior*, checked empirically rather than assumed.
"""

import random

random.seed(42)  # deterministic run for reproducible comparisons across tuning passes

# ---- Archetype base leans: intentionally SMALL (~10-15%) so desk/staffing dominates ----
ARCHETYPES = {
    "Quant":     {"espionage": 1.15, "position": 1.00, "market": 0.85, "overhead_cost": 0.90, "capital_prod": 1.00},
    "Momentum":  {"espionage": 0.85, "position": 1.15, "market": 1.00, "overhead_cost": 1.10, "capital_prod": 1.05},
    "Arbitrage": {"espionage": 1.10, "position": 1.00, "market": 1.00, "overhead_cost": 1.00, "capital_prod": 1.00},
    "Value":     {"espionage": 0.85, "position": 0.85, "market": 0.85, "overhead_cost": 0.85, "capital_prod": 1.15},
    "Macro":     {"espionage": 1.00, "position": 0.90, "market": 1.15, "overhead_cost": 1.00, "capital_prod": 0.95},
}

DESK_TO_VERB = {"research": "espionage", "execution": "position", "trading_floor": "market"}

# Common exchange rate -- same across all desks/roles on purpose (no dominant desk)
CAPITAL_PER_STAFF = 25.0
STAFF_EFFECT_PER_HEAD = 0.10   # the "desk/staffing dominates" lever -- bigger swing than archetype's ~15%
COMPLIANCE_OVERHEAD_REDUCTION_PER_ALLOC = 0.35  # at 100% compliance allocation, cuts overhead cost by 35%

PASSIVE_AUM_GROWTH = 2.0
PASSIVE_CAPITAL_GROWTH = 3.0
RAID_CAPTURE_FRACTION = 0.12
BASE_OVERHEAD = 2.0

TICKS = 200
NUM_TRIALS = 20  # re-run with different random seeds to check the result isn't a fluke


class Trader:
    def __init__(self, name, archetype, desk_alloc, policy):
        self.name = name
        self.archetype = archetype
        self.desk_alloc = desk_alloc  # dict: desk -> fraction of AUM, sums to 1.0
        self.policy = policy  # "raider" | "turtle" | "balanced"
        self.capital = 100.0
        self.aum = 100.0

    def staff_count(self, desk):
        return (self.aum * self.desk_alloc.get(desk, 0.0)) / CAPITAL_PER_STAFF

    def verb_power(self, verb):
        desk = {v: k for k, v in DESK_TO_VERB.items()}[verb]
        staff = self.staff_count(desk)
        return ARCHETYPES[self.archetype][verb] * (1 + STAFF_EFFECT_PER_HEAD * staff)

    def overhead_cost(self):
        reduction = 1 - COMPLIANCE_OVERHEAD_REDUCTION_PER_ALLOC * self.desk_alloc.get("compliance", 0.0)
        return BASE_OVERHEAD * reduction * ARCHETYPES[self.archetype]["overhead_cost"]


def tick(traders):
    for t in traders:
        t.aum += PASSIVE_AUM_GROWTH
        t.capital += PASSIVE_CAPITAL_GROWTH * ARCHETYPES[t.archetype]["capital_prod"]
        t.capital -= t.overhead_cost()
        t.capital = max(t.capital, 0.0)

    for t in traders:
        if t.policy != "raider":
            continue
        target = max((o for o in traders if o is not t), key=lambda o: o.capital)
        power = t.verb_power("position")
        defense = 1.0 + 0.5 * target.desk_alloc.get("compliance", 0.0)
        if power > defense * (0.7 + random.random() * 0.3):
            cap_take = target.capital * RAID_CAPTURE_FRACTION
            aum_take = target.aum * RAID_CAPTURE_FRACTION
            target.capital -= cap_take
            target.aum -= aum_take
            t.capital += cap_take
            t.aum += aum_take


def make_traders():
    return [
        Trader("Raider-Momentum",   "Momentum",  {"execution": 0.6, "research": 0.1, "trading_floor": 0.1, "compliance": 0.2}, "raider"),
        Trader("Turtle-Value",      "Value",     {"execution": 0.1, "research": 0.1, "trading_floor": 0.1, "compliance": 0.7}, "turtle"),
        Trader("Balanced-Quant",    "Quant",     {"execution": 0.25, "research": 0.25, "trading_floor": 0.25, "compliance": 0.25}, "balanced"),
        Trader("Balanced-Momentum", "Momentum",  {"execution": 0.25, "research": 0.25, "trading_floor": 0.25, "compliance": 0.25}, "balanced"),
        Trader("Raider-Quant",      "Quant",     {"execution": 0.6, "research": 0.1, "trading_floor": 0.1, "compliance": 0.2}, "raider"),
        Trader("Raider-Value",      "Value",     {"execution": 0.6, "research": 0.1, "trading_floor": 0.1, "compliance": 0.2}, "raider"),
        Trader("AllIn-Compliance",  "Quant",     {"execution": 0.1, "research": 0.1, "trading_floor": 0.1, "compliance": 0.7}, "turtle"),
    ]


def run_trial(seed):
    random.seed(seed)
    traders = make_traders()
    for _ in range(TICKS):
        tick(traders)
    return traders


def main():
    totals = {t.name: [] for t in make_traders()}
    for trial in range(NUM_TRIALS):
        traders = run_trial(trial)
        for t in traders:
            totals[t.name].append(t.capital)

    print(f"{'Trader':22s} {'archetype':10s} {'policy':9s} {'avg final capital':>18s} {'min':>8s} {'max':>8s}")
    template = make_traders()
    by_avg = sorted(totals.items(), key=lambda kv: -sum(kv[1]) / len(kv[1]))
    lookup = {t.name: t for t in template}
    for name, vals in by_avg:
        avg = sum(vals) / len(vals)
        t = lookup[name]
        print(f"{name:22s} {t.archetype:10s} {t.policy:9s} {avg:18.1f} {min(vals):8.1f} {max(vals):8.1f}")


if __name__ == "__main__":
    main()
