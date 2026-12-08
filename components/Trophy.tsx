"use client";

import { useEffect, useId } from "react";
import { TROPHY_IMAGE_PATH } from "@/lib/tournament";
import FallbackImage from "./ui/FallbackImage";

const TrophyFallback = ({ className }: { className: string }) => {
  const uid = useId();
  const goldId = `${uid}-gold`;
  const baseId = `${uid}-base`;

  return (
    <div
      className={`flex items-center justify-center ${className}`}
      title={`Inserisci /public${TROPHY_IMAGE_PATH}`}
      role="img"
      aria-label="Trofeo Tornei Lega del Razzo"
    >
      <svg
        viewBox="0 0 120 120"
        className="h-full w-full drop-shadow-[0_0_16px_rgba(251,191,36,0.55)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={goldId} x1="20" y1="12" x2="100" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id={baseId} x1="34" y1="88" x2="86" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
        </defs>
        <path
          d="M34 26H18C18 46 25 58 39 60"
          stroke={`url(#${goldId})`}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M86 26H102C102 46 95 58 81 60"
          stroke={`url(#${goldId})`}
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 16H88V44C88 61.673 75.464 76 60 76C44.536 76 32 61.673 32 44V16Z"
          fill={`url(#${goldId})`}
        />
        <path
          d="M42 24H50V44C50 53 54 60 60 64C49 62 42 54 42 44V24Z"
          fill="#FEF9C3"
          fillOpacity="0.45"
        />
        <path
          d="M60 30L63.8 38.2L72.8 39.3L66.1 45.5L67.9 54.4L60 50L52.1 54.4L53.9 45.5L47.2 39.3L56.2 38.2L60 30Z"
          fill="#FFFBEB"
          fillOpacity="0.9"
        />
        <rect x="53" y="74" width="14" height="16" rx="3" fill={`url(#${goldId})`} />
        <rect x="38" y="88" width="44" height="8" rx="4" fill={`url(#${goldId})`} />
        <rect x="30" y="96" width="60" height="12" rx="4" fill={`url(#${baseId})`} />
      </svg>
    </div>
  );
};

export function TrophyImage({ className }: { className: string }) {
  return (
    <FallbackImage
      src={TROPHY_IMAGE_PATH}
      alt="Trofeo Tornei Lega del Razzo"
      className={`object-contain drop-shadow-[0_0_40px_rgba(251,191,36,0.55)] ${className}`}
      fallback={<TrophyFallback className={className} />}
    />
  );
}

/** Sezione celebrativa fissa alla base del tabellone. */
export function TrophySection() {
  return (
    <section className="relative mx-auto mt-12 max-w-xl animate-pop-in overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-b from-amber-400/10 via-razzo-panel/80 to-razzo-panel/80 px-6 py-10 text-center">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="relative mx-auto h-48 w-48 animate-float sm:h-56 sm:w-56">
        <TrophyImage className="h-full w-full" />
      </div>
      <p className="relative mt-6 text-xs font-semibold tracking-[0.4em] text-amber-300 uppercase">Tornei Lega del Razzo</p>
      <h2 className="relative mt-2 font-display text-3xl font-black tracking-wider text-white uppercase sm:text-4xl">
        Campioni!
      </h2>
    </section>
  );
}

/** Overlay a schermo intero mostrato quando la Finale viene vinta. */
export function TrophyOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade-in cursor-pointer flex-col items-center justify-center bg-black/85 p-6 text-center backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-label="Vittoria del torneo"
    >
      <div className="pointer-events-none absolute h-[28rem] w-[28rem] rounded-full bg-amber-400/25 blur-[100px]" />
      <div className="relative h-64 w-64 animate-trophy sm:h-80 sm:w-80">
        <div className="h-full w-full animate-float">
          <TrophyImage className="h-full w-full" />
        </div>
      </div>
      <h2 className="relative mt-8 font-display text-4xl font-black tracking-wider uppercase sm:text-6xl">
        <span className="text-shine">Campioni!</span>
      </h2>
      <p className="relative mt-3 text-slate-300">Hai vinto i Tornei Lega del Razzo</p>
      <p className="relative mt-8 text-xs tracking-widest text-slate-500 uppercase">Tocca per chiudere</p>
    </div>
  );
}
