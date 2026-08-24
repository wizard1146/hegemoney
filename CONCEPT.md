# Hegemoney — Concept Lock

Status: **concept locked, pending execution**. Written 2026-08-18 from a
riffing session before any code exists. This is the reference document —
update it deliberately when decisions change; don't let it drift silently
out of sync with what's actually built.

Identity: `yellowhat1146` / `wizard1146`. Verify the `github-wizard1146` SSH alias
before any `git init` / first push — do not assume the default key is
correct (per workspace convention).

Chain: **Robinhood Chain**, chosen for distribution via RH's user base.

---

## 1. Thesis

Two-tier structure, matching Utopia's actual shape (province + kingdom)
rather than collapsing it into one:

- **Trader** — the individual NFT. Each token is a trader with its own
  on-chain wallet (ERC-6551 token-bound account), holding Capital,
  Overhead, and Alpha (§2.3) plus whatever it's raided, been raided of,
  or otherwise moved via the PvP verbs (§2.7). This is the thing that's
  minted (§4), has a per-season strategy archetype (§2.9), and acts.
- **Fund** — the team layer, matching Utopia's kingdom. A group of
  traders banding together (§2.10). This is deliberately *not* an
  afterthought: per the "what makes Utopia fun" discussion that produced
  this structure, the social/team layer is most of what made Utopia
  worth playing for years, not the individual optimization — collapsing
  it away (an earlier draft of this doc did exactly that) would have cut
  the part most likely to actually matter.

A trader's NFT renders *live* off its own account's state — see §2.4 for
how "dominant" is defined now that resources have distinct jobs rather
than being parallel competing denominations. A fund can render/rank
similarly at the aggregate level (§2.10). "Hegemony" is literal and
dynamic at both levels: which trader leads, and which fund leads, both
shift as the season plays out.

Hegemoney is an ongoing on-chain economy. Re-use lessons learnt from other
projects inside the /Projects/playbook folder.

**Theme history, for context on why this reads the way it does**: started
as "sci-fi/space empires" (locked, then reversed one session later —
see §2.3), pivoted to trading-desk theming specifically because this
audience (Robinhood Chain, FRWC/RH-trader holders) already carries real
emotional charge toward finance vocabulary — "getting rekt," "squeezed,"
"liquidated" — for free, without needing to build any actual market
simulation underneath it. The mechanics stayed the same through this
pivot; only the vocabulary and skin changed. See §2.7 for where this
choice carries real, deliberately-accepted risk rather than being free.


## 2. Architecture

### 2.1 NFT + token-bound accounts

- Standard NFT contract, ERC-6551 registry creates one account per token
  (deterministic address, per-token storage — free per-NFT divergence,
  no shared-storage problem to solve).
- Account implementation stays **small and near-immutable**: `execute()`,
  `isValidSigner()`, `token()`, `state()`, plus owner-gated
  `enableModule(address)` / `disableModule(address)`.

### 2.2 Module registry

Diamond (EIP-2535) was rejected for complexity.
What Diamond was actually asked to do — (a) per-NFT customization
and (b) adding features over time without a monolithic account — is
better solved by a **module registry** (Safe-modules shape):

- Modules are independent deployed contracts, whitelisted in a separate
  `ModuleRegistry` (owner/governance controlled).
- Accounts **call** modules (not delegatecall) — each module owns its
  own namespaced state via `mapping(address account => ModuleState)`.
  Nothing shared, nothing to collide, nothing to audit across facets.
- New capability later = deploy + whitelist a new module. Existing
  accounts are untouched — additive, not an upgrade. No "did this break
  every other facet" risk.
- If exactly one piece needs global upgradeability later, give 
  *that one piece* a single beacon proxy.
  Not diamond-wide mutability — one upgrade path, one thing to audit.

### 2.3 ERC-1155 currency layer

- **Theme locked: trading desk / hedge fund** (§1: traders are the
  individual NFT, funds are the team layer) — reversing the sci-fi/
  space-empire lock from one session earlier. Sci-fi was chosen to avoid
  regulatory optics and FRWC-visual-continuity risk; trading-desk theming
  reopens both concerns deliberately, in exchange for the strongest
  possible resonance with this specific audience (see §1). This is a
  considered reversal, not scope creep — the tradeoffs are named in §2.7
  and §3, not ignored.
