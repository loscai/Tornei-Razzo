"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { datetimeInputToTimestamp, timestampToDatetimeInput } from "@/lib/format";
import { RANKS, getRank, type RankId, type TournamentPatch, type TournamentState } from "@/lib/tournament";
import RankLogo from "./RankLogo";
import Modal from "./ui/Modal";

interface EditTournamentModalProps {
  open: boolean;
  onClose: () => void;
  tournament: TournamentState;
  /** Se true, indica che il torneo fa parte dello storico (o è già concluso) */
  isPast?: boolean;
  allModes: string[];
  allMates: string[];
  onAddCustomMode: (mode: string) => void;
  onSave: (patch: TournamentPatch) => void;
}

export default function EditTournamentModal({
  open,
  onClose,
  tournament,
  isPast = false,
  allModes,
  allMates,
  onAddCustomMode,
  onSave,
}: EditTournamentModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Modifica Torneo #${tournament.number}`}
      subtitle={
        isPast
          ? "Aggiorna i compagni di squadra (mate), la modalità, il rank o la data/ora di questo torneo concluso."
          : "Aggiorna la data/ora, il rank, la modalità o i compagni di squadra di questo torneo."
      }
    >
      <EditTournamentForm
        key={`${tournament.id}-${tournament.updatedAt}`}
        open={open}
        tournament={tournament}
        allModes={allModes}
        allMates={allMates}
        onAddCustomMode={onAddCustomMode}
        onSave={onSave}
        onClose={onClose}
      />
    </Modal>
  );
}

