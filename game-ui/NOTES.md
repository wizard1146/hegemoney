# game-ui notes

Lightweight running notes for UI-level decisions made directly against the
prototype, instead of round-tripping every small change through CONCEPT.md.
Promote something here to CONCEPT.md only if it turns out to be a real
mechanic/architecture decision, not a UI detail.

## Removed: "Current as of ... " live indicator
Removed the `LastUpdatedIndicator` component/text entirely from AppShell
(read as confusing, not useful). `player`/context still track `lastUpdated`
internally (gameState.tsx) -- only the display was removed, not the state.

## Identity header block (this session)
- Trader name is shown as **structured data** (title / coreName / epithet),
  not one free-text string — the compact header shows `coreName` only, full
  composed name shown wherever space allows (Terminal page, tooltips).
  Rationale: robust short-form display without fragile string-parsing.
- New div before #top-stat-bar, left of #header-avatar: Trader coreName +
  Networth. Kingdom's real equivalent is Fund, not Trader — this spot shows
  personal identity next to the personal avatar specifically, Fund name
  belongs elsewhere.
- #top-stat-bar mobile fix: abbreviated labels + compact number formatting,
  chosen over a "more" expand, two-row wrap, or an intentional-scroll
  pattern (all considered, this was the pick — revisit if it reads worse
  built than on paper).

### Implementation notes
- `TraderIdentity` (`src/lib/identity.ts`): `{ title, coreName, epithet }`,
  all plain strings, any of which may be `""` — not every mock trader has
  earned a title/epithet yet, deliberately uneven across the roster.
  `composeFullName()` joins the non-empty parts with spaces, so it degrades
  gracefully to just `coreName` for traders without one.
