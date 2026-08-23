# GUIDE.md — Race to the Top of Secret Tower

Working design doc. Draft status — not legally reviewed, not a build spec.

## Core Concept

Teams of four wizards (plus two backups) race up a tower, battling fixed-policy monsters floor by
floor. First team to the top wins. Fully deterministic, fully transparent —
no chance, no purchasable resources, no monetary prize — designed to stay
clear of gambling and securities law while running on Robinhood Chain (an
Arbitrum Orbit optimistic rollup with no native ZK/privacy tech).

Built on top of the existing Orderflow Wizards NFT collection (fixed supply,
no admin hooks — that contract stays untouched by everything below).

## Progression Resource

- MANA accrues to wizard NFT holders passively over time (earn-only, never
  purchasable, ideally non-transferable).
- Spent pre-run to buy spells/potions/loadout before a tower attempt — not
  spent live during combat.

## Board / Topology

- **Hex-shaped board, radius 6** — 13 hexes across at the widest row, 127
  hexes total. Cleaner adjacency, distance, and movement arithmetic, and
  every neighbor is equidistant (no diagonal ambiguity like square grids
  have).
- Distance = `(|dx| + |dy| + |dz|) / 2`.
- Full visibility, no fog of war. Hidden grid state would require a genuine
  ZK-privacy subsystem (e.g. a Noir circuit proving move legality without
  revealing position).
- Movement: fixed primitives only — `MOVE(direction, steps)` or
  `MOVE(toward/away, target, steps)`. No dynamic pathfinding.
- Board size affects state size and DSL spatial-reasoning space, but **not**
  proving cost directly — proving cost scales with executed opcodes/cycles
  per policy, not tile count. Per-tile effects (terrain, AoE spells covering
  multiple hexes) would add cycles the same way extra IF-branches do — worth
  tracking as scope grows.

## Combat System

- 6 schools of magic × 18 spells = **108 spells**
- ~**20 stackable modifiers** (pets, artifacts, clothes, runes)
- Monster movesets drawn from a pool of ~**200 skills**

## Combat Stats

Seven-stat model, replacing a single HP pool with a layered mitigation
chain plus separate resource and ordering stats — each stat has a distinct
mechanical job rather than being a parallel health bar:

| Stat | Governs | Mechanical role |
|---|---|---|
| Fortitude | Rate Toughness depletes | Not a pool itself — shapes how fast a unit's buffer wears down as it absorbs Injury (raw incoming damage) |
| Toughness | Injury mitigation | Buffer stat; how much of an attack's Injury gets through to Health is determined by current Toughness |
| Health | Elimination | Reduced only once Toughness is depleted. **Reaching 0 is the sole elimination trigger** — knocked out, backup replacement fires (see Team Composition) |
| Resilience | Willpower regen rate | Governs how fast Willpower recovers |
| Willpower | Spell cost resource | In-combat resource spells cost each turn — distinct from **MANA** (meta-progression/shop currency spent pre-run; Willpower is combat-only, MANA never enters combat) |
| Reflexes | Action/reaction capacity per tick | Deterministic capacity value — e.g. higher Reflexes allows both move + cast in one tick, or more `ON`-triggered reactions to fire. Not a dodge/chance mechanic (rejected — reintroduces probability) |
| Initiative | Turn/action ordering | Governs resolution order within a tick — role relative to the DSL's fixed `PRIORITY` tie-break field needs confirming (whether Initiative replaces it, sets a base that `PRIORITY` breaks ties on, or is independent) |

## Stances

Six stances total — **four base** (available from the start) and **two
unlockable** (via MANA spend or achievement, same permanent per-wizard
unlock model as spells/modifiers).

Stance is a **per-turn choice**, committed as part of that turn's action
alongside the spell/movement choice — not a per-run loadout choice — since
it needs to flex turn-to-turn as a fight develops. Mechanically, each
stance applies a fixed, deterministic modifier table to spell resolution
(damage multiplier, cost adjustment, unlocking a stance-gated spell
variant) — same table-lookup cost class as everything else in the engine.

**Base stances:**