function EditTournamentForm({
  open,
  tournament,
  allModes,
  allMates,
  onAddCustomMode,
  onSave,
  onClose,
}: {
  open: boolean;
  tournament: TournamentState;
  allModes: string[];
  allMates: string[];
  onAddCustomMode: (mode: string) => void;
  onSave: (patch: TournamentPatch) => void;
  onClose: () => void;
}) {
  const baseTimestamp =
    tournament.createdAt > 0
      ? tournament.createdAt
      : tournament.updatedAt > 0
        ? tournament.updatedAt
        : Date.now();

  const initialDatetimeStr = useMemo(
    () => timestampToDatetimeInput(baseTimestamp),
    [baseTimestamp]
  );

  const [rank, setRank] = useState<RankId>(tournament.rank);
  const [mode, setMode] = useState<string>(tournament.mode || "2v2 Soccar");
  const [datetimeStr, setDatetimeStr] = useState<string>(initialDatetimeStr);
  const [teammates, setTeammates] = useState<string[]>(() => [...(tournament.teammates ?? [])]);
  const [mateInput, setMateInput] = useState("");

  const [addingMode, setAddingMode] = useState(false);
  const [newModeName, setNewModeName] = useState("");
  const mateInputRef = useRef<HTMLInputElement>(null);

  // Sincronizza sempre tutti i campi con i dati reali del torneo selezionato all'apertura o al cambio torneo
  useEffect(() => {
    if (!open) return;
    const ts =
      tournament.createdAt > 0
        ? tournament.createdAt
        : tournament.updatedAt > 0
          ? tournament.updatedAt
          : Date.now();
    setRank(tournament.rank);
    setMode(tournament.mode || "2v2 Soccar");
    setDatetimeStr(timestampToDatetimeInput(ts));
    setTeammates([...(tournament.teammates ?? [])]);
    setMateInput("");
    setAddingMode(false);
    setNewModeName("");
  }, [
    open,
    tournament.id,
    tournament.rank,
    tournament.mode,
    tournament.createdAt,
    tournament.updatedAt,
    tournament.teammates,
  ]);

  const selectedRank = getRank(rank);

  const modeOptions = useMemo(() => {
    if (mode && !allModes.includes(mode)) {
      return [mode, ...allModes];
    }
    return allModes;
  }, [allModes, mode]);

  const mateSuggestions = useMemo(() => {
    const selectedSet = new Set(teammates.map((m) => m.toLowerCase()));
    const q = mateInput.trim().toLowerCase();
    return allMates
      .filter((m) => !selectedSet.has(m.toLowerCase()))
      .filter((m) => !q || m.toLowerCase().includes(q));
  }, [allMates, teammates, mateInput]);

  const addMate = (name: string) => {
    const clean = name.trim().replace(/^@+/, "");
    if (!clean) return;
    if (teammates.some((m) => m.toLowerCase() === clean.toLowerCase())) {
      setMateInput("");
      return;
    }
    setTeammates([...teammates, clean]);
    setMateInput("");
  };

  const removeMate = (index: number) => {
    setTeammates(teammates.filter((_, i) => i !== index));
  };

  const editMateChip = (index: number) => {
    const target = teammates[index];
    if (!target) return;
    setTeammates(teammates.filter((_, i) => i !== index));
    setMateInput(target);
    setTimeout(() => mateInputRef.current?.focus(), 0);
  };

  const handleCreateMode = () => {
    const clean = newModeName.trim();
    if (!clean) return;
    onAddCustomMode(clean);
    setMode(clean);
    setNewModeName("");
    setAddingMode(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    // Se l'utente stava creando una nuova modalità ma ha premuto direttamente "Salva Modifiche"
    let finalMode = mode;
    if (addingMode && newModeName.trim()) {
      finalMode = newModeName.trim();
      onAddCustomMode(finalMode);
    }

    // Se l'utente ha digitato un mate nel campo di testo senza premere Invio / "+ Aggiungi", lo include comunque
    let finalTeammates = [...teammates];
    const pendingMate = mateInput.trim().replace(/^@+/, "");
    if (pendingMate && !finalTeammates.some((m) => m.toLowerCase() === pendingMate.toLowerCase())) {
      finalTeammates = [...finalTeammates, pendingMate];
    }

    // Mantiene il timestamp esatto originale se l'utente non ha modificato il campo data/ora
    const finalCreatedAt =
      datetimeStr === initialDatetimeStr && tournament.createdAt > 0
        ? tournament.createdAt
        : datetimeInputToTimestamp(datetimeStr);

    onSave({
      rank,
      mode: finalMode,
      teammates: finalTeammates,
      createdAt: finalCreatedAt,
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Scelta Data e Ora */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-300 uppercase">
          Data e Ora del Torneo
        </label>
        <input
          type="datetime-local"
          value={datetimeStr}
          onChange={(e) => setDatetimeStr(e.target.value)}
          className="w-full cursor-pointer rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 font-display text-sm font-bold text-white outline-none transition focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/30"
        />
      </div>

      {/* Scelta Rank */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-300 uppercase">
          Rank Torneo
        </label>
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/40 p-3">
          <RankLogo rank={rank} className="h-12 w-12" />
          <div className="flex-1">
            <select
              value={rank}
              onChange={(e) => setRank(e.target.value as RankId)}
              className="w-full cursor-pointer rounded-lg border border-white/10 bg-razzo-panel px-3 py-2 font-display text-sm font-bold text-white outline-none focus:ring-2 focus:ring-cyan-400/50"
              style={{ color: selectedRank.color }}
            >
              {RANKS.map((r) => (
                <option key={r.id} value={r.id} className="bg-razzo-panel text-slate-100">
                  {r.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Scelta Modalità */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-semibold tracking-wider text-slate-300 uppercase">Modalità</label>
          {!addingMode && (
            <button
              type="button"
              onClick={() => setAddingMode(true)}
              className="text-[11px] font-semibold text-razzo-cyan hover:underline"
            >
              + Nuova modalità
            </button>
          )}
        </div>

        {!addingMode ? (
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="w-full cursor-pointer rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 font-display text-sm font-bold text-white outline-none transition focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/30"
          >
            {modeOptions.map((m) => (
              <option key={m} value={m} className="bg-razzo-panel text-slate-100">
                {m}
              </option>
            ))}
          </select>
        ) : (
          <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/20 p-3">
            <p className="text-xs font-semibold text-cyan-300">Aggiungi nuova modalità di gioco:</p>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                autoFocus
                value={newModeName}
                onChange={(e) => setNewModeName(e.target.value)}
                placeholder="Es. 4v4 Chaos, Hoops, Rumble..."
                className="flex-1 rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-cyan-400/50"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCreateMode();
                  }
                }}
              />
              <button
                type="button"
                onClick={handleCreateMode}
                disabled={!newModeName.trim()}
                className="rounded-lg bg-razzo-cyan px-3 py-2 font-display text-xs font-bold text-slate-950 uppercase transition hover:brightness-110 disabled:opacity-40"
              >
                Salva
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingMode(false);
                  setNewModeName("");
                }}
                className="rounded-lg border border-white/10 px-2.5 py-2 text-xs text-slate-400 hover:text-white"
              >
                Annulla
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compagni di squadra (Mate) */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
            Compagni di squadra (Mate)
          </label>
          <span className="text-[11px] text-slate-500">
            {mode.startsWith("1v1")
              ? "1v1 (nessun mate)"
              : mode.startsWith("2v2")
                ? "1 mate"
                : "2 mate"}
          </span>
        </div>

        <div className="flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-black/40 p-2 focus-within:border-cyan-400/50 focus-within:ring-2 focus-within:ring-cyan-400/20">
          {teammates.map((m, idx) => (
            <span
              key={m}
              className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/30 bg-cyan-500/10 py-1 pr-1.5 pl-2.5 text-xs font-semibold text-cyan-200"
            >
              <button
                type="button"
                onClick={() => editMateChip(idx)}
                className="text-left hover:text-white hover:underline"
                title="Clicca per correggere il nome"
              >
                @{m}
              </button>
              <button
                type="button"
                onClick={() => removeMate(idx)}
                className="rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label={`Rimuovi ${m}`}
              >
                ✕
              </button>
            </span>
          ))}

          <div className="flex flex-1 items-center gap-1">
            <input
              ref={mateInputRef}
              type="text"
              value={mateInput}
              onChange={(e) => setMateInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addMate(mateInput);
                }
              }}
              placeholder={
                teammates.length === 0
                  ? "Digita nome mate e premi invio…"
                  : "Aggiungi altro mate…"
              }
              className="min-w-[140px] flex-1 bg-transparent px-2 py-1 text-xs text-white outline-none placeholder:text-slate-500"
            />
            {mateInput.trim() && (
              <button
                type="button"
                onClick={() => addMate(mateInput)}
                className="rounded bg-white/10 px-2 py-1 text-xs font-bold text-white hover:bg-cyan-500/20 hover:text-cyan-300"
              >
                + Aggiungi
              </button>
            )}
          </div>
        </div>

        {mateSuggestions.length > 0 && (
          <div className="mt-2">
            <p className="text-[11px] font-semibold text-slate-400">Compagni già registrati (clicca per aggiungere):</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {mateSuggestions.slice(0, 8).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => addMate(m)}
                  className="rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-cyan-200"
                >
                  + {m}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pulsanti */}
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-400 transition hover:bg-white/5 hover:text-white"
        >
          Annulla
        </button>
        <button
          type="submit"
          className="flex-1 rounded-xl bg-gradient-to-r from-razzo-cyan to-sky-500 py-3 font-display text-sm font-bold tracking-widest text-slate-950 uppercase transition hover:brightness-110 active:scale-[0.99]"
        >
          Salva Modifiche
        </button>
      </div>
    </form>
  );
}
