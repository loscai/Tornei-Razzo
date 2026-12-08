"use client";

import { Fragment } from "react";
import type { BracketView, StageId, StageStatus } from "@/lib/tournament";
import StageCard from "./StageCard";

interface BracketProps {
  bracket: BracketView;
  isAdmin: boolean;
  onSlotClick: (stage: StageId, gameIndex: number) => void;
  horizontal?: boolean;
  updatedGames?: ReadonlySet<string>;
}

/** Tabellone: verticale su smartphone, orizzontale su desktop (o sempre orizzontale con horizontal=true). */
export default function Bracket({
  bracket,
  isAdmin,
  onSlotClick,
  horizontal = false,
  updatedGames,
}: BracketProps) {
  return (
    <div className={`flex ${horizontal ? "flex-row items-center" : "flex-col items-stretch lg:flex-row lg:items-center"}`}>
      {bracket.stages.map((stage, i) => (
        <Fragment key={stage.def.id}>
          {i > 0 && <Connector from={bracket.stages[i - 1].status} horizontal={horizontal} />}
          <div className={horizontal ? "min-w-0 flex-1" : "w-full lg:min-w-0 lg:flex-1"}>
            <StageCard
              stage={stage}
              isAdmin={isAdmin}
              onSlotClick={(g) => onSlotClick(stage.def.id, g)}
              updatedGames={updatedGames}
            />
          </div>
        </Fragment>
      ))}
    </div>
  );
}

/** Linea di collegamento tra stage: si illumina quando lo stage precedente è superato. */
function Connector({ from, horizontal = false }: { from: StageStatus; horizontal?: boolean }) {
  const won = from === "won";
  const lost = from === "lost";

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center ${
        horizontal ? "px-0.5 py-0" : "py-1 lg:px-1 lg:py-0"
      }`}
      aria-hidden
    >
      <div
        className={`rounded-full transition-all duration-700 ${
          horizontal ? "h-0.5 w-4" : "h-6 w-0.5 lg:h-0.5 lg:w-6"
        } ${
          won
            ? `${
                horizontal ? "bg-gradient-to-r" : "bg-gradient-to-b lg:bg-gradient-to-r"
              } from-razzo-win to-razzo-cyan shadow-[0_0_10px_rgb(34_211_238/0.8)]`
            : lost
              ? "bg-razzo-loss/40"
              : "bg-white/10"
        }`}
      />
      {lost && (
        <span className="absolute flex h-5 w-5 items-center justify-center rounded-full border border-razzo-loss/60 bg-razzo-bg text-[10px] font-black text-razzo-loss">
          ✕
        </span>
      )}
    </div>
  );
}