| Stance | Lean | Effect |
|---|---|---|
| Broad | Generalist | Small bonus applied across all schools, no specialization |
| Tuning | Support | Buffs Resilience/Willpower regen rate |
| Ascend | Offense | Boosts damage output, likely at a Toughness tradeoff (glass-cannon positioning) |
| Diametric | Counter | Bonus applied against a specific opposing stance or school (fixed lookup table, not chance-based — deterministic rock-paper-scissors) |

**Unlockable stances:**

| Stance | Lean | Effect |
|---|---|---|
| Grid | Positioning | Bonus tied to formation/adjacency on the hex board |
| Veiled | Defense | Bonus to Toughness or Injury reduction |

Exact modifier values TBD — table above is the thematic assignment agreed
so far, not final numbers.

## After-Effects

Spells can attach a **status effect** to a target (ally or enemy) that
persists for a fixed number of ticks and modifies future spell resolution
— e.g. an effect that blocks a school, amplifies incoming Injury, or
silences casting. This plugs into the DSL's existing `ON` trigger syntax
(`ON ally.status == X THEN ...`) with no new language construct required,
just a richer status-effect enum.

Two rules need to be fixed and applied consistently once effect design
starts:
- **Resolution timing** — effects apply at a fixed point in the tick
  (e.g. start-of-tick, before actions resolve), so there's no ambiguity
  when multiple effects are live simultaneously.
- **Stacking rule** — whether reapplying the same effect refreshes
  duration or stacks additively. Pick one behavior and apply it uniformly
  across all effects.

## Team Composition

- **Team of 4 active members, plus 2 backups.**
- **Backup activation**: a backup enters play the tick immediately after an
  active member's HP hits 0 (not mid-tick — avoids ordering ambiguity with
  simultaneous resolution).
