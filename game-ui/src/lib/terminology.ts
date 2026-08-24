/**
 * Terminology — SINGLE SOURCE OF TRUTH for user-facing names that are still
 * being actively renamed in an ongoing design conversation (see CONCEPT.md).
 *
 * Do NOT hardcode any of these strings inline anywhere else in the app.
 * Import the constant instead. When the design conversation lands on a
 * final name, change it here once and the whole UI updates.
 *
 * Status of each name, as of this build:
 *   - VERB_RAID           LOCKED — final.
 *   - VERB_ESPIONAGE      STABLE — unlikely to change.
 *   - VERB_MARKET_MOVE    LOCKED — final. (Was floated as "Work the Tape"
 *                         during the design conversation; that direction
 *                         was never finalized. "Rig the Tape" is the
 *                         actual locked name.)
 *   - RESOURCE_LAND       PROVISIONAL — was "Operating Base"; reverted to
 *                         "AUM" for now.
 *   - RESOURCE_REPUTATION LOCKED — final. (Renamed from "Honor".)
 *   - RESOURCE_EDGE       PROVISIONAL — renamed from "Alpha".
 *   - ARCHETYPE_MEAN_REVERSION PROVISIONAL — renamed from "Quant".
 *   - PAGE_TERMINAL       PROVISIONAL — renamed from "The Terminal" to
 *                         "Hot Desk".
 */

// --- PvP verbs (CONCEPT.md §2.7) ---------------------------------------

/** Utopia's "attack" — takes a bounded share of a target's Capital. Locked, final. */
export const VERB_RAID = "Extract the Bag";

/** Utopia's "thievery" — a stealth information/resource verb. Stable. */
export const VERB_ESPIONAGE = "Espionage";

/** Utopia's "magic" — buffs/debuffs on a target, fueled by Alpha. Locked, final. */
export const VERB_MARKET_MOVE = "Rig the Tape";

// --- Land-equivalent resource (CONCEPT.md §2.11) ------------------------

/**
 * Utopia's "land" — the stored-capacity stat that caps how much Desk
 * Allocation a Trader can build, distinct from spendable Capital.
 * Was "Operating Base"; reverted to "AUM" for now.
 */
export const RESOURCE_LAND = "AUM";

// --- Stable resource names (fixed, but centralized for consistency) -----

export const RESOURCE_CAPITAL = "Capital";
export const RESOURCE_OVERHEAD = "Overhead";

/** Utopia's "mana" -- fuels Rig the Tape. Renamed from "Alpha". */
export const RESOURCE_EDGE = "Edge";

/** Plural form, for counts/costs ("costs up to 180 Edges"). */
export const RESOURCE_EDGE_PLURAL = "Edges";

/** Edge, pluralized to Edges whenever the accompanying count isn't exactly 1. */
export function edgeLabel(count: number): string {
  return count === 1 ? RESOURCE_EDGE : RESOURCE_EDGE_PLURAL;
}

// Abbreviations for #top-stat-bar at phone width -- kept alongside the full
// names above (not derived automatically) so a future rename only needs to
// touch the pair together, same discipline as STAT_TAM/STAT_TAM_SHORT and
// ROLE_MANAGING_DIRECTORS/_SHORT below.
export const RESOURCE_CAPITAL_SHORT = "Cap";
export const RESOURCE_OVERHEAD_SHORT = "OH";
// RESOURCE_LAND is already short as "AUM" -- no separate abbreviation needed.
export const RESOURCE_LAND_SHORT = "AUM";

// --- Stable structural names ---------------------------------------------

export const UNIT_TRADER = "Trader";
export const UNIT_FUND = "Fund";
export const UNIT_QUARTER = "Quarter";
/**
 * CONCEPT.md §2.12's reputation/soft-deterrent stat (gates leaderboard
 * visibility, fund invitations, and a low-standing cosmetic marker).
 * Renamed from "Honor" -> "Reputation" during the design conversation.
 * Settled, but centralized here anyway for consistency with the other
 * isolated names above.
 */
export const RESOURCE_REPUTATION = "Reputation";
export const STAT_NETWORTH = "Networth";
export const STAT_NETWORTH_SHORT = "NW";

// --- Archetypes (CONCEPT.md §2.9, stable, fixed names) -------------------

