"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { datetimeInputToTimestamp, timestampToDatetimeInput } from "@/lib/format";
import { RANKS, getRank, type NewTournamentParams, type RankId } from "@/lib/tournament";
import RankLogo from "./RankLogo";
import Modal from "./ui/Modal";

interface NewTournamentModalProps {
  open: boolean;
  onClose: () => void;
  currentRank: RankId;
  currentMode: string;
  allModes: string[];
  allMates: string[];
  onAddCustomMode: (mode: string) => void;
  onCreate: (params: NewTournamentParams) => void;
}

export default function NewTournamentModal({
  open,
  onClose,
  currentRank,
  currentMode,
  allModes,
  allMates,
  onAddCustomMode,
  onCreate,
}: NewTournamentModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Crea Nuovo Torneo"
      subtitle="Imposta data/ora, rank, modalità di gioco e compagni di squadra (mate)."
    >
      <NewTournamentForm
        key={`new-${currentRank}-${currentMode}`}
        open={open}
        currentRank={currentRank}
        currentMode={currentMode}
        allModes={allModes}
        allMates={allMates}
        onAddCustomMode={onAddCustomMode}
        onCreate={onCreate}
        onClose={onClose}
      />
    </Modal>
  );
}

function NewTournamentForm({
  open,
  currentRank,
  currentMode,
  allModes,
  allMates,
  onAddCustomMode,
  onCreate,
  onClose,
}: {
  open: boolean;
  currentRank: RankId;
  currentMode: string;
  allModes: string[];
  allMates: string[];
  onAddCustomMode: (mode: string) => void;
  onCreate: (params: NewTournamentParams) => void;
  onClose: () => void;
}) {
  const [rank, setRank] = useState<RankId>(currentRank);
  const [mode, setMode] = useState<string>(currentMode || allModes[1] || "2v2 Soccar");
  const [datetimeStr, setDatetimeStr] = useState<string>(() => timestampToDatetimeInput(Date.now()));
  const [teammates, setTeammates] = useState<string[]>([]);
  const [mateInput, setMateInput] = useState("");

  // Stato per l'aggiunta di una nuova modalità personalizzata
  const [addingMode, setAddingMode] = useState(false);
  const [newModeName, setNewModeName] = useState("");
  const mateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setRank(currentRank);
    setMode(currentMode || allModes[1] || "2v2 Soccar");
    setDatetimeStr(timestampToDatetimeInput(Date.now()));
    setTeammates([]);
    setMateInput("");
    setAddingMode(false);
    setNewModeName("");
  }, [open, currentRank, currentMode, allModes]);

  const selectedRank = getRank(rank);

  // Suggerimenti compagni non ancora selezionati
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

  const handleCreateMode = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const clean = newModeName.trim();
    if (!clean) return;
    onAddCustomMode(clean);
    setMode(clean);
    setNewModeName("");
    setAddingMode(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    let finalMode = mode;
    if (addingMode && newModeName.trim()) {
      finalMode = newModeName.trim();
      onAddCustomMode(finalMode);
    }

    let finalTeammates = [...teammates];
    const pendingMate = mateInput.trim().replace(/^@+/, "");
    if (pendingMate && !finalTeammates.some((m) => m.toLowerCase() === pendingMate.toLowerCase())) {
      finalTeammates = [...finalTeammates, pendingMate];
    }

    onCreate({
      rank,
      mode: finalMode,
      teammates: finalTeammates,
      createdAt: datetimeInputToTimestamp(datetimeStr),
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
            {allModes.map((m) => (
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
                onClick={() => handleCreateMode()}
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

        {/* Mate selezionati */}
        <div className="flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-black/40 p-2">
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

          {/* Input per aggiungere nuovo mate */}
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

        {/* Suggerimenti dai compagni passati con cui si è già giocato */}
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

      {/* Pulsanti di azione */}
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
          Avvia Torneo
        </button>
      </div>
    </form>
  );
}