- **Three resources, each with a distinct job** (Utopia's food/gold/runes
  split, finance-flavored), held in a trader's own account:
  - **Capital** — general spendable currency. The thing that gets raided,
    traded, and primarily shown in the render.
  - **Overhead** — upkeep burn. Needed continuously or production stalls;
    this is what makes a trader's ongoing health legible, not just its
    raw size.
  - **Alpha** — fuel for the magic-equivalent verb (§2.7's Rig the Tape).
    Distinct resource, not spendable the way Capital is.
- Balances move primarily via **peer-to-peer trading between accounts**
  plus the three PvP verbs (§2.7) — no oracle, no keeper, fully on-chain,
  zero unattended-service risk for the core economic loop itself (the
  verbs still need commit-reveal — see §2.7 — but that's a fairness
  mechanism, not a liveness dependency).

### 2.4 Reactive on-chain rendering

- Renderer reads the token's *current-Quarter* account's live 1155 balances
  (see §2.8) and composites art accordingly — dominant currency drives
  dominant visual. This is new technical territory relative to hoodwiz
  (stateful, not a one-time reveal) and is the thematically tightest part
  of the concept.
- **Accumulating history layer.** Because past Quarters' accounts stay live
  and readable forever (§2.8), the renderer isn't limited to the current
  season's state — it can also composite a permanent, thickening visual
  record across past Quarters (a crest, an era marker) alongside the live
  current-season portrait. The art becomes a career, not just a snapshot.
- **Season-relative status, not just absolute balance.** The current-Quarter
  render can react to *standing within the season* (e.g. a "hegemon"
  visual state that only displays while actually leading the season's
  dominant currency, gone the moment someone else takes the lead) in
  addition to, or instead of, raw balance thresholds.
- Gas cost of on-chain reads + composition at `tokenURI()` time needs a
  real measurement pass once implemented (Part 9's "measure, don't
  estimate" habit) — this is a bigger render workload than a static SVG,
  and reading multiple past Quarters' accounts for the history layer adds to
  it — measure with a realistic number of past Quarters, not just Quarter 1.

### 2.5 Optional real-world data overlay — LEGAL REVIEW REQUIRED BEFORE BUILDING

Considered: feeding real-world data (e.g., IMF COFER reserve-currency
shares) into the collection so the "hegemony" narrative tracks reality.
**Flagged, not designed around silently**: a token whose tradeable
value/mix moves with live real-world financial data, held by a public
audience, risks reading as a derivative/prediction-market instrument —
a securities/CFTC question, not an engineering one. Not something to
resolve by architecture alone.

If pursued, the only version discussed that meaningfully separates the
concerns:
- The economic layer (tradeable 1155 currencies, P2P-driven) stays a
  closed loop — no dollar payout, no profit expectation tied to
  external effort.
- A **separate, non-tradeable** "world state" contract holds real-world
  data, updated periodically (not a live feed) by a multisig, and only
  ever affects **shared cosmetic** parameters (palette/backdrop/era
  label) — never anyone's balance or an account's economic value.

This reduces but does not eliminate the risk. **Do not build this piece
until it's been run past a lawyer.** Treat it as out of scope for v1
unless/until that happens.

### Tactical Edge — a modest, fixed bonus for verified real-asset holdings

A second, narrower attempt at "real" substance, reached after a long
legal back-and-forth that rejected several louder versions first — kept
here so the trail of what was rejected, and why, isn't lost:

- **Rejected: Fund pools real money to buy a real tokenized stock**
  (e.g. a Robinhood Stock Token). Fails not because the underlying
  instrument is illegitimate — Robinhood already cleared that under its
  own broker-dealer license — but because *pooling other people's money
  and deciding/executing what to buy with it* is itself the definition
  of operating an unregistered investment company/adviser, independent
  of who issued the asset. The narrow "investment club" exemption that
  might otherwise apply caps at 100 members and no public offering —
  not something a publicly-promoted game can rely on.
- **Rejected: "guess within N pips/predict the close" for in-game
  currency.** Gambling law's three-element test (consideration, chance,
  prize) is satisfied by purely non-cashable in-game currency — see
  *Kater v. Churchill Downs*, 890 F.3d 918 (9th Cir. 2018) and the
  Washington State Gambling Commission's own guidance, both holding that
  virtual currency is a "thing of value" simply because it extends the
  privilege of continued play, with no real-money purchasability or
  cash-out required.
- **Rejected: snapshot a real price, then internally predetermine the
  outcome path ourselves ("no real chance since we control it").**
  Legally *worse*, not safer — chance is judged from the player's
  uncertainty at the moment they wager, not whether the operator already
  knows the answer. This is the exact structure of "sweepstakes casino"
  games currently being prosecuted/banned state-by-state; courts treat
  "the operator predetermined the result and the player couldn't
  influence it" as evidence of illegal gambling, not a defense against
  it (*Telesweeps of Butler Valley, Inc. v. Kelley*, "substance over
  form" doctrine). It also adds an undisclosed-fixed-outcome fraud
  angle on top of the gambling exposure.

**What actually clears all three frameworks (Howey, the gambling
three-element test, and the investment-company/adviser question):**
a Trader who holds a real, qualifying asset (e.g. a Robinhood Stock
Token) in **their own, self-custodied wallet** — bought independently
through Robinhood's own compliant channel, never through us — gets a
small, **fixed, non-wealth-scaled** tactical bonus to some in-game
system (exact target TBD — a stat multiplier, a Reallocation Credit,
something in §2.9's territory). We only ever *read* a public on-chain
fact and react to it; we never pool, custody, execute a trade, or
promise the bonus is worth anything outside the game:

- **No chance** — holding-or-not is a deterministic check, not a bet on
  an uncertain future outcome. The gambling three-element test doesn't
  engage at all, because "chance" is absent, not merely weak.
- **No investment of money into us** — the purchase already happened,
  on Robinhood's platform, under Robinhood's compliance, before we ever
  touch it. We're not the vehicle, the pool, or the counterparty.
- **No common enterprise / no efforts of others** — the bonus derives
  from a fact about the player's own independently-held property, not a
  managed pool or a scripted outcome. Same shape as §6's already-safe
  quest/attestation pattern (reward a verified real *fact*, just a
  holding instead of an action), not a new risk category.
- **Fixed, not wealth-scaled, on purpose.** Scaling the bonus with
  dollar amount held turns this into pay-to-win — richer players simply
  win more — which cuts against the whole point of a Trader-vs-Trader
  game and alienates anyone without spare brokerage capital. A binary
  "verified holder of at least one qualifying asset" check, same shape
  as gating a feature behind owning *an* NFT rather than *N* of them,
  keeps this a marker of real participation rather than a wealth flex.
- **Marketing-language discipline**: describe this mechanically
  ("verified holders of qualifying assets unlock X"), never as
  investment framing ("buy this stock, it's a good investment, and
  get a bonus") — the latter risks reading as promoting a securities
  purchase.

Still genuinely provisional — same standing caution as the rest of this
section: **not something to build without running the specific
verification mechanism (which assets qualify, how holdings are read,
how the bonus is scoped) past a lawyer first.** Meaningfully safer than
everything rejected above, not yet cleared for building.

### Refined version: random 15-player groups, quorum-selected asset, count-based bonus

The actual worked design, arrived at after an earlier draft of this
section wrongly pattern-matched an "investment club" framing onto it
(corrected here — nothing below involves pooling money or a joint
purchase, so that doctrine never actually applied). Spelled out
concretely, step by step, plus the specific legal arguments for each
framework touched elsewhere in this document:

**The mechanic:**
1. At the start of each season, every player is **randomly** sorted
   into a group of 15 (a Fund) — nobody chooses their group, nobody
   opts in together.
2. From a list of 6 pre-vetted options we control (5 named real
   tokenized-stock instruments + 1 NFT collection), a **quorum of at
   least 4 of the 15** members signs off on which option(s) their group
   will track that season.
3. Once 4 sign off, that selection **locks** for the whole season.
4. From then on, the game reads **each member's own individual
   holdings** of the selected token(s) — not pooled, checked per-person.
5. A **minimum threshold** applies (e.g. 0.25 units) — below that, no
   bonus at all.
6. Above the minimum, the bonus scales **per unit held** — e.g. +1
   Capital per tick per unit.
7. A **cap** limits how many units count (e.g. max 100 units).
8. The bonus tracks **quantity only, never price** — the token being
   worth $10 or $1,000 doesn't change the bonus, only unit count does.
9. If a member sells, their **individual** bonus drops immediately — a
   live check, not a one-time snapshot.

**Arguments against Howey applying** (needs all four of: investment of
money, common enterprise, expectation of profit, efforts of others —
this design plausibly fails at least three):
- **No investment of money into us.** Whoever holds the qualifying
  token bought it independently, on Robinhood's own platform, with
  their own money, before and separate from anything our game does. We
  never take a payment, never sell the token, never touch the
  transaction.
- **No common enterprise / pooling.** Nothing is pooled. The 4-of-15
  vote doesn't combine anyone's money — it selects which of 6 pre-set
  rules applies, categorically different from a joint purchase
  decision. Each member's bonus comes from *their own* holdings alone,
  so there's no shared pot for anyone's fortune to rise or fall with
  (no horizontal commonality), and no promoter managing a shared
  position either (no vertical commonality).
- **No profit in the securities-law sense.** The reward is in-game-only
  Capital — no cash value, no redemption, never promised to be worth
  anything real. Howey's "profit" prong means a pecuniary return; a
  non-convertible in-game stat doesn't supply one.
- **Efforts of others is arguably absent too** — the bonus is a
  mechanical, deterministic read of the player's *own* independent
  choice to hold or not hold something, not a return generated by our
  management or trading on their behalf.

**Arguments against the gambling three-element test** (consideration,
chance, prize):
- **No consideration.** Nothing is staked or wagered to unlock the
  bonus — it's a passive perk keyed to a fact that already exists, not
  an entry fee or a bet placed within the game.
- **No chance — the decisive one.** Chance means betting on an
  *unknown future outcome*. There's no outcome being predicted here:
  the bonus reads a *present, already-true* fact (do you currently hold
  ≥0.25 units), same as checking any other balance. Buying or selling
  the real asset is the player's own independent financial decision,
  made for their own reasons, entirely outside the game — not a wager
  placed against the game.
- **Prize never needs separate analysis** because chance fails first —
  the three-element test requires all three, and there's nothing
  chance-based to pair a "prize" with. This is the clean opposite of
  the earlier-rejected "predetermined outcome" version, where an
  outcome *did* exist and was merely hidden from players (still chance,
  from their perspective). Here there is no outcome to hide — only a
  live fact anyone could verify themselves at any moment.

**No derivative/CFTC exposure either** — the mechanism never reads or
reacts to price, only to quantity held, which is the detail that keeps
it out of §2.5's original "value that moves with live real-world data"
flag.

**Still not a green light to build without review** — same standing
discipline as the rest of this section — but this is the cleanest
version of "real" reached in the whole design conversation: no pooling,
no prediction, no price-linkage, no promise of value outside the game.
The min/cap curve (0.25 to 100 units) is a balance decision, not a
legal one. The marketing-language discipline from Tactical Edge above
still applies — describe qualification mechanically, never as
investment advice.

### 2.6 Passive accrual — lazy, not a global tick

Utopia's original architecture re-simulates every province every real-world
hour, server-side, regardless of whether anyone's watching. Porting that
literally means something has to trigger a global state advance on a fixed
schedule — that's a keeper, and it's the exact serverless.md failure mode
from hoodwiz (a keeper silently stalling and nothing noticing for a day).

**Decision: lazy/pull-based accrual instead.** Store `last_update_time` and
an accrual rate per account; compute the accrued balance whenever that
account is next touched by a transaction (same pattern most DeFi staking
reward accounting already uses). No global sweep, no keeper, no liveness
dependency for the core economic loop. This also has a social-design
upside — see §3.

### 2.7 The three PvP verbs — all three, from day one

**Decision: build all three of Utopia's verb types for v1, not a single
narrowed slice.** A real scope commitment, made deliberately after being
flagged as a reversal of the earlier "prove one verb first" caution —
recorded here as accepted, not silently walked back:

- **Extract the Bag** (Utopia's attack) — takes a bounded share of a
  target's Capital.
- **Espionage** (Utopia's thievery) — a stealth information/resource
  verb.
- **Rig the Tape** (Utopia's magic) — buffs/debuffs on a target,
  fueled by Alpha.

All three run through **commit-reveal, not live broadcast** — Robinhood
Chain's sequencer is centralized (Arbitrum Orbit), so a live-visible
action is front-runnable by whoever controls ordering. Same lesson
independently reached in `RACE-TOWER-BRAINSTORM.md`. Also applies to
*ranking*, not just actions: wall-clock-based ranking of any kind edges
toward the same race-condition exposure — prefer a metric like
actions-used or turns-used over "who acted first," if a ranked mechanic
is ever built.

**Two risks named and deliberately accepted, not overlooked, in choosing
this direction:**

1. **"Extract the Bag" must stay a bounded, non-leveraged, deterministic
   resource transfer — flavor over the mechanic, never an actual
   variable-payout instrument tied to a target's real holdings.** Under
   sci-fi framing this was implicit; under trading-desk framing the
   flavor text and the literal mechanic use the same words, which makes
   it easier to accidentally let the real design drift toward something
   that *is* a synthetic position. Stricter discipline needed here than
   the sci-fi version required.
2. **Naming these verbs after their literal real-world referents
   ("insider trading," "pump and dump") isn't just trading-flavored,
   it's gamifying named securities violations, for an audience of actual
   retail traders, on a chain run by an actual brokerage.** That's a
   materially bigger optics exposure than a generic espionage/debuff
   verb would carry. Kept as-is per explicit instruction ("keep it all")
   after this was raised — not an oversight, a decision made with the
   risk stated plainly. Softened naming (e.g. "signal leak," "sentiment
   strike") remains available to revisit before launch if a legal pass
   recommends it.
3. **Toxicity, amplified.** §3 already names zero-sum PvP as Utopia's
   core toxicity engine on its own. Three simultaneous ways to hurt
   another trader — take their Capital, steal their info, debuff their
   performance — is a strictly bigger surface than a single raid verb,
   especially under language this pointed. The softening levers in §3
   (shared-pool plunder, anti-farming caps) matter more with this scope,
   not less — revisit them with the full three-verb set in mind, not in
   the abstract.

### 2.8 Per-Quarter accounts — one NFT, one account per season

Fills a gap the "fresh deployment per Quarter" language (§1, §2.6 context)
never actually resolved: what happens to the *original* NFT (minted once,
via §4's tiers) when a new Quarter starts? Answer, and it falls out of
ERC-6551 for free rather than needing new machinery:

- A 6551 account address is deterministic off
  `(implementation, chainId, tokenContract, tokenId, salt)`. Vary the
  **salt per Quarter** and the same NFT automatically gets a distinct,
  independent token-bound account every season — no reset logic, no
  migration, no admin action.
- The **NFT itself is permanent** — minted once via Tier 1/2/3, held
  forever, never re-minted per Quarter.
- Each Quarter, that NFT's account for *that* Quarter starts zeroed. Nothing
  carries into it unless deliberately designed to (see the founding-tier
  bonus below).
- **Every past Quarter's account stays live and readable forever** — not an
  archive, not a snapshot, the actual account with its actual final
  balance, permanently on-chain. This is what makes §2.4's accumulating
  history layer and Hall-of-Honors-style permanence free rather than
  something to build separately.
- Ownership carries over automatically too — a 6551 account's signer
  check is "does this address currently own the NFT right now," not
  anything stored per-account, so whoever holds the NFT controls every
  Quarter's account for it, past and present.

### 2.9 Strategy archetype × Firm Pedigree × founding-collection affinity

Three layers, replacing Utopia's permanent-forever race+personality pair
with something that keeps real season-to-season build variety while
still having a genuine, concrete Race equivalent — an earlier pass
conflated founding-collection affinity with that role, which was wrong;
founding-collection was only ever meant to be a small bonus, corrected
below. ("Quarter" replaces "Age" as of this pass, throughout the doc —
fits the trading-desk theme and roughly matches a real Quarter's length.)

- **Strategy archetype = Personality equivalent, what you play.** A free
  choice, re-made every Quarter, by *any* trader regardless of origin.
  It's the loadout — which stat-modifier package governs production and
  verb-effectiveness this quarter. Slots into §2.8's per-Quarter account
  creation. Nothing restricts which of the five a trader can choose,
  ever.
- **Firm Pedigree = Race equivalent, who you are.** A permanent trait,
  set once at mint, genuinely orthogonal to archetype rather than a
  second version of the same choice — it governs *different* systems
  (TAM/growth, Reputation, Managing Directors, Consultants cost,
  Reallocation Credits, R&D affinity) than archetype does (verb power,
  Overhead, Capital production). See the table below.
- **Founding-collection affinity = a small bonus, nothing more.** A
  permanent trait, set once at mint (§4), based on which of the five
  founding collections (if any) an NFT minted through. It does **not**
  choose an archetype and does **not** restrict archetype choice. It
  grants a modest, capped bonus *only in quarters where the trader's
  chosen archetype happens to match their origin's affinity* — a
  Chain-Mancers-origin trader is completely free to play Momentum some
  quarter and just does so without the bonus that quarter. This is *not*
  the Race equivalent — that conflation is what's being corrected here.

### Firm Pedigree — five permanent origins, each touching different systems

| Pedigree | Mechanical lean |
|---|---|
| **Wall Street Pedigree** | Cheaper Consultants, extra Reallocation Credits (institutional network). Downside: higher Overhead (expensive to maintain) |
| **Silicon Valley Quant** | R&D affinity toward Treasury Research, faster research conversion. Downside: fewer Managing Directors (small technical bench) |
| **Old Money** | Higher starting TAM ceiling, strong Reputation resilience (social capital cushion). Downside: slower Organic Growth rate (patient, not hungry) |
| **Self-Made** | More Reallocation Credits, cheaper Rush Build-Out (scrappy, resourceful). Downside: lower starting TAM ceiling and fewer Managing Directors (no inherited network) |
| **Institutional Defector** | Extra Managing Director (brought a loyal deputy), R&D affinity toward Trading Floor Research, decent Consultants access. Downside: starting Reputation penalty (burned bridges) |

Deliberately spread across systems archetype doesn't touch — TAM/growth
ceiling, Reputation, Managing Directors, Consultants, Reallocation
Credits, R&D affinity — so Pedigree and Archetype stack as two genuinely
different axes rather than one disguised as two. Whether each Pedigree
also gets a themed unique ability (Utopia's races each have one) is a
content-design question, not decided here — the mechanical leans above
are the load-bearing part.

**The five archetypes**, each a distinct mechanical package, and the
collection each one has a bonus-affinity with (not a requirement):

| Archetype | Affinity bonus applies to | Mechanical lean |
|---|---|---|
| **Mean Reversion** | Chain Mancers-origin traders | Efficient Overhead (lower burn), strong Espionage (systematic info edge), average Capital, weak at Rig the Tape (no discretion, no gut calls) |
| **Momentum** | PitBoys-origin traders | Strong Extract-the-Bag, high Capital when winning, high Overhead burn (aggression is expensive), weak Espionage (loud, not stealthy) |
| **Arbitrage** | Gremlin Cartel-origin traders | Strong Espionage with a bonus against targets who recently acted/revealed a position — thrives on exploiting others' moves, average elsewhere |
| **Value** | CannaCats-origin traders | Strongest passive Capital accumulation (stacks with §2.6's lazy accrual), very low Overhead burn, weak at all three verbs — patient, not aggressive |
| **Macro** | FRWC-origin traders | Strong Alpha generation and Rig the Tape effectiveness, bonus that scales with *fund* aggregate size (§2.10) — thinks in the collective, not solo, weaker solo Capital |

Any trader — any origin, including open-mint with no founding collection
at all — can pick any archetype any quarter. The affinity column only
determines who gets the extra bonus *when* they pick that one.

Deliberate mechanical spread across the three verbs and both resource
jobs — Momentum is the glass-cannon aggressor, Value is the defensive/
patient accrual play, Mean Reversion is efficiency/information, Arbitrage is
opportunistic/reactive, Macro is fund-scale. No single archetype
dominates every axis, and that spread holds regardless of who's playing
which one.

This affinity layer is deliberately the more cautious end of what was
discussed for season-to-season integration, not the aggressive end. It
reopens, in a small way, the same tension §3 names (Utopia's "genuinely
fresh start" matters for keeping burnout/toxicity down) and rhymes with
§5's price-tied-bootstrap caution — the bonus needs to be small and
capped specifically so it reads as flavor/origin-story rather than "paid
more, permanently stronger." Exact numeric sizing not yet designed; do
that alongside §5's cap sizing, not independently of it.

### 2.10 Funds — the kingdom-equivalent

Resolves what §3 flagged as undecided, and restores the two-tier
structure §1 describes — the piece most likely to actually make this fun
to play over multiple seasons, per the "what makes Utopia fun" discussion
that produced this section, not an afterthought bolted onto the trader
economy.

- **A fund is itself an NFT, with its own token-bound account** — same
  recursive pattern as everything else here, not new machinery. A fund's
  account can hold pooled resources contributed by member traders.
- **Membership is capped, and deliberately smaller than Utopia's
  ~25-trader kingdoms** — exact size TBD, but sized down on purpose per
  §3's toxicity caution: small enough that one member's absence doesn't
  read as betrayal to the group.
- **Joining**: the fund's creator sets it open-until-cap or invite-only
  at fund creation — no protocol-level curation burden the way §4's
  collection allowlist has, since fund creation isn't gating free mints
  the way collection approval is.
- **Per-Quarter, same as traders (§2.8)**: a fund's account also gets a fresh
  address each Quarter via the same salt-per-Quarter mechanism, so a fund's
  *season performance* resets while its *identity* (name, roster history,
  founding members) persists across seasons — matching how real Utopia
  kingdoms actually behave (same community, same name, stats reset each
  quarter).
- **Rendering/ranking**: a fund can have an aggregate render/leaderboard
  entry the same way a trader does (§2.4) — a "leading fund" status this
  season, next to the "leading trader" status, both able to change hands
  as the season plays out.
- **v1 scope: funds are a social/aggregation layer only** — membership,
  pooled resources, aggregate leaderboard. **No fund-vs-fund coordinated
  actions (Utopia-style kingdom wars) in v1** — that's real additional
  scope on top of an already-large three-verb commitment (§2.7), and it
  fits the module registry's (§2.2) "add capability later, additively"
  philosophy well: a natural thing to add in a *later* season once the
  trader-level loop is proven, not before.

### Fund identity — currently thinner than Utopia's, worth fixing now

Utopia funds (kingdoms) have real visible personality: a banner image, a
win/loss history against named rivals, and a direct provocation action.
Two of these are v1-safe on their own; one genuinely depends on the
fund-vs-fund mechanic that's explicitly deferred above:

- **Fund Letterhead** — a banner image for fund visual identity. No
  dependency on anything deferred — safe to build now.
- **Track Record** — real finance term already, reused deliberately.
  Without fund-vs-fund wars, this can't be a win/loss combat log yet, but
  it can track a fund's own quarter-over-quarter leaderboard performance
  history — still gives a fund a visible past, just not an opponent-facing
  one until wars exist.
- **Send a Term Sheet** — provocation/taunt action, port of Utopia's
  "Taunt into Battle." Deliberately *not* built now — a taunt aimed at a
  rival fund is hollow without the fund-vs-fund mechanic to back it up.
  Belongs in the same later-Quarter bucket as fund wars themselves, not
  built ahead of it.

### 2.11 Operating Base, Desk Allocation & Staffing — the land/buildings/training equivalent

Fills the gap Utopia solves with land, buildings, population, and unit
training — the ongoing allocation puzzle within a quarter, not just the
once-per-quarter archetype pick (§2.9). **Decision: build the fuller,
more faithful version, not the cheap slice** — recorded plainly since
this is a real scope choice, same as §2.7's three-verb decision.

- **Operating Base** — a fourth stat, distinct from
  spendable Capital. Stored *capacity*, not spendable currency (Utopia's
  land, not its gold). Operating Base is what caps how much Desk
  Allocation a trader can build out — more Operating Base, more desk
  capacity, same relationship land has to building count in Utopia.
- **Desk Allocation (buildings-equivalent)** — Operating Base gets split, by ratio,
  across a small set of desks: **Research** (Espionage), **Execution**
  (Extract-the-Bag), **Trading Floor** (Alpha generation / Rig the Tape),
  **Compliance/Risk** (reduces Overhead burn and/or damage taken).
- **Staffing (population/training-equivalent)** — spend Capital (and
  time) to hire/train staff into roles — Analysts, Execution Traders,
  Strategists, Risk staff — gated by the matching desk's capacity, the
  same way Utopia gates unit training by barracks. Staff headcount in a
  role is what actually multiplies a trader's effectiveness at the
  matching verb, on top of whatever the archetype (§2.9) already grants.

### Reallocation isn't instant or free — real cost/time economics

Directly ported from Utopia's actual construction system (520gc/acre,
16-day build time, a free-credit allowance, an accelerated-but-2x-cost
option), not invented from scratch:

- **Reallocation Credits** — a small per-Quarter free allowance for
  shifting Desk Allocation without cost. Beyond that allowance,
  reallocating costs real Capital and takes real time to complete — not
  instant, matching Utopia's build-time mechanic rather than the vaguer
  "isn't instant" language this section had before.
- **Rush Build-Out** — pay double Capital for instant completion instead
  of waiting out the normal reallocation time. A genuine speed-vs-cost
  lever, not just a flat cost.

### Two growth paths for Operating Base — Organic and Inorganic

This is the structural fix for a real problem the balance simulator
surfaced: Extract-the-Bag only beat pure passive growth by ~9% for the
same archetype, thin for a mechanic that's supposed to matter. Utopia's
answer isn't a better tuned number, it's a **hard ceiling** — exploring
peacefully is available, but finite, and once it's gone, growth requires
taking it from someone else. Same fix here, in finance vocabulary that
already means exactly this distinction:

- **Organic Growth** — Operating Base grows peacefully, costing Capital
  and Staffing capacity, capped by a **Total Addressable Market (TAM)**
  ceiling per trader. Once TAM is exhausted, no more organic growth is
  possible, full stop — matching Utopia's "Available Uncharted Acres: 0"
  state exactly.
- **Inorganic Growth** — the *only* remaining path once TAM is
  exhausted: Extract-the-Bag raids, which capture some of a target's
  Operating Base alongside their Capital. This makes Extract-the-Bag
  *necessary* once a trader's organic ceiling is hit, not just
  marginally better — a structural forcing function, not a balance
  number to keep re-tuning.

### Contingency Staffing and Consultants — two more ways capacity moves

- **Contingency Staffing** — idle Capital passively converts into
  Execution capacity over time, without manual hiring, at a rate tied to
  an **Alert Level** that rises the more a trader gets attacked. Direct
  port of Utopia's Draft Calculator (peasants auto-converting to
  soldiers, ramping under an "emergency" state) — a background pressure
  distinct from deliberate Staffing.
- **Consultants** — pay Capital directly for a temporary Execution
  capacity boost, not gated by desk capacity the way Staffing is. Real
  business term (expensive outside hires for quick capability, at a
  markup vs. building internal headcount) — Utopia's mercenary
  mechanic (buy troops directly with gold, no training needed), renamed
  to fit.

### Managing Directors — committing leadership, not just headcount

Port of Utopia's Generals: a small, fixed number of **Managing Directors
(MDs)** per trader. Every verb action (§2.7) requires committing an MD to
lead it, and **at least one MD must always stay to lead defense** —
unavailable elsewhere while committed. This is a real tactical cost the
design didn't have before: nothing currently stops a trader from spamming
verbs with zero opportunity cost. MDs fix that structurally, the same way
Generals do in Utopia.

Net effect: a trader's real strength each quarter comes from four
stacked layers — archetype base lean (§2.9), desk allocation shape,
staffing depth, and available MDs to actually commit — not a single flat
number. Exact ratios, staffing costs, TAM sizing, Alert Level curves, and
desk-to-verb bonus sizing are real balance work, not yet done (§7). All
names above are provisional — adjust freely (§7).

### 2.12 Matchmaking and Reputation — the anti-farming fix

**Decision: both a hard networth-band restriction and a reputation
system** — the most faithful option to Utopia's actual
design (which has both), and the most build/design work of the options
considered. This directly resolves the anti-farming question that's
been open since §3.

- **Networth** — an aggregate score (roughly Capital + Operating Base + staffing
  depth) computed per trader (and per fund, aggregated). Used to gate
  **Extract-the-Bag** specifically: a trader can't target another trader
  below some percentage of their own networth. Must use a
  manipulation-resistant metric — e.g. peak networth this quarter,
  not instantaneous balance, so a strong trader can't temporarily spend
  down to duck under a weaker target's ceiling and attack anyway.
  Espionage and Rig the Tape are not gated by networth (only the
  most damaging verb needs the hard restriction).
- **Reputation** — a separate, longer-lived reputation stat. Attacking near
  the bottom edge of your allowed networth band, or repeatedly targeting
  the same weaker trader (on top of §2.7's anti-farming cooldown),
  reduces Reputation. Reputation doesn't block actions — it gates *social*
  standing: leaderboard visibility, fund invitations (§2.10), and a
  visible cosmetic marker on the render (§2.4) for traders with
  persistently low Reputation. Soft deterrent, not a hard rule, layered under
  the hard networth band above.

Exact networth formula, band width (what % is "too far below"), and
Reputation's gain/loss curve are real balance work, not yet done (§7).

**UI requirement, not just a backend rule**: Utopia shows the player's
exact eligible target networth range plainly before they commit to a
target ("Minimum/Maximum Conquest NW"), not just a silently-disabled
option. Hegemoney's Actions screen needs the same — call this readout
the **Extraction Range** — surfaced explicitly, not inferred by the
player from which targets happen to be greyed out.

### 2.13 Research and Achievements — two parallel progression systems

**Decision: both**, not one or the other — a quarter-scoped research
meter *and* a permanent achievement layer, doing different jobs rather
than duplicating each other:

- **Research meter (Utopia's science, quarter-scoped).** The Research
  Desk (§2.11) generates research points over the course of a quarter;
  these convert into small, compounding percentage bonuses that apply
  for the rest of *that* quarter only — resets with everything else at
  quarter boundary (§2.8), consistent with the "genuinely fresh start"
  design goal in §3.
- **Achievements (permanent, cross-quarter).** Milestones — fund
  aggregate size, raid win counts, quarters survived, Reputation thresholds —
  unlock small, permanent perks and naming-rights-style credit. Reuses
  the achievement pattern already designed in `RACE-TOWER-BRAINSTORM.md`
  (renewable seasonal allowance, naming rights) rather than inventing a
  new reward mechanic — same non-monetary, non-tradeable shape, same
  legal reasoning already applied there.

Exact research-point conversion rates and the achievement milestone list
are real content/balance work, not yet done (§7).

### 2.14 New-trader protection window

**Decision: simple fixed cooldown**, not tied to the matchmaking band in
§2.12 — a trader is immune to all three verbs (§2.7) for 24-48h (exact
length TBD) after its per-Quarter account is created (§2.8). Cheap,
deterministic, a single timestamp check — belt-and-suspenders alongside
§2.12's networth floor rather than relying on that alone.

### 2.15 Navigation nomenclature — page names following the same analogy

Utopia's own nav isn't generic — Throne, Explore, Military, Wizards,
Mystics, War Room, Targets are all specific, flavorful page names. The
UI (game-ui) had been using generic section labels ("Overview,"
"Operations," "War Room" as a catch-all); this brings page-level naming
in line with the same finance analogy already applied to mechanics,
rather than leaving the IA itself untranslated. Provisional, like
everything else named this session (§7):

| Utopia page | Hegemoney page |
|---|---|
| Throne (home) | **The Terminal** |
| Kingdom | **The Fund** |
| Enemy | **Rivals** |
| News | **The Wire** |
| KD News | **Fund Wire** |
| Explore | **Business Development** |
| Sciences | **R&D** |
| Military | **Execution Desk** |
| Wizards | **Options Desk** |
| Mystics (parent grouping) | **Special Situations** |
| Sorcery | *(page title: Rig the Tape)* |
| Thievery | *(page title: Espionage)* |
| War Room | **The Pit** |
| Uniques | **Signature Strategies** |
| Targets | **Watchlist** |
| Aid | **Liquidity Support** |
| Intel-Site | **Terminal Feed** |

### 2.16 Further findings from live gameplay screenshots — some added, some deliberately not

More ground truth beyond the wiki, from directly reviewing real Utopia
gameplay. Two get added now; one gets explicitly deferred rather than
silently built, consistent with this doc's scope discipline.

**Added — P&L Statement (Utopia's State/Affairs page).** A dedicated
page breaking down a trader's health three ways: headcount (peasants/
army/thieves/wizards-equivalent), economy (income, unfilled roles,
employment rate), and current highlights (Networth, Operating Base,
Reputation, rank) — plus a **Recent Trends** table showing net change
yesterday / this month / last month for Capital, Overhead, and Alpha.
Distinct from the Dashboard (The Terminal) — this is trend/breakdown
data, not a live snapshot.

**Added — R&D research tracks, grouped.** Utopia has ~17 distinct
science categories (Siege, Strategy, Tactics, Valor, Heroism, Resilience,
Sorcery, Channeling, Shielding, Cunning, Finesse, Crime, Bookkeeping,
Production, Housing, Tools, Alchemy). Building all 17 as separate
Hegemoney mechanics would be scope far beyond anything reasonable —
instead, group them into **four R&D tracks matching the four desks**:
- **Execution Research** (Siege/Strategy/Tactics/Valor/Heroism/Resilience)
- **Trading Floor Research** (Sorcery/Channeling/Shielding)
- **Research Desk Intelligence** (Cunning/Finesse/Crime)
- **Treasury Research** (Bookkeeping/Production/Housing/Tools/Alchemy)

This gives R&D real texture (pick a track, not just watch one meter)
without importing 17 new named things.

**Update — the second Race+Personality-style layer was added after all.**
This section originally deferred a second layer on top of Strategy
Archetype, reasoning that Archetype alone already covered the
race+personality role. That turned out to be a real conflation, corrected
in §2.9: Archetype is Personality (re-picked per Quarter), and Firm
Pedigree is now a genuine, separate, permanent Race equivalent, touching
different systems (TAM/growth, Reputation, Managing Directors,
Consultants, Reallocation Credits, R&D affinity) than Archetype does. The
scope-growth caution below still stands — this is more surface area, not
less — but it's built, not deferred.

**Worth stealing as a UX pattern, not a new mechanic**: Utopia's
Buildings screen shows the *marginal* value of the next unit invested
("0.0% higher science efficiency (1.49%)" — current effect and
next-unit effect side by side), not just a current total. Desk
Allocation (§2.11) should show this same marginal-return preview when a
trader is deciding where to reallocate, rather than only showing the
current state.

### 2.17 Career Stats and the Blotter — two more direct ports

- **Career Stats** (Utopia's History tab) — a trader-level lifetime
  record: highest Networth/Operating Base/Reputation ever reached, total
  raids attempted/won, wins against larger opponents, total Espionage/
  Rig-the-Tape attempts and successes. This is the concrete data behind
  the accumulating history layer already designed into rendering
  (§2.4/§2.8) — not a new concept, but confirms that layer needs real
  tracked stats behind it, not just a vague "thickening crest."
- **The Blotter** (Utopia's Province Logs) — real trading term (a trade
  blotter is literally the chronological log of every action taken in a
  session). A simple activity feed: reallocation orders placed, Organic
  Growth orders, raids launched — cheap to build, gives the UI a sense
  of a lived-in history immediately.

### Scope note — worth reading before treating §2.11-2.14 as final

Every one of §2.11-2.14 was chosen at its most faithful-to-Utopia,
highest-build-cost option, not the cheaper alternative — consistent with
this session's pattern (§2.7's all-three-verbs decision, §2.10's fund
layer, §2.9's Firm Pedigree layer added after initially being deferred),
but worth naming plainly as a cumulative total rather than several
separate small choices: v1 now includes three resources plus a fourth
(Operating Base), five archetypes, five Firm Pedigrees, three PvP verbs,
desk allocation, staffing, networth-gated matchmaking, Reputation, a
research meter, an achievement system, and funds — each individually
reasonable, together a substantially larger build than the "prove one
verb first" scope originally discussed. Not a recommendation to walk
anything back — just recorded so a future scoping pass sees the real
total, not several independent-looking decisions.

## 3. Social design — burnout and toxicity

Utopia had real burnout and toxicity problems, and they trace to a
specific, well-understood mechanism common to the whole browser-strategy-
MMO genre (Travian, Ikariam, and descendants share the reputation): **
continuous, never-pausing obligation, plus zero-sum PvP, plus fund-level
social pressure.** A trader that needs defending every hour whether
you're online or not turns play into a second job; losing a fund war
because you didn't log in creates real social debt to near-strangers;
PvP where a stronger account can directly strip a weaker one's progress
("farming") is a documented toxicity engine across this genre.

**Deliberate tension, not a mistake to fix away**: per §1, the fund/team
layer is also most of what makes Utopia worth playing for years — the
same mechanism produces the best and worst of it. §2.10 builds funds on
purpose, with this tension named going in, rather than either avoiding
funds entirely (safer, probably less fun) or building them without
naming the risk (more fun, more likely to repeat Utopia's problems).

Decisions/levers, some already load-bearing elsewhere in this doc:
- **Lazy accrual (§2.6) is a burnout fix, not just a technical one** — if
  nothing punishes you for not checking in hourly, the second-job pressure
  drops structurally, not by asking players to be nicer.
- **Soften plunder** so it doesn't strip a specific rival's balance
  directly — e.g. pull from a shared/decaying pool rather than
  person-to-person, removing the personal-vendetta dynamic without
  removing PvP entirely. Not yet decided; flagging so it's a deliberate
  choice when PvP is designed, not a default.
- **Anti-farming cap** — limit how often the same account can be targeted
  by the same attacker. Not yet designed.
- **Keep funds small/low-stakes enough** that one member's absence
  doesn't read as betrayal — smaller than Utopia's ~25-province kingdoms
  by design, exact cap TBD (§2.10).
- One structural on-chain upside, not a mitigation exactly: full
  transparency removes the "mods are protecting their friends" conspiracy
  layer that fuels some of this genre's toxicity — doesn't prevent
  toxicity, but removes one of its usual fuel sources.

## 4. Distribution — three tiers

**Tier 1 is now multi-collection, not FRWC-exclusive** — a deliberate
reversal of the original design, made specifically to avoid the lockout
mistake found in `RACE-TOWER-BRAINSTORM.md` (that doc bound character
identity itself to one external collection's token IDs; Hegemoney avoids
the identity-binding problem already per §1, but the *original* Tier 1
design still excluded every community except FRWC from free entry, which
is the same exclusionary instinct in a different spot).

| Tier | Who | Price | Risk surface |
|---|---|---|---|
| 1 | Any **hand-curated approved NFT collection's** holders — FRWC included, not exclusive | Free | Each approved collection carries its own Part 10 custody-gap question — the FRWC gap (17.8% via vaults/escrow last time) doesn't disappear, it's just no longer the only one. Every collection added to the allowlist needs its own current-snapshot measurement before its free-mint window opens, not a reused assumption. |
| 2 | Robinhood Chain trader volume | Free | The rule ("cumulative volume > X on venue Y in window Z") is a proxy for the target ("active RH-chain traders") and will diverge from it — routing through aggregators/different pools is an obvious gap. Needs a precise, written rule *and* a measured count of who it includes/excludes before it freezes. Building this pipeline is serverless.md territory (an indexer/keeper computing volume) — alerting, liveness counter, independent failure domains all apply. |
| 3 | Open mint | 0.01 ETH | Lowest risk — no eligibility set, no snapshot, no custody-gap question. |

### The five founding collections

Tier 1's initial approved allowlist, locked:

| Collection | Archetype affinity (§2.9) |
|---|---|
| FRWC / Order Flow Wizards | Macro |
| Chain Mancers | Mean Reversion |
| Gremlin Cartel | Arbitrage |
| PitBoys | Momentum |
| CannaCats | Value |

More collections can be added later per "Collection onboarding" below —
these five are the launch set, not a permanently closed list.

### FRWC priority within Tier 1

FRWC isn't just another allowlisted collection — it gets a **guaranteed
reserved allocation**: a fixed share of total supply carved out and
protected for FRWC holders specifically, regardless of how much demand
the other four founding collections' communities bring. The other four
founding collections' holders mint free from the shared remaining Tier 1
pool, first-come, same as any future collection added to the allowlist —
FRWC is the only one with a supply guarantee. Exact reservation size not
yet set — needs sizing against expected FRWC holder count vs. total
planned supply.

### Any Robinhood NFT can become a trader

The five founding collections get the free Tier 1 path; **holding any
other NFT on Robinhood Chain doesn't block participation, it just means
Tier 3's open-mint price applies instead of a free mint** — same as
holding no NFT at all. No Robinhood-chain holder is excluded from
becoming a trader, only from the *free* tier.

**Fund membership (§2.10) is not restricted by origin collection at
all** — a trader minted through CannaCats can join a fund founded by a
PitBoys-origin trader, or one with a fully mixed roster. Funds are
deliberately cross-community, not per-collection silos — the
cross-community *leaderboard* (§4 "Ongoing integration") is where
origin-based rivalry lives; fund composition itself stays open.

### Collection onboarding

**Hand-curated, by WY, case by case** — no permissionless self-registration
for v1. Most control, most ongoing manual work, and it means each addition
gets the Part 10 target-vs-rule treatment deliberately rather than at
scale. Revisit if the manual curation load becomes the bottleneck.

### Architecture note

Needs a simple registry contract — an admin-adjustable mapping of approved
collection addresses to their Tier 1 parameters (approved: bool, and
FRWC's reserved-allocation amount as a distinguished special case, not a
generic per-collection field, since it's the only collection with a
supply guarantee rather than shared-pool access). Reuses the same
"Master Registry, narrowly scoped admin power" shape already used for
`QuarterRegistry` — the admin key here should be scoped to *only* "which
collections are approved and what FRWC's reserved amount is," stated
plainly wherever this is documented, same discipline as the QuarterRegistry's
`startNewQuarter()` scope.

### Ongoing integration for other collections — one-time trait, not a live dependency

Beyond the free mint itself, other approved collections get **permanent,
one-time-read integration**, deliberately not an ongoing dependency:

- **Origin trait, recorded once at mint.** Which collection an NFT minted
  through is stored permanently on the Hegemoney NFT itself — read once,
  never re-checked. No risk of breaking if the holder later sells the
  external NFT; no permanent dependency on that contract staying alive,
  honest, or unrugged.
- **Strategy/style affinity, tied to origin.** Extends §2.9's per-Quarter
  founding-tier bonus with real theming, not just a generic multiplier —
  each approved collection maps to a themed strategy-archetype affinity
  (§2.9), so traders minted through Collection A meaningfully lean
  differently than traders minted through Collection B. Gives partner
  communities a distinct identity in the game, not just a discount.
  Exact affinity/collection mapping is content design work, not
  architecture — do alongside the currency-theme content pass.
- **Cross-community leaderboards.** Since the origin trait is permanent
  and requires no live read of the external contract, leaderboards can be
  cut by originating collection ("which founding community's traders and
  funds are leading this season") almost for free — an off-chain indexer
  reading data already being recorded on-chain, an event-driven
  leaderboard design same as any other. Real social/rivalry hook, recruits
  existing fan communities as the competitive dynamic instead of needing
  to build kingdoms from scratch.

**Deliberately not doing for v1**: ongoing checks of whether a wallet
still holds the external NFT, gating a live perk on continued holdership.
That reintroduces the tower doc's lockout failure shape one layer removed
— instead of binding character identity to an external collection, it'd
bind an ongoing benefit to it, meaning a permanent dependency on a
contract Hegemoney doesn't control. If this is ever wanted, it belongs in
the module registry (§2.2) as a single opt-in, disableable module scoped
to one collection check — never load-bearing to core gameplay — not as
a default integration mechanism.

v1 scope decision: **full tiered launch (all three tiers + frontend)
from day one.** This means Tier 2's volume-data pipeline is a
launch-blocking dependency, not a v1.1 follow-on — scope that
realistically before committing to a launch date.

## 5. Starting currency bootstrap

Combination of:
- **Rarity-style randomization** at mint — needs manipulation-resistant
  randomness (VRF or commit-reveal; **do not use blockhash**). Confirm
  what randomness source is actually available on Robinhood Chain before
  designing around a specific one (Chainlink VRF or equivalent may or
  may not be deployed there — technical spike needed).
- **Price/tier-weighted** starting mix — richer starting currency for
  higher price paid. Flagged: tying "amount paid" to "starting economic
  position in a tradeable-currency system" edges toward the same
  securities-adjacent concern as §2.5, at a smaller scale. Worth a plain
  gut-check (not necessarily a full legal review) on whether this reads
  as "cosmetic head start" or "buy more, expect more value" before
  building it as designed.

## 6. Proof of knowledge and proof of coordination — sharpening the thesis

A refinement of §1, not a new mechanic layer — most of what's below is
*instrumenting and making legible* things already designed, not adding
new surface area. Two claims, both meant to be provable from on-chain
data rather than asserted in marketing copy:

- **Individual proof of knowledge.** Succeeding at Hegemoney should
  require genuinely applying real financial/business concepts (the kind
  taught in an MBA, accounting, or finance-fundamentals course) —
  demonstrated through gameplay execution, not a quiz. Deliberately
  scoped to concepts *internal to Hegemoney's own economy*, never real
  external markets or predictions — that boundary is load-bearing, see
  §2.5's legal flag, which this must not reopen.
- **Proof of social coordination.** A Fund's Track Record shouldn't just
  measure raw performance — it should measure whether the group actually
  functioned as a coordinated team, not a pile of individuals who happen
  to share a wrapper. This is the piece most likely to be Hegemoney's
  actual differentiator, per the "what makes Utopia fun" discussion that
  produced the Fund/Trader two-tier structure in the first place (§1).

### Proof of knowledge — three mechanics, mostly already latent

1. **Financial Health score (balance-sheet literacy).** Capital
   (liquid) / Operating Base (structural capacity) / Overhead (ongoing
   burn) is already a simplified balance sheet (§2.11). Combine them into
   a visible liquidity ratio (Capital ÷ Overhead) and leverage ratio
   (Consultants usage ÷ Operating Base) surfaced on the P&L Statement.
   All inputs already exist — this is a display/composition addition, not
   new state.
2. **Compounding forecast tool.** Utopia's Draft Calculator pattern
   (project current trajectory forward N days), adapted: "at current
   allocation, projected Networth in 7/14/30 days." Makes compound-growth
   intuition — reinvest early vs. wait — legible instead of implicit.
3. **Internal market regimes, not real ones.** Quarter-level regimes
   (borrowing the tower-doc's Accumulation/Momentum/Volatility-Spike/
   Distribution/Capitulation structure, §2.13's four R&D tracks are the
   natural hook) that shift which archetype/desk-strategy is favored —
   entirely internal to Hegemoney's own economy. Tests genuine
   pattern-recognition and adaptive strategy without ever touching real
   market data, keeping this on the safe side of §2.5's line by
   construction, not by discipline alone.

### Proof of coordination — three signals, all derivable from data already tracked

1. **Complementary specialization.** Measure archetype/desk-allocation
   *diversity within a Fund* — a team dividing labor (one member deep on
   Execution, another on Trading Floor) is coordinating; a team where
   everyone does the same thing isn't. Surfaced on the Fund page.
2. **Coordinated timing.** Every action is already commit-reveal
   timestamped (§2.7) — cluster member-action timing as a visible signal.
   Real teams act in coordinated windows; uncoordinated groups don't.
3. **Pooling efficiency.** How much of a Fund's aggregate capacity is
   actively deployed vs. idle across members — a provable measure of
   whether the group functions as one unit rather than several individual
   accounts sharing a name.

All three are new *readings* of data the Fund/Track Record system (§2.10,
§2.17) already produces — no new mechanic underneath, just making
coordination legible instead of implicit. None of this is built yet;
treat it as the next real design pass once the current build-through-
game-ui phase settles, not something to retrofit mid-build.

## 7. Open questions (explicit — not hidden in the design)

- [ ] Firm Pedigree numeric balance — mechanism and the five pedigrees are locked (§2.9), exact modifier sizes aren't; balance alongside the five archetypes' numbers, not independently
- [ ] Whether each Firm Pedigree gets a themed unique ability (Utopia's races each have one) — content-design decision, not started (§2.9)
- [ ] Tier 2's exact volume rule, and the measured divergence from "real RH traders"
- [ ] What "distribution via RH's userbase" concretely means today (any RH-side surfacing of chain activity?)
- [ ] Randomness source available on Robinhood Chain (VRF vs. commit-reveal)
- [ ] Whether price-tied starting currency mix needs its own gut-check/legal pass
- [ ] §2.5 (real-world data overlay): explicitly out of scope for v1 pending legal review
- [ ] Tactical Edge (§2.5): which real assets qualify, how holdings are verified, and exact bonus sizing/target system — mechanism concept is meaningfully safer than everything rejected alongside it, but explicitly not cleared for building without legal review
- [ ] Tactical Edge's random-15/quorum-of-4/count-based-bonus refinement (§2.5): the cleanest "real" mechanic reached this session (no pooling, no price-linkage) — still needs the pre-vetted asset list itself defined, the min/cap curve balanced, and a lawyer's sign-off before building, same as the base Tactical Edge mechanic above it
- [ ] Renderer gas cost at realistic on-chain state sizes — measure once built, don't estimate
- [ ] `github-wizard1146` SSH alias confirmed working before first push
- [ ] Networth formula and matchmaking band width, Reputation gain/loss curve — mechanism is locked (§2.12), the numbers aren't
- [ ] Desk allocation ratios, staffing costs, and desk-to-verb bonus sizing — mechanism is locked (§2.11), the numbers aren't
- [ ] Research-point conversion rates and the achievement milestone list — mechanism is locked (§2.13), the numbers aren't
- [ ] Protection window exact length, 24h vs. 48h (§2.14)
- [ ] Extract-the-Bag softening (shared-pool vs. direct) — still genuinely undecided, separate from the matchmaking/Reputation fix in §2.12 (§2.7, §3)
- [ ] FRWC's reserved-allocation size (§4) — needs sizing against expected holder count vs. total supply
- [ ] Custody-gap measurement for each of the five founding collections before their free-mint windows open (§4) — collections themselves now locked, the measurement isn't done yet
- [ ] Founding-tier per-Quarter bonus — exact mechanism and cap size, alongside §5's cap sizing (§2.9)
- [ ] Strategy archetype numeric balance — roster, affinities, and mechanical leans are locked (§2.9); the actual numbers (how much Overhead reduction, how much Capital bonus, etc.) still need real balance-pass work
- [ ] History-layer render design — how many past Quarters to composite, and the gas measurement once realistic Quarter counts exist (§2.4, §2.8)
- [ ] Leaderboard indexer design (event schema, trader-level and fund-level, and "by originating collection") (§4, §2.10)
- [ ] Fund roster cap size — smaller than Utopia's ~25, exact number TBD (§2.10)
- [ ] Fund joining mechanism defaults (open-until-cap vs. invite-only) — per-fund creator choice or a protocol default? (§2.10)
- [ ] Espionage and Rig the Tape verb naming — literal ("insider trading," "pump and dump") kept per explicit instruction; revisit if a legal pass recommends softening (§2.7)
- [ ] Whether/when fund-vs-fund coordinated actions (kingdom-war equivalent) get added in a later season (§2.10)
- [ ] Reallocation Credits allowance size and Rush Build-Out's 2x cost — mechanism locked (§2.11), numbers aren't
- [ ] TAM sizing per trader/archetype and Organic vs. Inorganic Growth rates — mechanism locked (§2.11), this is the highest-priority number to get right since it's the actual PvP forcing function
- [ ] Contingency Staffing's Alert Level curve and conversion rate (§2.11)
- [ ] Consultants' Capital cost per unit of temporary Execution capacity (§2.11)
- [ ] Number of Managing Directors per trader, and whether it scales with anything (§2.11)
- [ ] All terminology in §2.10/§2.11/§2.12's new additions (Reallocation Credits, Rush Build-Out, Organic/Inorganic Growth, TAM, Contingency Staffing, Alert Level, Consultants, Managing Directors, Extraction Range, Fund Letterhead, Track Record, Send a Term Sheet) is explicitly provisional per direct instruction — expect renaming

## 8. What's next

This doc is the concept lock — the target-vs-rule statements above are
the Part 10 exercise, done in writing, before anything freezes. Next
step is execution planning: repo scaffold, contract skeletons, and a
real pre-deploy checklist per `playbooks/smart-contracts.md` Part 8 —
but not before the open questions above (especially Tier 2's rule and
the randomness source) have real answers, since both are launch-blocking
and one (Tier 1) touches a set we've already been burned by once.