- **Backup spawn location**: fixed backup-zone hex within the team's
  starting zone (not the fallen member's hex) — keeps board state at spawn
  fully deterministic and consistent with the fixed, symmetric starting
  zones decision below, rather than spawning into a tactical position the
  team didn't choose.
- **Fill order if multiple members fall**: backups enter in a fixed rule
  (e.g. token-ID order), first vacancy filled first.
- **Commit implication**: all 6 policies (4 active + 2 backup) are
  pre-committed together each run, since backups may become live mid-run —
  this doesn't reduce total commit payload versus a straight team-of-6, it
  changes *when* each policy activates.

## Player Action Model — Bespoke DSL

- Players write a decision-tree policy per character before the run:
  `IF / ELSE_IF / ELSE` branches plus `ON`-triggered reactions, referencing
  spells/modifiers/grid state via fixed enums (no strings, no dynamic
  lookups at execution time).
- Compiles to a compact, fixed-width opcode array. The **compiled form** is
  what's hashed and committed, not the readable source.
- Hard limits baked into the compiler:
  - Max opcode count per policy (bounds cost regardless of catalog size)
  - No loops, no recursion
  - Integer-only comparisons
  - Fixed enum references, resolved at compile time

Example (illustrative, not final syntax):

```
POLICY Wizard6193 {
  PRIORITY 2

  IF distance(self, nearest(enemy)) <= 2
    AND mana >= 3
    AND nearest(enemy).status != Warded
  THEN CAST(Fireball, target: nearest(enemy))

  ELSE IF distance(self, nearest(enemy)) > 2
  THEN MOVE(toward(nearest(enemy)), steps: 2)

  ELSE CAST(BasicStrike, target: nearest(enemy))

  ON ally.health < 20% THEN CAST(Ward, target: ally)
}
```

## Monsters

- Use the **same DSL and execution engine** as players — one deterministic,
  provable execution model instead of a separate "game master" system that
  would need its own trust story.
- Pre-authored, not player-authored. No commit-reveal needed since nothing's
  hidden — monster policies can be fully public ahead of time.
- Difficulty scales via opcode complexity / skill-pool usage per floor, not
  stat inflation.
- **Decision: fully fixed policies (Option 1).** Every team on a given floor
  fights the identical monster policy, same starting stats. Zero chance,
  zero fairness disputes, fully learnable and publishable. (Seeded
  variation was considered and deferred — Robinhood Chain's sequencer is
  centralized, so block-hash-derived seeds would be manipulable by whoever
  controls ordering; not worth the ambiguity for launch.)

## Starting Positions

- **Fixed, symmetric zones per floor** — team enters from a pre-authored
  zone (published alongside the floor's fixed monster policy), same every
  run. Zero ambiguity, nothing to dispute.
- **Formation within the zone is a committed player choice**, bundled into
  the same commit-reveal payload as the DSL policies — which of the 4
  active wizards occupies which hex is a real tactical decision, not a
  fixed ordering rule, without introducing any chance.
- **Backup zone** is a separate fixed set of hexes within the team's zone
  (see Team Composition above).
- Ruled out: block-hash-derived or random spawn assignment (same
  manipulability concern as monster seeding — Robinhood Chain's sequencer
  is centralized); MANA-based bidding for preferred hexes (reintroduces a
  pay-for-advantage dynamic adjacent to the reward-structure risk already
  ruled out elsewhere).

## Scheduling / Ranking

- **No global lobby, no shared tick counter.** Each team's tower attempt is
  its own independent instance, starting at local tick 0 whenever that team
  joins — a team joining at block 12 and a team joining at block 16 run on
  offset timelines with no dependency on each other. Chainlink Automation
  fires at a fixed real-world cadence and advances whichever active
  instances have a pending commit; it never waits for a "full deck" of
  teams to be present.
- **Primary ranking metric: turns used to reach the top**, not wall-clock
  time. This makes the competition fully async-fair — a team starting mid-
  season and clearing in fewer turns outranks an earlier team that took
  more turns — and keeps the core competitive metric about strategic
  efficiency (policy quality, loadout, formation) rather than who reacted
  fastest to tower-open or who never missed a commit window. Wall-clock
  ranking was considered and rejected: it rewards early/attentive starts
  over strategy, and edges toward a timing advantage uncomfortably close to
  a race condition, which is a bad property to reward given Robinhood
  Chain's centralized sequencer.
- **Secondary, non-ranking marker: "first team to summit this season."**
  Wall-clock based, but purely a historical/flavor credit (feeds the
  naming-rights reward mechanic) — not a competitive ranking, so it doesn't
  need the same fairness guarantee.

## Shop / Inventory

- **Pre-run only.** Loadout selection happens before a run starts and is
  frozen once it begins — consistent with skill/action sets being fixed at
  run start and with keeping determinism airtight (no mid-run purchase
  decisions to commit/reveal).
- **MANA-only pricing, MANA stays earn-only.** No cash on-ramp to MANA
  anywhere in or near the shop, now or later — this is the load-bearing
  legal constraint from the reward-structure discussion, and any purchase
  path would undermine it.
- **Category split**:
  - **Spells** — permanently unlocked once (via MANA spend or achievement),
    then freely selectable each run. Not re-purchased per attempt.
  - **Modifiers** (pets, artifacts, clothes, runes) — owned persistently,
    equipped per-run, same logic as spells.
  - **Potions** — the one truly consumable category, bought fresh each run
    with MANA. This is where the real pre-run spend decision lives (stock
    up now vs. save MANA toward a bigger unlock).
- **Unlocks apply to the wizard, not the owner wallet** — tied to the
  individual wizard token ID, not a shared account-level entitlement.
- **Bundled into the run commit.** Loadout selection is part of the same
  pre-run commit as formation and DSL policy — one atomic commit, not a
  separate live shop transaction on its own timeline.

### Per-wizard seasonal spend cap

- **Problem**: an owner holding many wizards could funnel MANA from idle
  wizards into one active wizard, defeating the passive-accrual pacing the
  whole MANA system is built on.
- **Fix**: a hard spend cap tracked **per wizard token ID, per season**,
  enforced in the shop/spend contract (additive layer, doesn't touch the
  frozen NFT contract). Enforced on spend, not on accrual or transfer — so
  it doesn't matter whether MANA was self-earned or funneled in from other
  wizards the same owner holds; once a wizard hits its season cap, further
  spend is blocked regardless of source.
- **Sizing**: cap ≈ full spell/modifier unlock set + enough potions for
  several runs — high enough a normal single-wizard player never feels
  throttled, low enough that funneling in extra MANA buys nothing past it.
  Size empirically once potion/unlock costs are set; playtest whether
  normal play ever approaches the cap.
- **Reset: clean, full reset at each season boundary.** No partial carry-
  forward — carrying unused cap forward would reopen the same stacking
  concern, just spread across seasons instead of within one.
- **What this doesn't solve (intentionally out of scope here)**: a
  many-wizard owner can still run many separate, independently-capped tower
  attempts. That's a volume/opportunity advantage, not a stacking
  advantage — each attempt is still bounded by its own cap and has to be
  played on its own merits, with no chance element or shared prize pool
  being diluted. If per-wizard attempt volume itself later feels like a
  problem, the fix is a separate lever (e.g. a per-wizard cooldown between
  attempts), not a change to this cap.

## Smart Contract Architecture

- **Master Registry** — points to the current active season contract
  address (retains history of past seasons for leaderboard/achievement
  lookups after rotation), and holds the registry of permitted NFT
  contracts (addable/adjustable). Kept deliberately minimal — the one
  contract that persists across every season, so it carries the most
  long-term risk if it does too much. Its admin function is scoped only to
  "which NFT collections can play" — never game outcomes, MANA balances, or
  player state — and that scope should be stated plainly wherever the
  system is documented, rather than leaving an unscoped admin key silently
  in place.
- **Season contract — fresh immutable deployment per season, not
  upgradeable.** Floor layouts, monster policies, and spell/stance tables
  for a season are locked at deploy time — fully auditable, nothing can be
  quietly changed mid-season. Balance changes or new content become **new
  seasons**, not silent mutations to a shared contract — consistent with
  the clean per-season reset already decided for MANA caps, and reinforces
  the seasonal-rotation design goal (keeps the meta fresh via genuinely new
  deployments, not patches). Master swaps its pointer when a new season
  goes live.
- **Supporting contracts, persistent across seasons** (season-tagged where
  relevant, rather than redeployed each time):
  - **MANA accrual + spend contract** — per-wizard balance, per-wizard
    per-season spend cap (reads Master's active-season pointer).
  - **Unlock/inventory contract** — permanent per-wizard spell/modifier/
    stance unlocks; persists across seasons since these are lasting
    progression, not seasonal state.
  - **Achievement contract** — naming-rights credits and seasonal allowance
    grants; persistent ledger, season-tagged entries.
  - **Commit-reveal contract** — per-team, per-tick commit hashes and
    reveals; scoped to the active season, cleared/archived at season end.
  - **ZK verifier contract** — receives the RISC Zero proof + public
    outputs from each resolved tick, verifies it, and is the only
    component authorized to write state updates into the season contract.
    This is the system's actual trust anchor — highest-scrutiny piece of
    the stack, since a bug here undermines the no-chance/no-unfair-
    advantage guarantee for the whole game.

### Leaderboards

- Onchain sorting of a dynamic leaderboard is expensive and unnecessary —
  design around **events, not a query-heavy ABI**.
- Season contract emits structured events on ranking-relevant state
  changes — e.g. `TowerCleared(teamId, turnsUsed, timestamp)`,
  `TeamEliminated(teamId, floorReached, turnsUsed)`.
- An off-chain indexer (subgraph-style, or a lightweight backend listening
  to these events) builds and serves the actual sorted, filterable,
  paginated leaderboard.
- Keep a minimal onchain view function too (e.g.
  `getTeamResult(teamId) → (turnsUsed, floorReached, completed)`) so the
  leaderboard is always independently verifiable against raw chain state,
  not solely dependent on trusting the indexer.

## Tower Scale

- **35 levels** to start (subject to change based on playtesting).
- **Estimated 200-300 turns** for a full clear — roughly 6-9 turns per
  level on average, giving turns-used (the ranking metric) a meaningful
  range to differentiate strategy quality across teams.
- Race time is proportional to tower size by construction, not a separate
  pacing mechanic — since each team runs on its own independent tick
  instance (see Scheduling / Ranking), a 35-level tower naturally sets the
  expected total ticks per run.

## Resolution Loop

1. Teams commit compiled policies for the upcoming tick (Chainlink
   Automation triggers ticks — interval TBD, see Open Items; "every 6 raw
   blocks" is far too fast at Robinhood Chain's ~100ms block time).
2. All commits reveal simultaneously.
3. Engine evaluates team + monster policies in fixed priority order against
   shared deterministic state; grid conflicts resolved by the same fixed
   tie-break rule.
4. State updates; winner declared if a team reaches the top, otherwise
   proceed to next tick.

## Compute / Verification Layer

- Fully onchain execution ruled out — estimated tens of dollars per full
  team run at this complexity (108 spells × 20 modifiers × 200 monster
  skills), given lookup/branch operations cost real gas.
- **Decision: ZK coprocessor (RISC Zero-style)**, final choice over
  Chainlink Functions. Engine runs offchain with effectively unlimited rule
  complexity; proving cost scales with execution cycles, not catalog size
  or board size. Onchain verification stays flat at roughly a few hundred k
  gas regardless of underlying complexity. Genuinely trustless — no
  oracle-trust reintroduced, consistent with the no-admin-hooks philosophy
  of the base NFT contract. See Smart Contract Architecture for how the
  verifier contract fits into the overall system.

## Reward Structure

Ruled out: cash prizes, tradeable prize pools, any pooled-and-redistributed
value, anything gated by chance. A "race with an open prize pool" was
evaluated and rejected — it reintroduces both gambling-law elements
(consideration, chance, prize) and securities-law elements (Howey: common
enterprise, expectation of profit from others' efforts).

Chosen reward mechanics (non-monetary, digital-native):

- **Renewable seasonal allowance** — milestone achievers get a small,
  capped privilege that resets each season (e.g. an extra scout/lock
  action), keeping past winners engaged rather than coasting on old status.
- **Naming rights** — milestone achievers name/get permanent UI credit on a
  future spell, trait, or mechanic, displayed wherever it's used going
  forward.

Delivered via a separate, additive achievement-tracking layer/contract —
the original fixed-supply, no-admin-hooks Orderflow Wizards NFT contract is
never modified.

## Legal Posture (informal risk map only — not legal advice)

- No purchasable resources, no chance-based outcomes, no monetary or
  tradeable rewards — designed to avoid tripping gambling law (consideration
  / chance / prize) and securities law (Howey test) on current understanding.
- Not a substitute for review by qualified counsel, especially given
  proximity to Robinhood's brand and regulatory posture. **Formal legal
  review deferred until the build is locked down** — not required before
  further design iteration, but required before launch, particularly
  around MANA mechanics and any future extension toward real financial
  exposure (e.g. pooled Stock Token positions), which would be a
  substantially different, separately-reviewed product.

## Appendix: Magic Schools, Spells, Market Regimes, and Floor Layout

Full first-pass content scaffold. Names/flavor below are a starting draft —
mechanically load-bearing pieces (school → discipline mapping, family →
behavior mapping, regime structure) are the part meant to hold; specific
spell names are easy to swap.

### The Six Schools

Each school is a genuine, classical school of magic. The trading-discipline
mapping isn't cosmetic — it determines what the spell actually does within
the existing stat/effects model (Toughness/Health/Willpower/Reflexes,
After-Effects).

| School | Discipline | Mechanical identity |
|---|---|---|
| Divination | Momentum/trend reading | Reveals deterministic future state (e.g. "this monster acts on turn+1") — turns strategic math into visible information |
| Illusion | Spoofing | Decoys and forced-target redirection — deterministically redirects a committed target to a decoy, punishing over-committed policies |
| Conjuration | Liquidity/market-making | Generates resources — Willpower or Toughness restoration |
| Abjuration | Hedging | Wards, shields, Injury mitigation — maps directly onto Toughness |
| Evocation | Leverage/speculation | Raw Injury damage, high power variance across tiers but zero randomness in execution — risk/payoff comes from resource cost, not chance |
| Enchantment | Arbitrage/manipulation | Status effects and debuffs — natural home for the After-Effects system (Warded/Exposed/Silenced, etc.) |

### Spell Lists (18 per school, 108 total)

Six tiers per school, three spells per tier. Tier gates roughly to Willpower
cost and the market-regime band it's first relevant in (see Market Regimes
below).

**Divination**
| Tier | Spells |
|---|---|
| 1 | Read the Tape · Glimpse Ahead · Trend Sense |
| 2 | Forecast · Ley Line Sight · Pattern Recognition |
| 3 | Foretell Strike · Second Sight · Chart the Path |
| 4 | Oracle's Warning · True Seeing · Prophetic Ward |
| 5 | Farsight Beacon · Temporal Glimpse · Market Eye |
| 6 | Omniscient Read · The Long View · Absolute Forecast |

**Illusion**
| Tier | Spells |
|---|---|
| 1 | Feint · Mirror Step · False Tell |
| 2 | Decoy Cast · Phantom Order · Misdirection |
| 3 | Spoofed Strike · Veil of Deceit · Ghost Image |
| 4 | Wall of Mirrors · False Depth · Redirect |
| 5 | Grand Illusion · Layered Deception · Phantom Army |
| 6 | Total Misdirection · The Great Spoof · Mirror Realm |

**Conjuration**
| Tier | Spells |
|---|---|
| 1 | Draw Reserve · Minor Restore · Quick Mint |
| 2 | Summon Buffer · Conjure Shield Charge · Replenish |
| 3 | Capital Call · Bind Essence · Pooled Reserve |
| 4 | Greater Restore · Conjure Ally Ward · Market Depth |
| 5 | Deep Reserve · Mass Replenish · Conjured Bulwark |
| 6 | Infinite Liquidity · The Deep Well · Grand Conjuring |

**Abjuration**
| Tier | Spells |
|---|---|
| 1 | Ward · Guard Stance Boost · Minor Shield |
| 2 | Hedge · Deflect · Protective Barrier |
| 3 | Greater Ward · Absorb Shock · Counter-Hedge |
| 4 | Bulwark · Reinforce · Risk Shield |
| 5 | Fortress Ward · Tail Hedge · Iron Barrier |
| 6 | Absolute Ward · The Long Hedge · Unbreakable Guard |

**Evocation**
| Tier | Spells |
|---|---|
| 1 | Spark Bolt · Quick Strike · Minor Blast |
| 2 | Leveraged Bolt · Firebrand · Overcharge |
| 3 | Margin Strike · Amplified Blast · Volatile Burst |
| 4 | High Leverage Strike · Detonation · Power Surge |
| 5 | Max Leverage · Cataclysm Bolt · Overextend |
| 6 | All-In · The Big Short · Total Blowout |

**Enchantment**
| Tier | Spells |
|---|---|
| 1 | Weaken · Minor Curse · Slow |
| 2 | Expose · Silence · Bind |
| 3 | Arbitrage Mark · Sap Will · Cripple |
| 4 | Greater Expose · Dominate Weakness · Mass Slow |
| 5 | Total Silence · Unraveling Curse · Mind Spread |
| 6 | Absolute Arbitrage · The Long Con · Total Domination |

### Enemy Families

Genuine fantasy archetypes. Behavior encodes the market concept — no
finance vocabulary needed in the name or flavor text.

| Family | Fantasy archetype | Behavioral identity |
|---|---|---|
| Wraiths | Evasive undead | High Toughness relative to Health — hard to pin down, "opaque" without ever being literally hidden (full visibility preserved) |
| Doppelgangers / Mimics | Shapeshifters/impersonators | Bait-and-punish — telegraphed feint, mechanically identical to a spoof |
| Golems | Constructs | Massive Toughness/Fortitude, slow Reflexes — deep, hard-to-move capital |
| Elementals | Volatile primal forces | High variance in power tier across their skill pool — chaotic, regime-appropriate for volatility bands |
| Swarms | Many small fast actors | High aggregate Reflexes/action-capacity — many small fast actions without naming the concept |

### Market Regimes (Floor Bands)

Five bands across 35 floors. Each band introduces or emphasizes specific
families and raises opcode/skill-pool complexity; band-end floors carry a
named Event boss reusing existing systems (grid, After-Effects, Reflexes)
rather than introducing new mechanics.

| Band | Floors | Theme | Dominant families | Band-end Event boss |
|---|---|---|---|---|
| Accumulation | 1–7 | Slow, defensive, low complexity | Golems (introduced) | **The Squeeze** — shrinks the usable hex zone each tick (existing grid/movement system) |
| Momentum | 8–14 | Fast, aggressive | Swarms (introduced), Golems continue | **Flash** — abnormally high Reflexes, extra actions per tick (existing Reflexes stat, extreme tuning) |
| Volatility Spike | 15–21 | Mixed, environmental modifiers | Elementals (introduced), Wraiths (introduced) | **The Breaker** — team-wide Silence at a fixed Health threshold (existing Enchantment/status-effect system) |
| Distribution | 22–28 | Deceptive, punishing over-commitment | Doppelgangers/Mimics (introduced), Wraiths continue | **The Unwind** — forced target-redirection on the whole team for one tick (existing Illusion mechanic, extreme tuning) |
| Capitulation | 29–35 | All families combined, hardest | All five families | **The Reckoning** (floor 35, final boss) — combines Squeeze zone-shrink, Flash extra actions, and Breaker silence into one fight (pure recombination of existing boss mechanics, no new subsystem) |

### Floor-by-Floor Sketch (illustrative first pass)

| Floor | Band | Enemy | Notes |
|---|---|---|---|
| 1–2 | Accumulation | Golem (base) | Tutorial-tier, low skill-pool usage |
| 3–4 | Accumulation | Golem (base) + Golem (elite) | Introduces elite tier |
| 5–6 | Accumulation | Golem (elite) | Ramping Toughness |
| 7 | Accumulation | **The Squeeze** | Band-end boss |
| 8–9 | Momentum | Swarm (base) | Introduces high-Reflexes enemies |
| 10–11 | Momentum | Swarm (base) + Golem (elite) | Mixed pacing |
| 12–13 | Momentum | Swarm (elite) | Ramping action-capacity |
| 14 | Momentum | **Flash** | Band-end boss |
| 15–16 | Volatility Spike | Elemental (base) | Introduces high power-variance enemies |
| 17–18 | Volatility Spike | Elemental (base) + Wraith (base) | Introduces evasive family |
| 19–20 | Volatility Spike | Elemental (elite) + Wraith (base) | Mixed |
| 21 | Volatility Spike | **The Breaker** | Band-end boss |
| 22–23 | Distribution | Doppelganger (base) | Introduces bait-and-punish family |
| 24–25 | Distribution | Doppelganger (base) + Wraith (elite) | Mixed |
| 26–27 | Distribution | Doppelganger (elite) + Elemental (elite) | Ramping |
| 28 | Distribution | **The Unwind** | Band-end boss |
| 29–30 | Capitulation | Mixed: Golem + Swarm | All families begin combining |
| 31–32 | Capitulation | Mixed: Elemental + Wraith | Ramping |
| 33–34 | Capitulation | Mixed: Doppelganger + Swarm + Elemental | Peak pre-final difficulty |
| 35 | Capitulation | **The Reckoning** | Final boss — combined mechanics |

This floor table is a structural sketch, not tuned content — exact enemy
counts, skill-pool allocation per floor, and pacing against the 200–300
turn target still need playtesting.

## Open Items

- Exact tick interval / real-world pacing for a multi-day race.
- Consolation mechanic for eliminated teams — direction decided (they will
  receive something, not nothing), exact mechanic not yet designed.
- Formal legal review of the full reward/MANA structure — deferred until
  build lock, required before launch.
- DSL compiler spec and engine/resolver implementation details (not yet
  drafted).
- Exact numeric modifier tables for stances (Broad/Tuning/Ascend/
  Diametric/Grid/Veiled) and the Fortitude→Toughness / Resilience→
  Willpower / Reflexes→action-capacity formulas.
- Full after-effect / status-effect enum, plus final resolution-timing and
  stacking rules.
- Initiative vs. the DSL's `PRIORITY` field — relationship still needs
  confirming (whether Initiative replaces it, sets a base `PRIORITY`
  breaks ties on, or is fully independent).
- Appendix (schools/spells/regimes/floor table) is a first-pass content
  sketch — spell effects, exact floor-by-floor enemy counts, and
  skill-pool allocation per floor all need real design and playtesting
  against the 200–300 turn target.
