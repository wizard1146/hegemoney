import { NextRequest, NextResponse } from "next/server";
import {
  runSimulation,
  DEFAULT_TRADERS,
  DEFAULT_ARCHETYPES,
  DEFAULT_TUNING,
  type TraderConfig,
  type Archetype,
  type ArchetypeLean,
  type TuningParams,
} from "@/lib/simulation";

export interface SimulateRequestBody {
  traders?: TraderConfig[];
  archetypes?: Partial<Record<Archetype, Partial<ArchetypeLean>>>;
  tuning?: Partial<TuningParams>;
}

export async function GET() {
  // Defaults, so the frontend (or any other caller) can fetch a starting
  // config to edit rather than hardcoding it client-side too.
  return NextResponse.json({
    traders: DEFAULT_TRADERS,
    archetypes: DEFAULT_ARCHETYPES,
    tuning: DEFAULT_TUNING,
  });
}

export async function POST(req: NextRequest) {
  let body: SimulateRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const traders = body.traders && body.traders.length > 0 ? body.traders : DEFAULT_TRADERS;

  try {
    const { results, history } = await runSimulation(traders, body.archetypes, body.tuning);
    return NextResponse.json({ results, history });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Simulation failed" },
      { status: 500 }
    );
  }
}
