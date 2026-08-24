import type { ArchetypeName, DeskName, FirmPedigreeName, FoundingCollection, RDTrackName } from "./terminology";
import type { TraderIdentity } from "./identity";

export interface DeskAllocation {
  research: number;
  execution: number;
  tradingFloor: number;
  compliance: number;
}

export interface Staffing {
  analysts: number;
  executionTraders: number;
  strategists: number;
  riskStaff: number;
}

/** A Desk Allocation change queued past the free Reallocation Credit allowance. */
export interface PendingBuildOut {
  target: DeskAllocation;
  label: string;
  hoursRemaining: number;
  hoursTotal: number;
  /** Additional Capital to pay via Rush Build-Out to finish this instantly. */
  rushCost: number;
}

/** A Managing Director currently committed to lead a verb action. */
export interface CommittedMD {
  id: string;
  verb: string;
  targetName: string;
  hoursRemaining: number;
  hoursTotal: number;
}

/**
 * A Fundraising commitment of Soldiers + Capital toward harvesting AUM --
 * same tick-down-and-resolve shape as PendingBuildOut. Not part of
 * CONCEPT.md yet, a build-only mechanic (see NOTES.md). "Soldiers" is
 * provisional -- see terminology.ts.
 */
export interface HarvestOperation {
  id: string;
  /** Player-chosen AUM amount being pursued, always a multiple of HARVEST_AUM_INCREMENT. */
  aumTarget: number;
  soldiersCommitted: number;
  capitalCommitted: number;
  hoursRemaining: number;
  hoursTotal: number;
}

/**
 * Outcome of one resolved Harvest Operation. Kept as a short rolling log on
 * PlayerState (not the Blotter) because resolution happens silently on the
 * tick loop, not via a direct user-initiated action call the way every
 * other Blotter-logged event is.
 */
export interface HarvestResult {
  id: string;
  success: boolean;
  aumTarget: number;
  soldiersCommitted: number;
  capitalCommitted: number;
  aumGained: number;
}

export interface PlayerState {
  identity: TraderIdentity;
  archetype: ArchetypeName;
  originCollection: FoundingCollection;
  fundId: string;
  quarter: number;
  quarterHoursRemaining: number;
  quarterHoursTotal: number;
  capital: number;
  overhead: number;
  alpha: number;
  scale: number;
  /** Organic Growth ceiling for `scale` (Operating Base) -- CONCEPT.md §2.11. */
  tam: number;
  reputation: number;
  deskAllocation: DeskAllocation;
  staffing: Staffing;
  /** Temporary, non-desk-gated Execution capacity bought directly with Capital. */
  consultants: number;
  /** Rises with recent incoming attacks; drives Contingency Staffing's conversion rate. */
  alertLevel: number;
  reallocationCreditsRemaining: number;
  reallocationCreditsTotal: number;
  pendingBuildOut: PendingBuildOut | null;
  managingDirectorsTotal: number;
  committedMDs: CommittedMD[];
  /** In-progress Fundraising operations -- Soldiers + Capital committed, tick-down-and-resolve like pendingBuildOut. */
  activeHarvests: HarvestOperation[];
  /** Most recent resolved Harvest Operations (successes and failures), newest first, capped short -- see HarvestResult's own doc comment for why this isn't just Blotter entries. */
  recentHarvestResults: HarvestResult[];
  /** Progress (0-100) per R&D track -- CONCEPT.md §2.16, replaces the old single research meter. */
  researchTracks: Record<RDTrackName, number>;
  peakNetworth: number;
  /** Career Stats (§2.17) peaks -- highest ever reached, tracked live alongside peakNetworth. */
  peakScale: number;
  peakReputation: number;
}

export interface OpponentTrader {
  id: string;
  identity: TraderIdentity;
  archetype: ArchetypeName;
  fundName: string | null;
  originCollection: FoundingCollection | null;
  networth: number;
  capital: number;
  scale: number;
  /** Organic Growth ceiling -- a few opponents are mocked at/near this to make
   * the Organic/Inorganic split visible in the Actions target list, not just
   * on the player's own Dashboard. */
  tam: number;
  reputation: number;
  protected: boolean;
  lastActive: string;
}

export interface FundMember {
  identity: TraderIdentity;
  archetype: ArchetypeName;
  pedigree: FirmPedigreeName;
  networth: number;
  /** This member's own AUM (Utopia "land" equivalent), distinct from the Fund's pooled AUM. */
  scale: number;
  role: "Founder" | "Officer" | "Member";
  active: boolean;
}

/** One Quarter's entry in a Fund's Track Record (its own history, not a combat log). */
export interface FundTrackRecordEntry {
  quarter: number;
  leaderboardRank: number;
  aggregateNetworth: number;
}

export interface FundData {
  id: string;
  name: string;
  tag: string;
  memberCount: number;
  memberCap: number;
  aggregateNetworth: number;
  leaderboardRank: number;
  originCollection: FoundingCollection | null;
  joinPolicy: "Open until cap" | "Invite only";
  members: FundMember[];
  pooled: { capital: number; scale: number; alpha: number };
  /** Deterministic hue (0-360) for the Fund Letterhead placeholder banner gradient. */
  letterheadHue: number;
  trackRecord: FundTrackRecordEntry[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  category: string;
  reward: string;
}

export interface QuarterHistoryEntry {
  quarter: number;
  archetype: ArchetypeName;
  finalNetworth: number;
  rank: number;
  fundName: string;
  headline: string;
}

/** One past reallocation event, shown in Desk Allocation's Build History sub-tab. */
export interface ReallocationHistoryEntry {
  quarter: number;
  label: string;
  method: "Credit" | "Paid" | "Rushed";
  cost: number;
}

/** One entry in The Blotter (§2.17) -- a reverse-chronological activity feed. */
export interface BlotterEntry {
  id: string;
  timestamp: string;
  category: "Reallocation" | "Staffing" | "Consultants" | "Organic Growth" | "R&D" | "Verb Action" | "Fundraising";
  label: string;
}

/** Career Stats (§2.17) -- a trader-level lifetime record, mock baseline blended with live session totals. */
export interface CareerStatsBaseline {
  peakNetworth: number;
  peakScale: number;
  peakReputation: number;
  raidAttempts: number;
  raidWins: number;
  winsAgainstLargerOpponents: number;
  espionageAttempts: number;
  espionageSuccesses: number;
  marketMoveAttempts: number;
  marketMoveSuccesses: number;
}

/** One resource's net-change-over-time row on the P&L Statement's Recent Trends table. */
export interface TrendRow {
  resource: string;
  yesterday: number;
  thisMonth: number;
  lastMonth: number;
  /** Whether this row's values are a dollar figure (Capital, Overhead) vs. a plain count. */
  isMoney?: boolean;
}

export type DeskKey = keyof DeskAllocation;

export const DESK_KEY_TO_NAME: Record<DeskKey, DeskName> = {
  research: "Research",
  execution: "Execution",
  tradingFloor: "Trading Floor",
  compliance: "Compliance",
};