export const ARCHETYPE_MEAN_REVERSION = "Mean Reversion";
export const ARCHETYPE_MOMENTUM = "Momentum";
export const ARCHETYPE_ARBITRAGE = "Arbitrage";
export const ARCHETYPE_VALUE = "Value";
export const ARCHETYPE_MACRO = "Macro";

export const ARCHETYPES = [
  ARCHETYPE_MEAN_REVERSION,
  ARCHETYPE_MOMENTUM,
  ARCHETYPE_ARBITRAGE,
  ARCHETYPE_VALUE,
  ARCHETYPE_MACRO,
] as const;

export type ArchetypeName = (typeof ARCHETYPES)[number];

// --- Firm Pedigree (CONCEPT.md §2.9, stable, fixed names) -----------------
// The Race equivalent -- a separate, permanent origin from Strategy
// Archetype (Personality equivalent), touching different systems (TAM
// ceiling, Reputation, Managing Directors, Consultants, Reallocation
// Credits, R&D affinity) so the two axes stack independently.

export const PEDIGREE_WALL_STREET = "Wall Street Pedigree";
export const PEDIGREE_SILICON_VALLEY = "Silicon Valley Quant";
export const PEDIGREE_OLD_MONEY = "Old Money";
export const PEDIGREE_SELF_MADE = "Self-Made";
export const PEDIGREE_INSTITUTIONAL_DEFECTOR = "Institutional Defector";

export const FIRM_PEDIGREES = [
  PEDIGREE_WALL_STREET,
  PEDIGREE_SILICON_VALLEY,
  PEDIGREE_OLD_MONEY,
  PEDIGREE_SELF_MADE,
  PEDIGREE_INSTITUTIONAL_DEFECTOR,
] as const;

export type FirmPedigreeName = (typeof FIRM_PEDIGREES)[number];

// --- Founding collections (CONCEPT.md §4, stable) -------------------------

export const COLLECTION_FRWC = "FRWC / Order Flow Wizards";
export const COLLECTION_CHAIN_MANCERS = "Chain Mancers";
export const COLLECTION_GREMLIN_CARTEL = "Gremlin Cartel";
export const COLLECTION_PITBOYS = "PitBoys";
export const COLLECTION_CANNACATS = "CannaCats";

export const FOUNDING_COLLECTIONS = [
  COLLECTION_FRWC,
  COLLECTION_CHAIN_MANCERS,
  COLLECTION_GREMLIN_CARTEL,
  COLLECTION_PITBOYS,
  COLLECTION_CANNACATS,
] as const;

export type FoundingCollection = (typeof FOUNDING_COLLECTIONS)[number];

/** Archetype affinity per founding collection (CONCEPT.md §2.9 table). */
export const COLLECTION_AFFINITY: Record<FoundingCollection, ArchetypeName> = {
  [COLLECTION_FRWC]: ARCHETYPE_MACRO,
  [COLLECTION_CHAIN_MANCERS]: ARCHETYPE_MEAN_REVERSION,
  [COLLECTION_GREMLIN_CARTEL]: ARCHETYPE_ARBITRAGE,
  [COLLECTION_PITBOYS]: ARCHETYPE_MOMENTUM,
  [COLLECTION_CANNACATS]: ARCHETYPE_VALUE,
};

// --- Desks / roles (CONCEPT.md §2.11) -------------------------------------

export const DESK_RESEARCH = "Research";
export const DESK_EXECUTION = "Execution";
export const DESK_TRADING_FLOOR = "Trading Floor";
export const DESK_COMPLIANCE = "Compliance";

export const DESKS = [DESK_RESEARCH, DESK_EXECUTION, DESK_TRADING_FLOOR, DESK_COMPLIANCE] as const;
export type DeskName = (typeof DESKS)[number];

export const ROLE_ANALYSTS = "Analysts";
export const ROLE_EXECUTION_TRADERS = "Execution Traders";
export const ROLE_STRATEGISTS = "Strategists";
export const ROLE_RISK_STAFF = "Risk Staff";

/** Which desk gates which staffing role. */
export const DESK_TO_ROLE: Record<DeskName, string> = {
  [DESK_RESEARCH]: ROLE_ANALYSTS,
  [DESK_EXECUTION]: ROLE_EXECUTION_TRADERS,
  [DESK_TRADING_FLOOR]: ROLE_STRATEGISTS,
  [DESK_COMPLIANCE]: ROLE_RISK_STAFF,
};

