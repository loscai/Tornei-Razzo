"use client";

import { useEffect, useRef, useState } from "react";
import { clampObsRefresh } from "@/lib/obs";
import {
  computeBracket,
  sanitizeAppData,
  type AppData,
  type StageId,
  type TournamentState,
} from "@/lib/tournament";

export interface ObsChanges {
  revision: number;
  tournamentChanged: boolean;
  unlockedStages: StageId[];
  updatedStages: StageId[];
  updatedGames: string[];
  justWonTournament: boolean;
}

const INITIAL_CHANGES: ObsChanges = {
  revision: 0,
  tournamentChanged: false,
  unlockedStages: [],
  updatedStages: [],
  updatedGames: [],
  justWonTournament: false,
};

function tournamentSignature(t: TournamentState): string {
  return JSON.stringify({
    id: t.id,
    number: t.number,
    rank: t.rank,
    mode: t.mode,
    teammates: t.teammates,
    results: t.results,
    updatedAt: t.updatedAt,
  });
}

function diffTournaments(prev: TournamentState, next: TournamentState, nextRevision: number): ObsChanges {
  if (prev.id !== next.id) {
    return {
      revision: nextRevision,
      tournamentChanged: true,
      unlockedStages: [],
      updatedStages: [],
      updatedGames: [],
      justWonTournament: false,
    };
  }

  const prevBracket = computeBracket(prev);
  const nextBracket = computeBracket(next);

  const unlockedStages: StageId[] = [];
  const updatedStages: StageId[] = [];
  const updatedGames: string[] = [];

  for (let i = 0; i < nextBracket.stages.length; i++) {
    const ns = nextBracket.stages[i];
    const ps = prevBracket.stages[i];
    if (!ps) continue;

    if (ps.status === "locked" && ns.status !== "locked") {
      unlockedStages.push(ns.def.id);
    }

    let stageDirty = ps.status !== ns.status || ps.wins !== ns.wins || ps.losses !== ns.losses;

    for (let g = 0; g < ns.games.length; g++) {
      const ng = ns.games[g];
      const pg = ps.games[g];
      const scoreChanged = pg?.score?.me !== ng.score?.me || pg?.score?.opp !== ng.score?.opp;
      const statusChanged = pg?.status !== ng.status;
      if (scoreChanged || (statusChanged && (ng.status === "won" || ng.status === "lost"))) {
        updatedGames.push(`${ns.def.id}:${ng.index}`);
        stageDirty = true;
      }
    }

    if (stageDirty) {
      updatedStages.push(ns.def.id);
    }
  }

  return {
    revision: nextRevision,
    tournamentChanged: false,
    unlockedStages,
    updatedStages,
    updatedGames,
    justWonTournament: !prevBracket.champion && nextBracket.champion,
  };
}

/**
 * Hook leggero in sola lettura per l'overlay OBS (/obs).
 * Interroga GET /api/state all'intervallo configurato (default 3s, clamp 2-60s),
 * mantiene l'ultimo stato valido in caso di errore e segnala le variazioni per le animazioni.
 */
export function useObsTournament(refreshSeconds: number) {
  const safeRefresh = clampObsRefresh(refreshSeconds);
  const [tournament, setTournament] = useState<TournamentState | null>(null);
  const [changes, setChanges] = useState<ObsChanges>(INITIAL_CHANGES);

  const prevTournamentRef = useRef<TournamentState | null>(null);
  const prevSigRef = useRef<string | null>(null);
  const revisionRef = useRef(0);

  useEffect(() => {
    let active = true;
    let clearTimer: ReturnType<typeof setTimeout> | null = null;
    let inflightController: AbortController | null = null;

    const load = async () => {
      inflightController?.abort();
      const controller = new AbortController();
      inflightController = controller;

      try {
        const res = await fetch("/api/state", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;

        const json: unknown = await res.json();
        if (!json || typeof json !== "object" || !("data" in json)) return;

        const rawData = (json as { data: unknown }).data;
        if (!rawData || typeof rawData !== "object") return;

        const maybeAppData = rawData as Partial<AppData>;
        if (!Array.isArray(maybeAppData.tournaments) || maybeAppData.tournaments.length === 0) {
          return;
        }

        const appData = sanitizeAppData(rawData);
        const next = appData.tournaments[0];
        if (!next || !active) return;

        const nextSig = tournamentSignature(next);
        if (prevSigRef.current === nextSig) return;

        const prev = prevTournamentRef.current;
        prevTournamentRef.current = next;
        prevSigRef.current = nextSig;

        setTournament(next);

        if (prev) {
          revisionRef.current += 1;
          const diff = diffTournaments(prev, next, revisionRef.current);
          setChanges(diff);

          if (clearTimer) clearTimeout(clearTimer);
          clearTimer = setTimeout(() => {
            if (!active) return;
            setChanges((curr) => ({
              ...curr,
              tournamentChanged: false,
              unlockedStages: [],
              updatedStages: [],
              updatedGames: [],
            }));
          }, 2200);
        }
      } catch {
        // Mantiene l'ultimo stato valido senza mostrare errori sopra la live
      }
    };

    void load();
    const intervalId = setInterval(() => {
      void load();
    }, safeRefresh * 1000);

    return () => {
      active = false;
      clearInterval(intervalId);
      inflightController?.abort();
      if (clearTimer) clearTimeout(clearTimer);
    };
  }, [safeRefresh]);

  return { tournament, changes };
}
