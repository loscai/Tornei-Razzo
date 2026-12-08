// Configurazione e parser query string per l'overlay OBS (/obs).

export const OBS_LAYOUTS = ["bar", "bracket", "card"] as const;
export type ObsLayout = (typeof OBS_LAYOUTS)[number];

export const OBS_ALIGNS = [
  "top-left",
  "top-center",
  "top-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
  "center",
] as const;
export type ObsAlign = (typeof OBS_ALIGNS)[number];

export interface ObsConfig {
  layout: ObsLayout;
  align: ObsAlign;
  scale: number;
  refresh: number;
  mates: boolean;
  trophy: boolean;
}

export const DEFAULT_OBS_CONFIG: ObsConfig = {
  layout: "bar",
  align: "top-center",
  scale: 1,
  refresh: 3,
  mates: true,
  trophy: true,
};

export const OBS_LAYOUT_OPTIONS: ReadonlyArray<{
  value: ObsLayout;
  label: string;
  description: string;
  recommendedSize: string;
}> = [
  {
    value: "bar",
    label: "Barra HUD",
    description: "Barra orizzontale compatta ideale in alto o in basso durante il gameplay.",
    recommendedSize: "1920 × 1080 px (oppure 1280 × 180 px)",
  },
  {
    value: "bracket",
    label: "Tabellone completo",
    description: "Mostra tutti i 5 stage in orizzontale, ideale tra una partita e l'altra.",
    recommendedSize: "1920 × 1080 px (oppure 1280 × 720 px)",
  },
  {
    value: "card",
    label: "Card d'angolo",
    description: "Widget minimale con turno attuale, punteggio e avanzamento a 5 tacche.",
    recommendedSize: "1920 × 1080 px (oppure 420 × 280 px)",
  },
];

export const OBS_ALIGN_OPTIONS: ReadonlyArray<{ value: ObsAlign; label: string }> = [
  { value: "top-left", label: "Alto Sinistra" },
  { value: "top-center", label: "Alto Centro" },
  { value: "top-right", label: "Alto Destra" },
  { value: "center", label: "Centro" },
  { value: "bottom-left", label: "Basso Sinistra" },
  { value: "bottom-center", label: "Basso Centro" },
  { value: "bottom-right", label: "Basso Destra" },
];

export const ALIGN_FLEX_CLASSES: Record<ObsAlign, string> = {
  "top-left": "items-start justify-start",
  "top-center": "items-start justify-center",
  "top-right": "items-start justify-end",
  center: "items-center justify-center",
  "bottom-left": "items-end justify-start",
  "bottom-center": "items-end justify-center",
  "bottom-right": "items-end justify-end",
};

export const ALIGN_TRANSFORM_ORIGIN: Record<ObsAlign, string> = {
  "top-left": "top left",
  "top-center": "top center",
  "top-right": "top right",
  center: "center center",
  "bottom-left": "bottom left",
  "bottom-center": "bottom center",
  "bottom-right": "bottom right",
};

/** Limita l'intervallo di refresh tra 2 e 60 secondi (default 3s). */
export function clampObsRefresh(raw: string | number | null | undefined): number {
  const n = typeof raw === "number" ? raw : raw !== null && raw !== undefined && raw !== "" ? Number(raw) : NaN;
  if (!Number.isFinite(n)) return DEFAULT_OBS_CONFIG.refresh;
  return Math.min(60, Math.max(2, Math.round(n)));
}

/** Limita lo zoom dell'overlay tra 0.5 e 2.0 (default 1). */
export function clampObsScale(raw: string | number | null | undefined): number {
  const n = typeof raw === "number" ? raw : raw !== null && raw !== undefined && raw !== "" ? Number(raw) : NaN;
  if (!Number.isFinite(n)) return DEFAULT_OBS_CONFIG.scale;
  return Math.round(Math.min(2, Math.max(0.5, n)) * 100) / 100;
}

function parseBool(raw: string | null, fallback: boolean): boolean {
  if (raw === null) return fallback;
  const v = raw.trim().toLowerCase();
  if (v === "false" || v === "0" || v === "no") return false;
  if (v === "true" || v === "1" || v === "yes") return true;
  return fallback;
}

export interface SearchParamReader {
  get(name: string): string | null;
}

/** Estrae e normalizza i parametri di configurazione dai query param dell'URL. */
export function parseObsConfig(params: SearchParamReader): ObsConfig {
  const rawLayout = params.get("layout");
  const layout: ObsLayout = OBS_LAYOUTS.includes(rawLayout as ObsLayout)
    ? (rawLayout as ObsLayout)
    : DEFAULT_OBS_CONFIG.layout;

  const rawAlign = params.get("align");
  const align: ObsAlign = OBS_ALIGNS.includes(rawAlign as ObsAlign)
    ? (rawAlign as ObsAlign)
    : DEFAULT_OBS_CONFIG.align;

  return {
    layout,
    align,
    scale: clampObsScale(params.get("scale")),
    refresh: clampObsRefresh(params.get("refresh")),
    mates: parseBool(params.get("mates"), DEFAULT_OBS_CONFIG.mates),
    trophy: parseBool(params.get("trophy"), DEFAULT_OBS_CONFIG.trophy),
  };
}

/** Genera la query string `/obs?...` corrispondente alla configurazione scelta. */
export function buildObsPath(config: ObsConfig): string {
  const params = new URLSearchParams();
  params.set("layout", config.layout);
  params.set("align", config.align);
  if (config.scale !== DEFAULT_OBS_CONFIG.scale) params.set("scale", String(config.scale));
  if (config.refresh !== DEFAULT_OBS_CONFIG.refresh) params.set("refresh", String(config.refresh));
  if (!config.mates) params.set("mates", "false");
  if (!config.trophy) params.set("trophy", "false");
  return `/obs?${params.toString()}`;
}
