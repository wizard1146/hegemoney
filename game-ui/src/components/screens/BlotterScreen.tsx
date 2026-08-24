"use client";

import { useGameState } from "@/lib/gameState";
import { BLOTTER_HISTORY } from "@/lib/mockData";
import { PAGE_BLOTTER } from "@/lib/terminology";
import { Badge, BoxSection, SectionHeader } from "../ui";
import type { BlotterEntry } from "@/lib/types";

const CATEGORY_TONE: Record<BlotterEntry["category"], "locked" | "tbd" | "risk"> = {
  Reallocation: "tbd",
  Staffing: "locked",
  Consultants: "locked",
  "Organic Growth": "locked",
  "R&D": "tbd",
  "Verb Action": "risk",
  Fundraising: "locked",
};

export function BlotterScreen() {
  const { blotter } = useGameState();
  const entries = [...blotter, ...BLOTTER_HISTORY];

  return (
    <div id="blotter">
      <SectionHeader
        title={PAGE_BLOTTER}
        dek="A reverse-chronological log of every order placed this Trader has taken -- reallocations, Organic Growth, hires, raids -- real trading term (a trade blotter is the log of every action taken in a session)."
      />

      <BoxSection title="Activity" meta={`${entries.length} entries`}>
        {entries.length === 0 ? (
          <p className="text-sm text-text-dim m-0">No orders placed yet.</p>
        ) : (
          <ul className="flex flex-col gap-0 m-0 p-0 list-none">
            {entries.map((e) => (
              <li key={e.id} className="flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4 py-3 border-b border-border last:border-0">
                <span className="flex items-center gap-2.5 sm:contents">
                  <span className="font-mono text-[11px] text-text-faint sm:w-32 shrink-0 sm:pt-0.5">{e.timestamp}</span>
                  <Badge tone={CATEGORY_TONE[e.category]}>{e.category}</Badge>
                </span>
                <span className="text-sm text-text">{e.label}</span>
              </li>
            ))}
          </ul>
        )}
      </BoxSection>
    </div>
  );
}