/** Which desk powers which PvP verb (compliance powers no verb — it's defensive). */
export const DESK_TO_VERB: Partial<Record<DeskName, string>> = {
  [DESK_RESEARCH]: VERB_ESPIONAGE,
  [DESK_EXECUTION]: VERB_RAID,
  [DESK_TRADING_FLOOR]: VERB_MARKET_MOVE,
};

// --- §2.11 new mechanics (CONCEPT.md §6 explicitly flags ALL of the
// following as provisional -- expect renaming, do not treat any of these
// as settled the way VERB_RAID etc. now are) ------------------------------

/** A small per-Quarter free allowance for shifting Desk Allocation at no cost/delay. */
export const CREDIT_REALLOCATION = "Reallocation Credits";

/** Pay 2x Capital for instant reallocation instead of waiting out build time. */
export const ACTION_RUSH_BUILD_OUT = "Rush Build-Out";

/** Peaceful Operating Base growth, capped by TAM. */
export const GROWTH_ORGANIC = "Organic Growth";

/** Operating Base growth via raiding once TAM is exhausted -- the only remaining path. */
export const GROWTH_INORGANIC = "Inorganic Growth";

/** Per-trader ceiling on Organic Growth -- full name. */
export const STAT_TAM = "Total Addressable Market";

/** Per-trader ceiling on Organic Growth -- short form, used in tight UI. */
export const STAT_TAM_SHORT = "TAM";

/** Idle Capital passively converting into Execution capacity, at a rate tied to Alert Level. */
export const MECHANIC_CONTINGENCY_STAFFING = "Contingency Staffing";

/** Rises the more a trader has been attacked recently; drives Contingency Staffing's rate. */
export const STAT_ALERT_LEVEL = "Alert Level";

/** Pay Capital directly for temporary Execution capacity, not gated by desk capacity. */
export const ROLE_CONSULTANTS = "Consultants";

/** Small fixed roster per trader; must be committed to lead a verb action. */
export const ROLE_MANAGING_DIRECTORS = "Managing Directors";

/** Short form of Managing Directors, used in tight UI (stat bars, badges). */
export const ROLE_MANAGING_DIRECTORS_SHORT = "MDs";

// --- §2.12 new mechanic ----------------------------------------------------

/** The explicit min/max target-Networth readout shown before committing a raid. Provisional name. */
export const STAT_EXTRACTION_RANGE = "Extraction Range";

// --- §2.10 fund identity (Send a Term Sheet deliberately NOT built -- see
// CONCEPT.md's "Fund identity" subsection; it depends on the deferred
// fund-vs-fund mechanic) ----------------------------------------------------

/** A Fund's banner-image visual identity slot. */
export const FUND_LETTERHEAD = "Fund Letterhead";

/** A Fund's own quarter-over-quarter leaderboard performance history (not a combat log). */
export const FUND_TRACK_RECORD = "Track Record";

// --- §2.15 Navigation nomenclature -- page/section names following the same
// finance analogy as the mechanics above. Provisional, like everything else
// named this session (CONCEPT.md §6). Some Utopia-page rows in §2.15's table
// don't have a built screen yet (Enemy/Rivals, News/The Wire, Explore/
// Business Development, Wizards/Options Desk, Aid/Liquidity Support,
// Intel-Site/Terminal Feed) -- kept here as named placeholders so a future
// screen can pick up the already-decided name instead of inventing one. ----

/** Utopia: Throne (home). The Dashboard screen. Renamed from "The Terminal". */
export const PAGE_TERMINAL = "Hot Desk";

/** Utopia: Kingdom. The Fund screen -- page title stays the Fund's own name; this is the nav label. */
export const PAGE_FUND = "The Fund";

/**
 * Utopia: Enemy -- a browse-other-traders list, distinct from Leaderboard
 * (rankings) and The Pit's target-selection table (raid-eligible targets
 * only). No screen built for this yet in game-ui; named here so the gap is
 * visible rather than silently absent.
 */
export const PAGE_RIVALS = "Rivals";

/** Utopia: War Room. The Actions screen, where MDs get committed and verbs get chosen. */
export const PAGE_PIT = "The Pit";

/** Utopia: Sciences. The Progression screen (Research meter + Achievements). */
export const PAGE_RD = "R&D";

/** Utopia: Military (parent nav grouping). Houses Desk Allocation + Staffing. */
export const GROUP_EXECUTION_DESK = "Execution Desk";

