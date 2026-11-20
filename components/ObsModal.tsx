"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_OBS_CONFIG,
  OBS_ALIGN_OPTIONS,
  OBS_LAYOUT_OPTIONS,
  buildObsPath,
  clampObsRefresh,
  clampObsScale,
  type ObsAlign,
  type ObsConfig,
} from "@/lib/obs";
import Modal from "./ui/Modal";

interface ObsModalProps {
  open: boolean;
  onClose: () => void;
}

const ALIGN_GRID: ReadonlyArray<{ value: ObsAlign; short: string; span?: boolean }> = [
  { value: "top-left", short: "Alto Sx" },
  { value: "top-center", short: "Alto Centro" },
  { value: "top-right", short: "Alto Dx" },
  { value: "center", short: "Centro", span: true },
  { value: "bottom-left", short: "Basso Sx" },
  { value: "bottom-center", short: "Basso Centro" },
  { value: "bottom-right", short: "Basso Dx" },
];

export default function ObsModal({ open, onClose }: ObsModalProps) {
  const [config, setConfig] = useState<ObsConfig>(DEFAULT_OBS_CONFIG);
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const urlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const relativePath = useMemo(() => buildObsPath(config), [config]);
  const fullUrl = origin ? `${origin}${relativePath}` : relativePath;
  const layoutInfo =
    OBS_LAYOUT_OPTIONS.find((opt) => opt.value === config.layout) ?? OBS_LAYOUT_OPTIONS[0];

  const updateConfig = (patch: Partial<ObsConfig>) => {
    setCopied(false);
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
    } catch {
      const input = urlInputRef.current;
      if (input) {
        input.select();
        document.execCommand("copy");
        setCopied(true);
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Overlay OBS Studio"
      subtitle="Configura la Browser Source trasparente per mostrare il torneo in diretta."
    >
      <div className="max-h-[72vh] space-y-4 overflow-y-auto pr-1">
        {/* Scelta Layout */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-300 uppercase">
            Layout Overlay
          </label>
          <div className="grid grid-cols-3 gap-2">
            {OBS_LAYOUT_OPTIONS.map((opt) => {
              const selected = config.layout === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateConfig({ layout: opt.value })}
                  className={`rounded-xl border px-2.5 py-2 text-left transition ${
                    selected
                      ? "border-razzo-cyan/70 bg-razzo-cyan/15 text-white shadow-[0_0_16px_rgb(34_211_238/0.15)]"
                      : "border-white/10 bg-black/35 text-slate-300 hover:border-white/25 hover:text-white"
                  }`}
                >
                  <p className="font-display text-xs font-bold tracking-wide">{opt.label}</p>
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">{layoutInfo.description}</p>
        </div>

        {/* Scelta Posizione (Align) */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
              Posizione (Align)
            </label>
            <span className="text-[11px] text-cyan-300">
              {OBS_ALIGN_OPTIONS.find((a) => a.value === config.align)?.label}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-black/35 p-2">
            {ALIGN_GRID.map((item) => {
              const selected = config.align === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => updateConfig({ align: item.value })}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                    item.span ? "col-span-3" : ""
                  } ${
                    selected
                      ? "border-razzo-cyan/70 bg-razzo-cyan/20 text-razzo-cyan"
                      : "border-white/5 bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200"
                  }`}
                >
                  {item.short}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scala e Intervallo Refresh */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-black/35 p-3">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="obs-scale" className="font-semibold tracking-wider text-slate-300 uppercase">
                Scala
              </label>
              <span className="font-display font-bold text-razzo-cyan tabular-nums">
                {config.scale.toFixed(2).replace(/\.?0+$/, "")}x
              </span>
            </div>
            <input
              id="obs-scale"
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={config.scale}
              onChange={(e) => updateConfig({ scale: clampObsScale(e.target.value) })}
              className="mt-2.5 w-full cursor-pointer accent-cyan-400"
            />
            <div className="mt-1 flex justify-between text-[10px] text-slate-500">
              <span>0.5x</span>
              <span>1x</span>
              <span>2x</span>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/35 p-3">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="obs-refresh" className="font-semibold tracking-wider text-slate-300 uppercase">
                Aggiorna
              </label>
              <span className="font-display font-bold text-razzo-cyan tabular-nums">
                {config.refresh}s
              </span>
            </div>
            <input
              id="obs-refresh"
              type="number"
              min={2}
              max={60}
              value={config.refresh}
              onChange={(e) => updateConfig({ refresh: clampObsRefresh(e.target.value) })}
              className="mt-2 w-full rounded-lg border border-white/10 bg-razzo-panel px-2.5 py-1.5 text-center font-display text-sm font-bold text-white outline-none focus:border-cyan-400/50 focus:ring-2 focus:ring-cyan-400/30"
            />
            <p className="mt-1 text-center text-[10px] text-slate-500">tra 2s e 60s</p>
          </div>
        </div>

        {/* Opzioni visibilità */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/35 px-3 py-2.5 transition hover:border-white/20">
            <span className="text-xs font-semibold text-slate-200">Mostra Mate</span>
            <input
              type="checkbox"
              checked={config.mates}
              onChange={(e) => updateConfig({ mates: e.target.checked })}
              className="h-4 w-4 cursor-pointer accent-cyan-400"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/35 px-3 py-2.5 transition hover:border-white/20">
            <span className="text-xs font-semibold text-slate-200">Trofeo vittoria</span>
            <input
              type="checkbox"
              checked={config.trophy}
              onChange={(e) => updateConfig({ trophy: e.target.checked })}
              className="h-4 w-4 cursor-pointer accent-cyan-400"
            />
          </label>
        </div>

        {/* URL generato in tempo reale */}
        <div>
          <label
            htmlFor="obs-generated-url"
            className="mb-1.5 block text-xs font-semibold tracking-wider text-slate-300 uppercase"
          >
            URL Browser Source
          </label>
          <input
            id="obs-generated-url"
            ref={urlInputRef}
            type="text"
            readOnly
            value={fullUrl}
            onFocus={(e) => e.target.select()}
            className="w-full rounded-xl border border-cyan-400/30 bg-black/60 px-3 py-2.5 font-mono text-xs text-cyan-200 outline-none focus:border-cyan-400/60"
          />
          <p className="mt-1.5 text-[11px] text-slate-400">
            Dimensione consigliata in OBS: <span className="font-semibold text-slate-200">{layoutInfo.recommendedSize}</span>
          </p>
        </div>

        {/* Azioni: Copia URL + Anteprima */}
        <div className="flex gap-3 pt-1">
          <a
            href={relativePath}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200"
          >
            <span>Anteprima</span>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M14 5h5v5M10 14L19 5M19 13v5a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className={`flex-1 rounded-xl py-3 font-display text-sm font-bold tracking-widest uppercase transition ${
              copied
                ? "bg-razzo-win text-slate-950"
                : "bg-gradient-to-r from-razzo-cyan to-sky-500 text-slate-950 hover:brightness-110"
            }`}
          >
            {copied ? "✓ URL Copiato!" : "Copia URL"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
