"use client";

import { useEffect, useState } from "react";
import type {
  Archetype,
  DeskAllocation,
  Policy,
  TraderConfig,
  TraderHistoryPoint,
  TraderResult,
  TuningParams,
} from "@/lib/simulation";
import { LineChart, type Series } from "@/components/LineChart";

const ARCHETYPES: Archetype[] = ["Quant", "Momentum", "Arbitrage", "Value", "Macro"];
const POLICIES: Policy[] = ["raider", "turtle", "balanced"];
const DESKS: (keyof DeskAllocation)[] = ["research", "execution", "trading_floor", "compliance"];

export default function Home() {
  const [traders, setTraders] = useState<TraderConfig[]>([]);
  const [tuning, setTuning] = useState<TuningParams | null>(null);
  const [results, setResults] = useState<TraderResult[] | null>(null);
  const [history, setHistory] = useState<Record<string, TraderHistoryPoint[]> | null>(null);
  const [metric, setMetric] = useState<"capital" | "aum">("capital");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/simulate")
      .then((r) => r.json())
      .then((data) => {
        setTraders(data.traders);
        setTuning(data.tuning);
      });
  }, []);

  function updateTrader(i: number, patch: Partial<TraderConfig>) {
    setTraders((prev) => prev.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));
  }

  function updateDesk(i: number, desk: keyof DeskAllocation, value: number) {
    setTraders((prev) =>
      prev.map((t, idx) => (idx === i ? { ...t, deskAlloc: { ...t.deskAlloc, [desk]: value } } : t))
    );
  }

  function deskSum(t: TraderConfig) {
    return DESKS.reduce((s, d) => s + (t.deskAlloc[d] ?? 0), 0);
  }

  function addTrader() {
    setTraders((prev) => [
      ...prev,
      {
        name: `Trader-${prev.length + 1}`,
        archetype: "Quant",
        policy: "balanced",
        deskAlloc: { research: 0.25, execution: 0.25, trading_floor: 0.25, compliance: 0.25 },
      },
    ]);
  }

  function removeTrader(i: number) {
    setTraders((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function runSimulation() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ traders, tuning }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Simulation failed");
      setResults(data.results);
      setHistory(data.history);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <header>
          <h1 className="text-2xl font-semibold">Hegemoney Balance Simulator</h1>
          <p className="text-neutral-400 text-sm mt-1">
            CONCEPT.md §2.11 — Desk Allocation &amp; Staffing. Provisional Quarter 1
            numbers, tuned by simulation rather than hand-picked. Edit traders below
            and re-run to test balance.
          </p>
        </header>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium">Traders</h2>
            <button
              onClick={addTrader}
              className="text-sm bg-neutral-800 hover:bg-neutral-700 px-3 py-1.5 rounded"
            >
              + Add trader
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-neutral-400 border-b border-neutral-800">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Archetype</th>
                  <th className="py-2 pr-3">Policy</th>
                  {DESKS.map((d) => (
                    <th key={d} className="py-2 pr-3">{d.replace("_", " ")}</th>
                  ))}
                  <th className="py-2 pr-3">Sum</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {traders.map((t, i) => {
                  const sum = deskSum(t);
                  const sumOff = Math.abs(sum - 1) > 0.001;
                  return (
                    <tr key={i} className="border-b border-neutral-900">
                      <td className="py-2 pr-3">
                        <input
                          className="bg-neutral-900 rounded px-2 py-1 w-36"
                          value={t.name}
                          onChange={(e) => updateTrader(i, { name: e.target.value })}
                        />
                      </td>
                      <td className="py-2 pr-3">
                        <select
                          className="bg-neutral-900 rounded px-2 py-1"
                          value={t.archetype}
                          onChange={(e) => updateTrader(i, { archetype: e.target.value as Archetype })}
                        >
                          {ARCHETYPES.map((a) => (
                            <option key={a} value={a}>{a}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 pr-3">
                        <select
                          className="bg-neutral-900 rounded px-2 py-1"
                          value={t.policy}
                          onChange={(e) => updateTrader(i, { policy: e.target.value as Policy })}
                        >
                          {POLICIES.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </td>
                      {DESKS.map((d) => (
                        <td key={d} className="py-2 pr-3">
                          <input
                            type="number"
                            step={0.05}
                            min={0}
                            max={1}
                            className="bg-neutral-900 rounded px-2 py-1 w-20"
                            value={t.deskAlloc[d] ?? 0}
                            onChange={(e) => updateDesk(i, d, parseFloat(e.target.value) || 0)}
                          />
                        </td>
                      ))}
                      <td className={`py-2 pr-3 ${sumOff ? "text-red-400" : "text-neutral-500"}`}>
                        {sum.toFixed(2)}
                      </td>
                      <td className="py-2 pr-3">
                        <button
                          onClick={() => removeTrader(i)}
                          className="text-neutral-500 hover:text-red-400 text-xs"
                        >
                          remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-neutral-500">
            Desk allocations should sum to 1.0 per trader (highlighted in red if not) — the sim doesn&apos;t normalize for you.
          </p>
        </section>

        {tuning && (
          <section className="space-y-3">
            <h2 className="text-lg font-medium">Tuning parameters</h2>
            <div className="grid grid-cols-4 gap-3 text-sm">
              {(Object.keys(tuning) as (keyof TuningParams)[]).map((key) => (
                <label key={key} className="flex flex-col gap-1">
                  <span className="text-neutral-400 text-xs">{key}</span>
                  <input
                    type="number"
                    className="bg-neutral-900 rounded px-2 py-1"
                    value={tuning[key]}
                    onChange={(e) =>
                      setTuning((prev) => (prev ? { ...prev, [key]: parseFloat(e.target.value) || 0 } : prev))
                    }
                  />
                </label>
              ))}
            </div>
          </section>
        )}

        <button
          onClick={runSimulation}
          disabled={loading}
          className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 rounded font-medium"
        >
          {loading ? "Running…" : "Run simulation"}
        </button>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        {history && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium">Progress over ticks</h2>
              <div className="flex gap-1 text-sm">
                {(["capital", "aum"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMetric(m)}
                    className={`px-3 py-1 rounded ${
                      metric === m ? "bg-emerald-600" : "bg-neutral-800 hover:bg-neutral-700"
                    }`}
                  >
                    {m === "capital" ? "Capital" : "AUM"}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-neutral-500">
              Averaged tick-by-tick across all {tuning?.trials ?? ""} trials — not a single run, so this
              is smoother than any one playthrough would look.
            </p>
            <LineChart
              yLabel={metric === "capital" ? "Capital" : "AUM"}
              series={Object.entries(history).map(
                ([name, points]): Series => ({
                  name,
                  points: points.map((p) => ({ x: p.tick, y: p[metric] })),
                })
              )}
            />
          </section>
        )}

        {results && (
          <section className="space-y-3">
            <h2 className="text-lg font-medium">Results</h2>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="text-left text-neutral-400 border-b border-neutral-800">
                  <th className="py-2 pr-3">Trader</th>
                  <th className="py-2 pr-3">Archetype</th>
                  <th className="py-2 pr-3">Policy</th>
                  <th className="py-2 pr-3">Avg final capital</th>
                  <th className="py-2 pr-3">Min</th>
                  <th className="py-2 pr-3">Max</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.name} className="border-b border-neutral-900">
                    <td className="py-2 pr-3">{r.name}</td>
                    <td className="py-2 pr-3">{r.archetype}</td>
                    <td className="py-2 pr-3">{r.policy}</td>
                    <td className="py-2 pr-3 font-mono">{r.avgFinalCapital}</td>
                    <td className="py-2 pr-3 font-mono text-neutral-500">{r.min}</td>
                    <td className="py-2 pr-3 font-mono text-neutral-500">{r.max}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </div>
  );
}
