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