/** Utopia: Wizards. Not currently used as a build grouping -- reserved for a future Alpha/Rig-the-Tape-focused screen. */
export const GROUP_OPTIONS_DESK = "Options Desk";

/** Utopia: Mystics (parent nav grouping). Houses anything Espionage/Rig-the-Tape/combat-related -- currently The Pit. */
export const GROUP_SPECIAL_SITUATIONS = "Special Situations";

/**
 * NOT from CONCEPT.md §2.15 -- that table names every other grouping but
 * leaves the Throne/Kingdom/Enemy/News cluster's parent label unspecified.
 * "Front Office" is a build-only judgment call (client-facing/standing
 * pages, finance-flavored to match the rest of the nav), not a locked name.
 */
export const GROUP_FRONT_OFFICE = "Front Office";

// --- §2.16 P&L Statement page (Utopia: State/Affairs) -- provisional -------

/** A dedicated headcount/economy/trend breakdown page, distinct from the live-snapshot Terminal. */
export const PAGE_PNL = "P&L Statement";

/** The P&L Statement's net-change-over-time table (yesterday / this month / last month). */
export const SECTION_RECENT_TRENDS = "Recent Trends";

// --- §2.16 R&D research tracks -- Utopia's ~17 science categories grouped
// into four tracks matching the four desks, rather than built individually
// or left as one undifferentiated meter. Provisional. ----------------------

/** Groups Utopia's Siege/Strategy/Tactics/Valor/Heroism/Resilience. Powers Execution desk / raid effectiveness. */
export const TRACK_EXECUTION_RESEARCH = "Execution Research";

/** Groups Utopia's Sorcery/Channeling/Shielding. Powers Trading Floor desk / Alpha and market-move effectiveness. */
export const TRACK_TRADING_FLOOR_RESEARCH = "Trading Floor Research";

/** Groups Utopia's Cunning/Finesse/Crime. Powers Research desk / Espionage effectiveness. */
export const TRACK_RESEARCH_DESK_INTELLIGENCE = "Research Desk Intelligence";

/** Groups Utopia's Bookkeeping/Production/Housing/Tools/Alchemy. General economy -- Capital accrual and Overhead efficiency. */
export const TRACK_TREASURY_RESEARCH = "Treasury Research";

export const RD_TRACKS = [
  TRACK_EXECUTION_RESEARCH,
  TRACK_TRADING_FLOOR_RESEARCH,
  TRACK_RESEARCH_DESK_INTELLIGENCE,
  TRACK_TREASURY_RESEARCH,
] as const;

export type RDTrackName = (typeof RD_TRACKS)[number];

// --- §2.17 Career Stats + The Blotter -- provisional ------------------------

/** Utopia: History tab. A trader-level lifetime record (peaks + verb attempt/success totals). */
export const PAGE_CAREER_STATS = "Career Stats";

/** Utopia: Province Logs. A reverse-chronological activity feed -- real trading term (a trade blotter). */
export const PAGE_BLOTTER = "The Blotter";

// --- Fundraising / "Soldiers" mechanic -- a build-only addition, not yet
// reflected in CONCEPT.md (see NOTES.md for the reconciliation-with-Organic-
// Growth flag). Everything below is PROVISIONAL, per the project owner's own
// scare quotes around "soldiers" in the spec -- expect renaming. ----------

/** Nav label + screen title for the new richer AUM-harvesting screen (grouped under Execution Desk). */
export const PAGE_FUNDRAISING = "Fundraising";

/** New resource pool: Execution Traders headcount minus however many are currently committed to Harvest Operations -- same available/committed shape as Managing Directors. Provisional -- expect renaming (see the owner's own scare quotes above). */
export const RESOURCE_SOLDIERS = "Soldiers";

/** The verb for one Fundraising commitment -- sends Soldiers + Capital out to grow AUM within the existing organicHeadroom/TAM cap. */
export const ACTION_HARVEST_AUM = "Harvest AUM";

/** BoxSection title for the in-progress Harvest Operations list -- tick-down-and-resolve, same shape as a pending Desk Allocation build-out. */
export const SECTION_HARVEST_OPERATIONS = "Harvest Operations";

/** The concurrent-Harvest-Operations cap, tied to Execution desk allocation. */
export const STAT_HARVEST_CAPACITY = "Harvest Capacity";
