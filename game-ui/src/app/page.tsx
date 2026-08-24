"use client";

import { useState } from "react";
import { AppShell, type ViewId } from "@/components/AppShell";
import { GameStateProvider } from "@/lib/gameState";
import { DashboardScreen } from "@/components/screens/DashboardScreen";
import { DeskAllocationScreen } from "@/components/screens/DeskAllocationScreen";
import { StaffingScreen } from "@/components/screens/StaffingScreen";
import { FundraisingScreen } from "@/components/screens/FundraisingScreen";
import { ActionsScreen } from "@/components/screens/ActionsScreen";
import { FundScreen } from "@/components/screens/FundScreen";
import { LeaderboardScreen } from "@/components/screens/LeaderboardScreen";
import { ProgressionScreen } from "@/components/screens/ProgressionScreen";
import { PnlScreen } from "@/components/screens/PnlScreen";
import { BlotterScreen } from "@/components/screens/BlotterScreen";

function Screen({ view }: { view: ViewId }) {
  switch (view) {
    case "dashboard":
      return <DashboardScreen />;
    case "desks":
      return <DeskAllocationScreen />;
    case "staffing":
      return <StaffingScreen />;
    case "fundraising":
      return <FundraisingScreen />;
    case "actions":
      return <ActionsScreen />;
    case "fund":
      return <FundScreen />;
    case "leaderboard":
      return <LeaderboardScreen />;
    case "progression":
      return <ProgressionScreen />;
    case "pnl":
      return <PnlScreen />;
    case "blotter":
      return <BlotterScreen />;
    default:
      return null;
  }
}

export default function Home() {
  const [view, setView] = useState<ViewId>("dashboard");

  return (
    <GameStateProvider>
      <AppShell active={view} onNavigate={setView}>
        <Screen view={view} />
      </AppShell>
    </GameStateProvider>
  );
}