- `PlayerState.name` / `OpponentTrader.name` / `FundMember.name` all became
  `identity: TraderIdentity`. `FundData.name` (the Fund's own name) was
  deliberately left untouched — Funds aren't Traders.
- Mock data: one `IDENTITY` registry in `mockData.ts`, authored once per
  person and referenced by every place that person appears (opponents,
  leaderboard-only entries, and Fund rosters all name overlapping people by
  design already). Titles lean into trading-desk slang (Tape Reader, Delta
  One, Gamma Scalper, ...) rather than generic ranks, to match the existing
  verb/desk naming voice.
- `#top-stat-bar` short labels are real terminology constants
  (`RESOURCE_CAPITAL_SHORT` etc. in terminology.ts), not inline strings —
  same isolation discipline as the provisional names, so a rename only
  touches one file. Compact numbers use `Intl.NumberFormat({notation:
  "compact"})`, not a hand-rolled K/M formatter.
- `#top-stat-bar` no longer relies on `overflow-x-auto` as a safety net on
  mobile — stat cells are `flex-1` there (equal-share, guaranteed no
  overflow) and switch to fixed `min-w` + `overflow-x-auto` back on again
  at `md:`, matching the original desktop sizing exactly.
- Avatar seeds (`Avatar seed={...}`) now use `coreName`, not the composed
  full name, everywhere (header icon + Terminal portrait) — a title or
  epithet changing shouldn't visually reassign someone's placeholder art.
- Layout tradeoff: the mobile header row's "Hegemoney" wordmark text was
  dropped (hamburger icon only remains) to make room for the new compact
  identity block + avatar without wrapping at ~375px. The sidebar drawer
  still shows the full wordmark once opened, so branding isn't lost, just
  not duplicated in the collapsed state.

## App logo/branding (this session)
- Same deterministic Avatar generator now doubles as the app's own
  logo/branding, seeded by a fixed constant (`APP_LOGO_SEED = "Hegemoney"`,
  in `src/lib/avatarSpec.ts`) instead of any trader's name -- "Hegemoney"
  (the project itself) picked over a personal handle like "wizard1146"
  since this mark represents the app, not a person.
- Split the spec math out of `Avatar.tsx` into `src/lib/avatarSpec.ts`
  (framework-agnostic: hash/PRNG + `avatarSpecFor(seed)`) so it can back two
  different renderers from the exact same spec: the existing DOM `<svg>`
  (`Avatar.tsx`, in-app) and a new flexbox/CSS div tree
  (`src/lib/avatarMarkImage.tsx`) for `ImageResponse`/Satori contexts, which
  do **not** support arbitrary nested SVG elements the way `Avatar.tsx`
  uses them (`<linearGradient>`, `<circle>`) -- confirmed by reading Satori's
  supported-CSS docs, not assumed.
- Wired into: `app/icon.tsx` (32x32 favicon replacement -- deleted the old
  static `favicon.ico`), `app/apple-icon.tsx` (180x180), `app/icon-192` and
  `app/icon-512` (plain Route Handlers, not the icon.tsx convention --
  needed fixed predictable URLs for `manifest.ts`'s `icons` array to
  reference directly), `app/manifest.ts` (new, minimal -- name/icons/theme
  colors, not a PWA push), `app/opengraph-image.tsx` +
  `app/twitter-image.tsx` (same composed card, kept as two explicit files
  rather than relying on undocumented OG-image Twitter fallback), and the
  sidebar brand block (icon + wordmark lockup, `AppShell.tsx`).
- **Verified, not assumed**: `output: "export"` needed every one of these
  image/manifest routes to explicitly export `dynamic = "force-static"` --
  `next build` fails without it ("dynamic = force-static/revalidate not
  configured"). Confirmed correct by actually running a full build, copying
  the generated PNGs out of `out/`, and viewing them (32x32/180x180/192x192
  icons + the 1200x630 OG card all rendered as intended -- gradient +
  overlapping shapes, and the OG card's text/logo layout). Also added
  `metadataBase` to the root layout's metadata to stop Next resolving the
  OG/Twitter image URLs against its `localhost:3000` fallback.
- `manifest.ts` manually prepends the same basePath logic already in
  `next.config.ts` to its icon `src` URLs -- confirmed the Next metadata
  docs don't mention automatic basePath rewriting for hand-authored
  manifest objects (unlike `next/link`/`next/image`), so this isn't
  optional.

## New: Fundraising screen ("Soldiers" harvest mechanic)
Added a new nav tab, `PAGE_FUNDRAISING = "Fundraising"`, grouped under
Execution Desk alongside Desk Allocation/Staffing/R&D -- thematically it's
about deploying Execution-desk headcount, not a Front-Office reporting page.
Files: `src/components/screens/FundraisingScreen.tsx` (new), plus additions
to `terminology.ts`, `types.ts`, `gameState.tsx`, `mockData.ts`,
`AppShell.tsx`, `app/page.tsx`, and `BlotterScreen.tsx` (new `Fundraising`
Blotter category).

- **"Soldiers" is explicitly provisional** -- marked as such in
  terminology.ts per the spec's own scare quotes; expect this to get
  renamed. It's a derived resource, not stored state: available Soldiers =
  `staffing.executionTraders` minus whatever's committed across
  `player.activeHarvests`, same available/committed shape as
  `mdAvailable`/`mdReserved` for Managing Directors -- chosen over a
  separate stored counter specifically to avoid a state-sync bug class.
- **Reuses the existing `organicHeadroom` (TAM − scale) directly** -- this
  screen is a new, richer front-end onto the *same* AUM growth ceiling the
  Dashboard's "Grow Organically" button already grows against, not a second
  parallel headroom concept. `growOrganically()`/the Dashboard button were
  left completely untouched.
  **Known overlap to reconcile later**: there are now two UI paths that
  both grow `scale` against the same `tam` ceiling (Dashboard's instant
  Organic Growth, and Fundraising's slower/riskier Harvest Operations).
  Left as-is per instruction -- not unified in this pass. Worth revisiting
  once the two mechanics' relationship is actually decided (fold one into
  the other? keep both with different risk/reward framing? rename one to
  disambiguate?).
- **Harvest Operations** follow the exact same tick-down-and-resolve shape
  as `pendingBuildOut`: `player.activeHarvests: HarvestOperation[]`, ticked
  in the same `useEffect` interval, `hoursRemaining` counts down by
  `TICK_HOURS_PER_TICK`, resolves at 0. On resolve: ~22% failure chance
  (`HARVEST_FAILURE_RATE`) rolled via `Math.random()`. Failure: Capital
  already spent is **not** refunded, Soldiers return to the pool (just
  drop off `activeHarvests`), no AUM gained. Success: AUM gained (capped by
  remaining `organicHeadroom` at resolution time, same clamp pattern as
  `growOrganically`), Soldiers return.
  Resolution outcomes are **not** pushed to the Blotter (unlike every other
  Blotter-logged event) because resolution happens silently inside the tick
  loop's functional `setPlayer` updater, not via a direct user-triggered
  callback -- calling `setBlotter` from inside that updater risked
  double-logging under React Strict Mode's dev-only double-invoke behavior.
  Instead, resolved outcomes land in a small rolling
  `player.recentHarvestResults` (capped at 6, newest first), built purely
  inside the same state update, and rendered as a "Recent Harvest Operation
  results" table on the screen. The *launch* of an operation (spending
  Capital + committing Soldiers) **is** a direct callback
  (`sendHarvestOperation`), so that one logs to the Blotter normally under
  a new `"Fundraising"` category.
- **Concurrent-operations cap tied to Execution desk allocation**:
  `maxConcurrentHarvests(executionPct) = floor(executionPct / 20)`, i.e.
  roughly one slot per ~20% allocated to Execution (at the default 30%
  starting allocation, that's 1 slot). This single function backs both of
  the spec's two requirements at once: the "max assets pursuable now" cap,
  and the "restricted when AUM not deployed properly" mechanic -- when
  Execution allocation drops under 20%, the formula naturally floors to 0
  slots, and the screen shows a dedicated red banner
  (`#fundraising-restricted-banner`) explaining the causal link ("AUM not
  properly deployed to Execution -- allocate at least 20%...") rather than
  just quietly disabling the button. This is meant to give the "deploy AUM
  properly across desks" idea real, visible teeth.
- **Prototype constants, all provisional/balance-TBD** (see `gameState.tsx`,
  same "pick a reasonable number now" spirit as `RESEARCH_INVEST_COST`):
  `HARVEST_HOURS = 6` hours to resolve, `HARVEST_FAILURE_RATE = 0.22`
  (~22%), `HARVEST_SLOTS_PER_EXECUTION_PCT = 20`. None of these are tuned
  against the rest of the economy -- just clickable placeholders.

## Fundraising: player-chosen target amount, not a fixed attempt size

Follow-up to the above -- the fixed `HARVEST_SOLDIER_COST`/
`HARVEST_CAPITAL_COST`/`HARVEST_AUM_GAIN` constants are gone, replaced by
a player-chosen target amount and two rate constants:
- `HARVEST_AUM_INCREMENT = 1,000` -- the target must be an exact multiple
  of this (enforced both in the UI stepper and server-side in
  `sendHarvestOperation`, which now takes `aumTarget: number` as an
  argument instead of zero args).
- `HARVEST_SOLDIERS_PER_INCREMENT = 1` and `HARVEST_CAPITAL_PER_INCREMENT
  = 1,300` -- cost scales linearly with how many 1,000-AUM increments are
  targeted (`harvestSoldierCost()`/`harvestCapitalCost()` helpers), kept
  close to the previous fixed attempt's implied ratio (3,200 Capital for
  2,400 AUM) for continuity rather than picking fresh numbers.
- `HarvestOperation`/`HarvestResult` both gained an `aumTarget` field so
  in-progress and resolved operations remember what was actually chosen,
  not just what was gained.
- The screen's target picker is a plain +/- stepper (`Card`/`Button`
  primitives, no new form-input primitive introduced) rather than a
  free-text number input -- keeps entry always a valid multiple of the
  increment by construction, no client-side validation-message UI needed
  for that case.
- The max selectable amount is derived at render time from
  `organicHeadroom`, not synced into state via a `useEffect` -- an
  earlier version did that and eslint's `react-hooks/set-state-in-effect`
  rule correctly flagged it (cascading-render risk). Fixed by computing
  the clamped, currently-valid target as a plain derived value every
  render instead of reconciling stale state after the fact.
