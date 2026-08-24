"use client";

import { useState } from "react";
import { RD_TRACK_BLURB, RESEARCH_EVEN_GAIN, RESEARCH_FOCUSED_GAIN, RESEARCH_INVEST_COST, useGameState } from "@/lib/gameState";
import { ACHIEVEMENTS, QUARTER_HISTORY } from "@/lib/mockData";
import { PAGE_RD, RD_TRACKS, RESOURCE_CAPITAL, type RDTrackName } from "@/lib/terminology";
import { formatMoney } from "@/lib/format";
import { Badge, BoxSection, Button, Label, Mono, ProgressBar, SectionHeader } from "../ui";

type Mode = "even" | "focused";

export function ProgressionScreen() {
  const { player, investResearch } = useGameState();
  const [mode, setMode] = useState<Mode>("even");
  const [focusTrack, setFocusTrack] = useState<RDTrackName>(RD_TRACKS[0]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const categories = Array.from(new Set(ACHIEVEMENTS.map((a) => a.category)));

  function invest() {
    const res = investResearch(mode, mode === "focused" ? focusTrack : undefined);
    setMessage({ ok: res.ok, text: res.message });
  }

  return (
    <div id="rd">
      <SectionHeader
        title={PAGE_RD}
        dek="Four research tracks, grouped from Utopia's ~17 individual science categories down to the four desks -- a quarter-scoped meter per track, plus a permanent Achievement layer underneath that accumulates across every Quarter you've played."
      />

      <BoxSection title={`${PAGE_RD} tracks`} meta={`Quarter ${player.quarter}`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
          {RD_TRACKS.map((track) => {
            const progress = player.researchTracks[track];
            return (
              <div key={track} className="rounded-md border border-border bg-ink-sunken px-4 py-3.5">
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="text-[15px]" style={{ fontFamily: "var(--font-display)" }}>{track}</span>
                  <Mono className="text-text">{progress}%</Mono>
                </div>
                <ProgressBar value={progress} height={6} />
                <p className="text-text-dim text-[12.5px] mt-2 mb-0">{RD_TRACK_BLURB[track]}</p>
              </div>
            );
          })}
        </div>

        <div className="border-t border-border pt-4">
          <Label>Invest research points</Label>
          <div className="flex items-center gap-4 mt-2.5 mb-3 flex-wrap">
            <label htmlFor="research-mode-even" className="flex items-center gap-1.5 text-sm text-text-dim cursor-pointer">
              <input id="research-mode-even" type="radio" checked={mode === "even"} onChange={() => setMode("even")} />
              Even split (+{RESEARCH_EVEN_GAIN}% each track)
            </label>
            <label htmlFor="research-mode-focused" className="flex items-center gap-1.5 text-sm text-text-dim cursor-pointer">
              <input
                id="research-mode-focused"
                type="radio"
                checked={mode === "focused"}
                onChange={() => setMode("focused")}
              />
              Focused (+{RESEARCH_FOCUSED_GAIN}% one track)
            </label>
            {mode === "focused" && (
              <>
                <label htmlFor="research-focus-track" className="sr-only">
                  Track to focus research on
                </label>
                <select
                  id="research-focus-track"
                  value={focusTrack}
                  onChange={(e) => setFocusTrack(e.target.value as RDTrackName)}
                  className="bg-ink-sunken border border-border rounded px-2 py-1.5 font-mono text-xs text-text"
                >
                  {RD_TRACKS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button id="invest-research-button" onClick={invest}>
              Invest — {formatMoney(RESEARCH_INVEST_COST)} {RESOURCE_CAPITAL}
            </Button>
            {message && <span className={`text-xs ${message.ok ? "text-gain" : "text-loss"}`}>{message.text}</span>}
          </div>
        </div>
      </BoxSection>

      <Label>Achievements</Label>
      <div className="mt-2.5 mb-8 flex flex-col gap-6">
        {categories.map((cat) => (
          <div key={cat}>
            <div className="font-mono text-[11px] tracking-[0.08em] uppercase text-text-faint mb-3">{cat}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS.filter((a) => a.category === cat).map((a) => (
                <div
                  key={a.id}
                  className={`rounded-md border px-4 py-3.5 ${a.unlocked ? "border-border bg-ink-raised" : "border-border bg-ink-sunken opacity-55"}`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <h4 className="text-[15px]" style={{ fontFamily: "var(--font-display)" }}>{a.name}</h4>
                    {a.unlocked ? <Badge tone="locked">Unlocked</Badge> : <Badge tone="tbd">Locked</Badge>}
                  </div>
                  <p className="text-text-dim text-[13px] m-0">{a.description}</p>
                  <p className="text-text-faint text-[11.5px] font-mono mt-1.5 mb-0">{a.reward}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Label>Quarter history</Label>
      <p className="text-text-dim text-[13.5px] mt-1.5 mb-4">
        Every past Quarter&apos;s account stays live and readable forever — this Trader&apos;s career, not just its current
        season.
      </p>
      <div className="flex flex-col gap-3">
        {QUARTER_HISTORY.map((q) => (
          <div key={q.quarter} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 rounded-md border border-border bg-ink-raised px-4 sm:px-5 py-3.5">
            <div className="font-mono text-text-faint text-sm sm:w-16 shrink-0">Q{q.quarter}</div>
            <div className="flex-1">
              <div className="text-sm">
                <span className="text-text">{q.archetype}</span>
                <span className="text-text-faint"> · {q.fundName}</span>
              </div>
              <div className="text-text-dim text-xs mt-0.5">{q.headline}</div>
            </div>
            <div className="sm:text-right shrink-0">
              <Mono className="text-text">{formatMoney(q.finalNetworth)}</Mono>
              <span className="text-text-faint text-xs font-mono sm:block sm:mt-0"> rank #{q.rank}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
