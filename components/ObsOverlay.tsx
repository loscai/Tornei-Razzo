"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useObsTournament, type ObsChanges } from "@/hooks/useObsTournament";
import {
  ALIGN_FLEX_CLASSES,
  ALIGN_TRANSFORM_ORIGIN,
  parseObsConfig,
  type ObsConfig,
} from "@/lib/obs";
import {
  computeBracket,
  getRank,
  type BracketView,
  type StageId,
  type StageStatus,
  type StageView,
  type TournamentState,
} from "@/lib/tournament";
import Bracket from "./Bracket";
import RankLogo from "./RankLogo";
import { TrophyImage } from "./Trophy";

const NOOP = () => {};

/**
 * Widget overlay per OBS Studio (/obs).
 * Renderizza il torneo attivo su sfondo completamente trasparente in base ai query param.
 */
export default function ObsOverlay() {
  const searchParams = useSearchParams();
  const config = useMemo(() => parseObsConfig(searchParams), [searchParams]);

  const { tournament, changes } = useObsTournament(config.refresh);

  // Fallback classe .obs-mode su <html> per versioni CEF datate senza supporto :has()
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("obs-mode");
    return () => {
      root.classList.remove("obs-mode");
    };
  }, []);

  const bracket = useMemo(() => (tournament ? computeBracket(tournament) : null), [tournament]);

  // Celebrazione temporanea quando la Finale passa a vinta durante la diretta
  const [celebrating, setCelebrating] = useState(false);
  const [closingCelebration, setClosingCelebration] = useState(false);
  const celebratedRevisionRef = useRef<number>(0);

  useEffect(() => {
    if (!bracket?.champion) {
      setCelebrating(false);
      setClosingCelebration(false);
      return;
    }
    if (!config.trophy || !changes.justWonTournament) return;
    if (changes.revision === 0 || changes.revision === celebratedRevisionRef.current) return;

    celebratedRevisionRef.current = changes.revision;
    setClosingCelebration(false);
    setCelebrating(true);

    const fadeTimer = setTimeout(() => setClosingCelebration(true), 5900);
    const hideTimer = setTimeout(() => {
      setCelebrating(false);
      setClosingCelebration(false);
    }, 6400);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [bracket?.champion, changes.justWonTournament, changes.revision, config.trophy]);

  // Nessun flash/spinner iniziale finché il primo fetch non restituisce un torneo valido
  if (!tournament || !bracket) {
    return null;
  }

  return (
    <div
      className={`pointer-events-none fixed inset-0 flex overflow-hidden p-6 select-none ${
        ALIGN_FLEX_CLASSES[config.align]
      }`}
    >
      <div
        key={changes.tournamentChanged ? tournament.id : "obs-widget"}
        style={{
          transform: config.scale !== 1 ? `scale(${config.scale})` : undefined,
          transformOrigin: ALIGN_TRANSFORM_ORIGIN[config.align],
        }}
        className={`max-w-full ${changes.tournamentChanged ? "animate-pop-in" : "animate-fade-in"}`}
      >
        {config.layout === "bar" && (
          <ObsBarLayout
            tournament={tournament}
            bracket={bracket}
            config={config}
            changes={changes}
          />
        )}
        {config.layout === "bracket" && (
          <ObsBracketLayout
            tournament={tournament}
            bracket={bracket}
            config={config}
            changes={changes}
          />
        )}
        {config.layout === "card" && (
          <ObsCardLayout
            tournament={tournament}
            bracket={bracket}
            config={config}
            changes={changes}
          />
        )}
      </div>

      {/* Celebrazione non bloccante a scomparsa automatica alla vittoria della Finale */}
      {celebrating && (
        <ObsTrophyBurst
          tournamentNumber={tournament.number}
          mode={tournament.mode}
          closing={closingCelebration}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout 1: BAR (HUD compatto da gameplay)                                   */
/* -------------------------------------------------------------------------- */

function ObsBarLayout({
  tournament,
  bracket,
  config,
  changes,
}: {
  tournament: TournamentState;
  bracket: BracketView;
  config: ObsConfig;
  changes: ObsChanges;
}) {
  const rank = getRank(tournament.rank);
  const unlockedSet = useMemo(() => new Set(changes.unlockedStages), [changes.unlockedStages]);
  const updatedSet = useMemo(() => new Set(changes.updatedStages), [changes.updatedStages]);

  const frameStyle = bracket.champion
    ? "border-amber-400/55 shadow-[0_10px_36px_rgba(0,0,0,0.8),0_0_24px_rgba(251,191,36,0.22)]"
    : bracket.eliminatedAt
      ? "border-razzo-loss/45 shadow-[0_10px_36px_rgba(0,0,0,0.8)]"
      : "border-razzo-cyan/35 shadow-[0_10px_36px_rgba(0,0,0,0.8),0_0_22px_rgba(34,211,238,0.14)]";

  const showMates = config.mates && tournament.teammates.length > 0;

  return (
    <div
      className={`relative flex items-center gap-3.5 overflow-hidden rounded-2xl border bg-razzo-panel/92 px-4 py-2.5 backdrop-blur-md ${frameStyle}`}
    >
      {/* Linea neon superiore */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
          bracket.champion
            ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-razzo-orange"
            : bracket.eliminatedAt
              ? "bg-gradient-to-r from-razzo-loss/80 to-rose-400/40"
              : "bg-gradient-to-r from-razzo-cyan via-sky-400 to-razzo-orange"
        }`}
      />

      {/* Identità torneo: RankLogo, #N, modalità e mate */}
      <div className="flex shrink-0 items-center gap-3">
        <RankLogo rank={tournament.rank} className="h-10 w-10" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-black tracking-wider text-white uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              Torneo #{tournament.number}
            </span>
            <span className="rounded border border-cyan-400/35 bg-cyan-400/15 px-1.5 py-0.5 font-display text-[10px] font-bold tracking-wide text-cyan-200">
              {tournament.mode}
            </span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] leading-tight">
            <span className="font-semibold" style={{ color: rank.color }}>
              {rank.label}
            </span>
            {showMates && (
              <span className="max-w-[200px] truncate text-slate-300">
                · <span className="font-semibold text-cyan-300">{tournament.teammates.map((m) => `@${m}`).join(", ")}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="h-8 w-px shrink-0 bg-white/15" />

      {/* 5 stage compatti */}
      <div className="flex items-center">
        {bracket.stages.map((stage, i) => (
          <Fragment key={stage.def.id}>
            {i > 0 && <BarConnector from={bracket.stages[i - 1].status} />}
            <BarStagePill
              stage={stage}
              justUnlocked={unlockedSet.has(stage.def.id)}
              justUpdated={updatedSet.has(stage.def.id)}
            />
          </Fragment>
        ))}
      </div>

      {/* Badge esito finale */}
      {(bracket.champion || bracket.eliminatedAt) && (
        <>
          <div className="h-8 w-px shrink-0 bg-white/15" />
          {bracket.champion ? (
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-400/15 px-3 py-1.5 font-display text-xs font-black tracking-wider text-amber-300 uppercase shadow-[0_0_16px_rgba(251,191,36,0.22)]">
              {config.trophy && <span aria-hidden>🏆</span>}
              <span>Campioni</span>
            </div>
          ) : (
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-razzo-loss/50 bg-razzo-loss/15 px-3 py-1.5 font-display text-xs font-bold tracking-wider text-razzo-loss uppercase">
              <span>Eliminati</span>
              <span className="text-rose-200/80">· {bracket.eliminatedAt!.short}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function BarConnector({ from }: { from: StageStatus }) {
  return (
    <div
      className={`h-0.5 w-2.5 shrink-0 transition-colors duration-500 ${
        from === "won" ? "bg-razzo-win/80" : from === "lost" ? "bg-razzo-loss/50" : "bg-white/15"
      }`}
      aria-hidden
    />
  );
}

function BarStagePill({
  stage,
  justUnlocked,
  justUpdated,
}: {
  stage: StageView;
  justUnlocked: boolean;
  justUpdated: boolean;
}) {
  const { def, status, wins, losses, games } = stage;
  const isBo3 = def.format === "bo3";

  const pillCls: Record<StageStatus, string> = {
    locked: "border-white/10 bg-black/40 text-slate-500 opacity-65",
    active: "border-razzo-cyan/75 bg-razzo-cyan/15 text-white animate-glow",
    won: "border-razzo-win/50 bg-razzo-win/15 text-razzo-win",
    lost: "border-razzo-loss/50 bg-razzo-loss/15 text-razzo-loss",
  };

  const scoreSignature = isBo3
    ? `${wins}-${losses}:${games.map((g) => (g.score ? `${g.score.me}-${g.score.opp}` : g.status)).join(",")}`
    : games[0]?.score
      ? `${games[0].score.me}-${games[0].score.opp}`
      : status;

  return (
    <div
      className={`flex shrink-0 flex-col justify-center rounded-xl border px-2.5 py-1.5 transition-all duration-300 ${
        isBo3 ? "min-w-[92px]" : "min-w-[60px]"
      } ${pillCls[status]} ${justUnlocked ? "animate-unlock" : ""} ${
        justUpdated ? "ring-1 ring-white/40" : ""
      }`}
    >
      {/* Riga superiore: sigla stage + stato / serie Bo3 */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`font-display text-[10px] font-bold tracking-widest uppercase ${
            status === "active"
              ? "text-razzo-cyan"
              : status === "won"
                ? "text-razzo-win"
                : status === "lost"
                  ? "text-razzo-loss"
                  : "text-slate-500"
          }`}
        >
          {def.short}
        </span>

        {status === "active" && (
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-razzo-cyan opacity-80" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-razzo-cyan" />
          </span>
        )}
        {status === "won" && !isBo3 && (
          <span className="font-display text-[9px] font-black text-razzo-win">W</span>
        )}
        {status === "lost" && !isBo3 && (
          <span className="font-display text-[9px] font-black text-razzo-loss">L</span>
        )}
        {isBo3 && status !== "locked" && (
          <span
            key={`series-${scoreSignature}`}
            className={`font-display text-[11px] font-black tabular-nums ${
              justUpdated ? "animate-pop-in" : ""
            } ${
              status === "won"
                ? "text-razzo-win"
                : status === "lost"
                  ? "text-razzo-loss"
                  : "text-white"
            }`}
          >
            {wins}-{losses}
          </span>
        )}
      </div>

      {/* Riga inferiore: punteggio partita / singole partite Bo3 */}
      <div
        key={`detail-${scoreSignature}`}
        className={`mt-0.5 flex items-center justify-center ${justUpdated ? "animate-pop-in" : ""}`}
      >
        {status === "locked" ? (
          <span className="font-display text-[11px] font-bold text-slate-600">—</span>
        ) : !isBo3 ? (
          games[0]?.score ? (
            <span className="font-display text-xs font-black tracking-tight tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              <span className={status === "won" ? "text-razzo-win" : "text-slate-200"}>{games[0].score.me}</span>
              <span className="mx-0.5 text-slate-500">-</span>
              <span className={status === "lost" ? "text-razzo-loss" : "text-slate-200"}>{games[0].score.opp}</span>
            </span>
          ) : (
            <span className="font-display text-[10px] font-bold tracking-wider text-razzo-cyan uppercase">
              LIVE
            </span>
          )
        ) : (
          <div className="flex items-center gap-1.5 text-[10px] font-bold tabular-nums">
            {games
              .filter((g) => g.status !== "skipped")
              .map((g) =>
                g.score ? (
                  <span
                    key={g.index}
                    className={
                      g.status === "won"
                        ? "text-emerald-300"
                        : "text-rose-300"
                    }
                  >
                    {g.score.me}-{g.score.opp}
                  </span>
                ) : (
                  <span
                    key={g.index}
                    className={`h-1.5 w-1.5 rounded-full ${
                      g.status === "playable" ? "bg-razzo-cyan" : "bg-white/20"
                    }`}
                  />
                )
              )}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout 2: BRACKET (Tabellone completo)                                     */
/* -------------------------------------------------------------------------- */

function ObsBracketLayout({
  tournament,
  bracket,
  config,
  changes,
}: {
  tournament: TournamentState;
  bracket: BracketView;
  config: ObsConfig;
  changes: ObsChanges;
}) {
  const rank = getRank(tournament.rank);
  const updatedGamesSet = useMemo(() => new Set(changes.updatedGames), [changes.updatedGames]);
  const showMates = config.mates && tournament.teammates.length > 0;

  const borderTone = bracket.champion
    ? "border-amber-400/45 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_32px_rgba(251,191,36,0.18)]"
    : bracket.eliminatedAt
      ? "border-razzo-loss/35 shadow-[0_20px_60px_rgba(0,0,0,0.85)]"
      : "border-razzo-cyan/30 shadow-[0_20px_60px_rgba(0,0,0,0.85),0_0_28px_rgba(34,211,238,0.12)]";

  return (
    <div
      className={`w-[min(1152px,calc(100vw-3rem))] rounded-3xl border bg-razzo-bg/90 p-5 backdrop-blur-md ${borderTone}`}
    >
      {/* Header riepilogativo del tabellone */}
      <div className="mb-4 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <RankLogo rank={tournament.rank} className="h-12 w-12" />
          <div className="min-w-0">
            <p className="text-[10px] font-semibold tracking-[0.3em] text-razzo-cyan uppercase">
              Tornei Lega del Razzo
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-black tracking-wider text-white uppercase">
                Torneo #{tournament.number}
              </h2>
              <span
                className="rounded-full border px-2.5 py-0.5 font-display text-[11px] font-bold uppercase"
                style={{
                  borderColor: `${rank.color}80`,
                  color: rank.color,
                  background: `${rank.color}18`,
                }}
              >
                {rank.label}
              </span>
              <span className="rounded-md border border-cyan-400/35 bg-cyan-400/10 px-2 py-0.5 font-display text-[11px] font-bold text-cyan-200">
                {tournament.mode}
              </span>
              {showMates && (
                <span className="truncate text-xs text-slate-300">
                  Mate:{" "}
                  <span className="font-semibold text-cyan-300">
                    {tournament.teammates.map((m) => `@${m}`).join(", ")}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Stato sintetico */}
        <div className="shrink-0">
          {bracket.champion ? (
            <div className="flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-400/15 px-4 py-1.5 font-display text-xs font-black tracking-widest text-amber-300 uppercase">
              {config.trophy && <span aria-hidden>🏆</span>}
              <span>Campioni del torneo!</span>
            </div>
          ) : bracket.eliminatedAt ? (
            <div className="rounded-full border border-razzo-loss/45 bg-razzo-loss/15 px-4 py-1.5 font-display text-xs font-bold tracking-wider text-razzo-loss uppercase">
              Eliminati · {bracket.eliminatedAt.label}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-full border border-razzo-cyan/45 bg-razzo-cyan/10 px-4 py-1.5 text-xs font-bold text-razzo-cyan">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-razzo-cyan opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-razzo-cyan" />
              </span>
              <span className="font-display tracking-wider uppercase">
                {bracket.current ? bracket.current.label : "In corso"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tabellone orizzontale in sola lettura */}
      <Bracket
        bracket={bracket}
        isAdmin={false}
        onSlotClick={NOOP}
        horizontal
        updatedGames={updatedGamesSet}
      />

      {/* Banner compatto trofeo integrato a fine tabellone */}
      {bracket.champion && config.trophy && (
        <div className="mt-4 flex animate-pop-in items-center justify-center gap-3 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-400/10 via-amber-400/20 to-amber-400/10 px-4 py-2.5">
          <div className="h-9 w-9 shrink-0 animate-float">
            <TrophyImage className="h-full w-full" />
          </div>
          <span className="font-display text-sm font-black tracking-[0.25em] uppercase">
            <span className="text-shine">Campioni del Torneo #{tournament.number}!</span>
          </span>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout 3: CARD (Widget minimale d'angolo)                                  */
/* -------------------------------------------------------------------------- */

function ObsCardLayout({
  tournament,
  bracket,
  config,
  changes,
}: {
  tournament: TournamentState;
  bracket: BracketView;
  config: ObsConfig;
  changes: ObsChanges;
}) {
  const rank = getRank(tournament.rank);
  const showMates = config.mates && tournament.teammates.length > 0;

  const focusStage: StageView = useMemo(() => {
    if (bracket.current) {
      return bracket.stages.find((s) => s.def.id === bracket.current!.id) ?? bracket.stages[0];
    }
    if (bracket.eliminatedAt) {
      return bracket.stages.find((s) => s.def.id === bracket.eliminatedAt!.id) ?? bracket.stages[0];
    }
    if (bracket.champion) {
      return bracket.stages[bracket.stages.length - 1];
    }
    return bracket.stages[0];
  }, [bracket]);

  const isFocusUpdated = changes.updatedStages.includes(focusStage.def.id);
  const isFocusUnlocked = changes.unlockedStages.includes(focusStage.def.id);
  const isBo3 = focusStage.def.format === "bo3";
  const singleGameScore = focusStage.games[0]?.score ?? null;

  const frameStyle = bracket.champion
    ? "border-amber-400/55 shadow-[0_12px_36px_rgba(0,0,0,0.8),0_0_24px_rgba(251,191,36,0.2)]"
    : bracket.eliminatedAt
      ? "border-razzo-loss/45 shadow-[0_12px_36px_rgba(0,0,0,0.8)]"
      : "border-razzo-cyan/35 shadow-[0_12px_36px_rgba(0,0,0,0.8),0_0_20px_rgba(34,211,238,0.14)]";

  const focusStatusLabel = bracket.champion
    ? config.trophy
      ? "🏆 Campioni"
      : "Campioni"
    : focusStage.status === "lost"
      ? "Eliminati"
      : focusStage.status === "won"
        ? "Superato"
        : "In corso";

  const focusStatusCls = bracket.champion
    ? "border-amber-400/50 bg-amber-400/15 text-amber-300"
    : focusStage.status === "lost"
      ? "border-razzo-loss/50 bg-razzo-loss/15 text-razzo-loss"
      : focusStage.status === "won"
        ? "border-razzo-win/50 bg-razzo-win/15 text-razzo-win"
        : "border-razzo-cyan/50 bg-razzo-cyan/15 text-razzo-cyan";

  const scoreKey = isBo3
    ? `${focusStage.wins}-${focusStage.losses}-${focusStage.games
        .map((g) => (g.score ? `${g.score.me}-${g.score.opp}` : g.status))
        .join(",")}`
    : singleGameScore
      ? `${singleGameScore.me}-${singleGameScore.opp}`
      : focusStage.status;

  return (
    <div
      className={`relative w-[320px] overflow-hidden rounded-2xl border bg-razzo-panel/94 p-4 backdrop-blur-md ${frameStyle}`}
    >
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
          bracket.champion
            ? "bg-gradient-to-r from-amber-300 via-yellow-400 to-razzo-orange"
            : bracket.eliminatedAt
              ? "bg-gradient-to-r from-razzo-loss/80 to-rose-400/40"
              : "bg-gradient-to-r from-razzo-cyan via-sky-400 to-razzo-orange"
        }`}
      />

      {/* Intestazione: Rank + Modalità + Mate */}
      <div className="flex items-center gap-3">
        <RankLogo rank={tournament.rank} className="h-11 w-11" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-black tracking-wider text-white uppercase">
              Torneo #{tournament.number}
            </span>
            <span className="text-[11px] font-bold" style={{ color: rank.color }}>
              {rank.label}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="rounded border border-cyan-400/35 bg-cyan-400/15 px-1.5 py-0.5 font-display text-[10px] font-bold text-cyan-200">
              {tournament.mode}
            </span>
            {showMates && (
              <span className="truncate text-[11px] font-semibold text-cyan-300">
                {tournament.teammates.map((m) => `@${m}`).join(", ")}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Box stage corrente / finale */}
      <div
        className={`mt-3 rounded-xl border border-white/10 bg-black/45 p-3 ${
          isFocusUnlocked ? "animate-unlock" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-xs font-bold tracking-wider text-white uppercase">
              {focusStage.def.label}
            </span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-slate-300 uppercase">
              {isBo3 ? "Bo3" : "Bo1"}
            </span>
          </div>
          <span
            className={`rounded-full border px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase ${focusStatusCls}`}
          >
            {focusStatusLabel}
          </span>
        </div>

        <div
          key={`${focusStage.def.id}-${scoreKey}`}
          className={`mt-2.5 ${isFocusUpdated ? "animate-pop-in" : ""}`}
        >
          {!isBo3 ? (
            singleGameScore ? (
              <div className="flex items-center justify-center gap-3">
                <span className="text-xs font-semibold text-slate-300">Tu</span>
                <span className="font-display text-2xl font-black tabular-nums">
                  <span
                    className={
                      singleGameScore.me > singleGameScore.opp ? "text-razzo-win" : "text-slate-200"
                    }
                  >
                    {singleGameScore.me}
                  </span>
                  <span className="mx-1.5 text-slate-600">-</span>
                  <span
                    className={
                      singleGameScore.opp > singleGameScore.me ? "text-razzo-loss" : "text-slate-200"
                    }
                  >
                    {singleGameScore.opp}
                  </span>
                </span>
                <span className="text-xs font-semibold text-slate-400">Avv</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 py-1">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-razzo-cyan opacity-80" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-razzo-cyan" />
                </span>
                <span className="font-display text-xs font-bold tracking-wider text-razzo-cyan uppercase">
                  Partita in corso
                </span>
              </div>
            )
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-3">
                <span className="text-xs font-semibold text-slate-300">Serie</span>
                <span className="font-display text-2xl font-black tabular-nums">
                  <span className="text-razzo-win">{focusStage.wins}</span>
                  <span className="mx-1.5 text-slate-600">-</span>
                  <span className="text-razzo-loss">{focusStage.losses}</span>
                </span>
              </div>
              <div className="flex items-center justify-center gap-1.5">
                {focusStage.games
                  .filter((g) => g.status !== "skipped")
                  .map((g) => (
                    <span
                      key={g.index}
                      className={`rounded-md border px-2 py-0.5 font-display text-[10px] font-bold tabular-nums ${
                        g.status === "won"
                          ? "border-razzo-win/40 bg-razzo-win/15 text-razzo-win"
                          : g.status === "lost"
                            ? "border-razzo-loss/40 bg-razzo-loss/15 text-razzo-loss"
                            : g.status === "playable"
                              ? "border-razzo-cyan/50 bg-razzo-cyan/10 text-razzo-cyan"
                              : "border-white/10 bg-white/5 text-slate-500"
                      }`}
                    >
                      {g.score
                        ? `${g.score.me}-${g.score.opp}`
                        : g.status === "playable"
                          ? `G${g.index + 1} · LIVE`
                          : `G${g.index + 1}`}
                    </span>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Indicatore di avanzamento a 5 tacche */}
      <div className="mt-3 grid grid-cols-5 gap-1.5">
        {bracket.stages.map((s) => {
          const barCls =
            s.status === "won"
              ? "bg-razzo-win shadow-[0_0_8px_rgb(52_211_153/0.45)]"
              : s.status === "lost"
                ? "bg-razzo-loss"
                : s.status === "active"
                  ? "bg-razzo-cyan animate-glow"
                  : "bg-white/15";

          const txtCls =
            s.status === "won"
              ? "text-razzo-win"
              : s.status === "lost"
                ? "text-razzo-loss"
                : s.status === "active"
                  ? "text-razzo-cyan"
                  : "text-slate-500";

          return (
            <div key={s.def.id} className="flex flex-col items-center gap-1">
              <span className={`h-1.5 w-full rounded-full transition-all duration-500 ${barCls}`} />
              <span className={`font-display text-[9px] font-bold tracking-wider uppercase ${txtCls}`}>
                {s.def.short}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Celebrazione non bloccante per la vittoria della Finale                    */
/* -------------------------------------------------------------------------- */

function ObsTrophyBurst({
  tournamentNumber,
  mode,
  closing,
}: {
  tournamentNumber: number;
  mode: string;
  closing: boolean;
}) {
  return (
    <div
      className={`pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-6 ${
        closing ? "animate-fade-out" : "animate-fade-in"
      }`}
      aria-live="polite"
    >
      <div
        className={`relative flex flex-col items-center rounded-3xl border border-amber-400/50 bg-razzo-panel/92 px-8 py-6 text-center backdrop-blur-md shadow-[0_0_70px_rgba(251,191,36,0.3)] ${
          closing ? "animate-pop-out" : "animate-pop-in"
        }`}
      >
        <div className="pointer-events-none absolute -top-12 h-36 w-36 rounded-full bg-amber-400/25 blur-3xl" />
        <div className="relative h-28 w-28 animate-trophy">
          <div className="h-full w-full animate-float">
            <TrophyImage className="h-full w-full" />
          </div>
        </div>
        <p className="relative mt-3 text-[10px] font-semibold tracking-[0.35em] text-amber-300 uppercase">
          Tornei Lega del Razzo
        </p>
        <h2 className="relative mt-1 font-display text-3xl font-black tracking-wider uppercase">
          <span className="text-shine">Campioni!</span>
        </h2>
        <p className="relative mt-1 text-xs font-medium text-slate-300">
          Torneo #{tournamentNumber} · {mode}
        </p>
      </div>
    </div>
  );
}
