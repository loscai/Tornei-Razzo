# CONTEXT.md — Tornei Lega del Razzo 🚀

Questo documento fornisce una panoramica tecnica completa dell'architettura, dei modelli dati, della business logic, delle API e dei componenti UI del progetto **Tornei Lega del Razzo**. È progettato per essere fornito come contesto a un assistente AI per progettare o implementare nuove funzionalità senza dover esplorare da zero l'intera codebase.

---

## 1. Panoramica del Progetto

**Tornei Lega del Razzo** è una web app interattiva per il tracciamento in tempo reale e l'archiviazione storica dei tornei in-game di **Rocket League** (o formati analoghi a eliminazione diretta).
- **Punto di vista utente ("In Casa")**: Il tabellone traccia il percorso del giocatore/team principale lungo i 5 turni di un torneo standard (Round 1, Round 2, Quarti, Semifinale, Finale).
- **Modalità Pubblica (Sola Lettura) vs Admin**: Chiunque visiti la pagina vede il tabellone del torneo attuale in tempo reale (con polling automatico ogni 20 secondi) e lo storico dei tornei passati. Sbloccando la **Modalità Admin** tramite password, è possibile inserire/modificare punteggi, creare nuovi tornei, cambiare rank/modalità/compagni (mate) o eliminare tornei dallo storico.

---

## 2. Stack Tecnologico e Configurazione

- **Framework**: Next.js `^16.4.5` (App Router, `dev` script con `--webpack`)
- **UI Library**: React `^19.0.0` (`react-dom` 19)
- **Linguaggio**: TypeScript `7.0.2` (`strict: true`, path alias `@/*` -> `./*`)
- **Styling**: Tailwind CSS v4 (`^4.3.5` con `@tailwindcss/postcss` e configurazione CSS-first in `app/globals.css` tramite `@theme`)
- **Font**: Google Fonts (`Orbitron` per titoli/numeri in `--font-display`, `Inter` per testo in `--font-sans`)
- **Persistenza Dati**:
  1. **Primaria (Produzione / Vercel)**: Upstash Redis / Vercel KV interrogato direttamente tramite **REST API** (`fetch` senza SDK esterni) usando `KV_REST_API_URL` (o `UPSTASH_REDIS_REST_URL`) e `KV_REST_API_TOKEN` (o `UPSTASH_REDIS_REST_TOKEN`).
  2. **Fallback Server (Sviluppo)**: Memoria volatile in `globalThis.__razzoData`.
  3. **Fallback Client**: `localStorage` nel browser dell'admin se Redis non è configurato o la rete è assente.
- **Analytics**: `@vercel/analytics`

---

## 3. Albero dei File Principali

```text
C:\ANTIGRAVITY\Tornei Razzo\
├── .env.example                     # Variabili d'ambiente richieste/opzionali
├── package.json                     # Dipendenze e script (dev, build, start)
├── tsconfig.json                    # Configurazione TypeScript (@/* -> ./*)
├── next.config.mjs                  # Configurazione Next.js
├── app/
│   ├── globals.css                  # Tema Tailwind v4, variabili colore, keyframe animazioni e trasparenza OBS (.obs-mode)
│   ├── layout.tsx                   # Root layout (lingua "it", font Orbitron & Inter, dark theme)
│   ├── page.tsx                     # Entry point che renderizza <TournamentApp /> e <Analytics />
│   ├── obs/
│   │   ├── layout.tsx               # Layout dedicato per l'overlay OBS Studio
│   │   └── page.tsx                 # Pagina /obs (Browser Source trasparente configurabile via query string)
│   └── api/
│       ├── auth/route.ts            # POST: verifica password admin
│       └── state/route.ts           # GET: legge AppData | PUT: salva AppData (protetto da header password)
├── lib/
│   ├── tournament.ts                # Core domain logic, tipi, calcolo bracket, sanitizzazione, statistiche mate
│   ├── obs.ts                       # Parser e builder configurazione URL per l'overlay OBS (/obs)
│   ├── store.ts                     # Server-only: lettura/scrittura su Upstash Redis REST o memoria in-process
│   ├── auth.ts                      # Server-only: verifica timing-safe (SHA-256) della password admin
│   └── format.ts                    # Formattazione date (it-IT) e conversione per input datetime-local
├── hooks/
│   ├── useTournament.ts             # Custom hook React: stato globale, sync API/localStorage, azioni admin
│   └── useObsTournament.ts          # Hook leggero di polling read-only con diff animazioni per /obs
├── components/
│   ├── TournamentApp.tsx            # Container principale dell'applicazione e gestione modali
│   ├── Header.tsx                   # Barra stato live, bottone Mate, bottone OBS, login/logout Admin, logo Rank, info torneo
│   ├── StatusBanner.tsx             # Pillola di stato ("Torneo in corso", "Campioni del torneo!", "Percorso concluso")
│   ├── Bracket.tsx                  # Layout responsive (verticale mobile, orizzontale desktop) dei 5 stage + connettori
│   ├── StageCard.tsx                # Card del singolo turno (R1, R2, QF, SF, F) con indicatore serie Bo1/Bo3
│   ├── MatchSlot.tsx                # Singola partita dentro uno stage (punteggio "Tu - Avv", badge W/L, stato locked/playable)
│   ├── Trophy.tsx                   # TrophySection (a fondo pagina) e TrophyOverlay (popup celebrativo a tutto schermo)
│   ├── TournamentHistory.tsx        # Lista dei tornei archiviati con conteggio trofei vinti e azione modifica
│   ├── HistoryCard.tsx              # Card espandibile di un torneo passato (con modifica mate/info ed eliminazione per Admin)
│   ├── OutcomeBadge.tsx             # Badge sintetico esito ("🏆 Campioni", "Eliminati · QF", "Non concluso")
│   ├── RankLogo.tsx                 # Visualizzatore immagine rank con bagliore colorato e fallback testuale
│   ├── RankSelect.tsx               # Selettore rapido del rank (dropdown per Admin, badge per visitatori)
│   ├── ScoreModal.tsx               # Modale inserimento/modifica/cancellazione punteggio di una partita
│   ├── NewTournamentModal.tsx       # Modale creazione nuovo torneo (data/ora, rank, modalità, mate opzionali se random)
│   ├── EditTournamentModal.tsx      # Modale modifica live metadati e mate (sia per il torneo attivo che per tornei passati)
│   ├── MatesModal.tsx               # Modale statistiche e ricerca compagni di squadra (tornei, vittorie, win rate %)
│   ├── ObsModal.tsx                 # Modale configurazione e generazione link Browser Source per OBS Studio
│   ├── ObsOverlay.tsx               # Widget overlay trasparente per OBS (layout bar, bracket, card)
│   ├── LoginModal.tsx               # Modale inserimento password Admin
│   └── ui/
│       ├── Modal.tsx                # Componente modale base con animazioni, backdrop blur e chiusura con ESC
│       └── FallbackImage.tsx        # Componente <img> che mostra un fallback React se l'asset statico non è presente
└── public/assets/
    ├── trophy.png                   # (Opzionale) Immagine trofeo, ha fallback emoji 🏆
    └── ranks/                       # Loghi PNG dei rank (bronze, silver, gold, platinum, diamond, champion, grand-champion, supersonic-legend)
```

---

## 4. Modello Dati e Tipi Principali (`lib/tournament.ts`)

L'intero stato dell'applicazione è racchiuso in un unico oggetto JSON `AppData` salvato sotto la chiave `tornei-lega-del-razzo:state`.

### Costanti di Dominio
- **`RANKS`**:
  - `bronze` (`#cd7f32`), `silver` (`#c0c7d1`), `gold` (`#f5c542`), `platinum` (`#22d3ee`), `diamond` (`#5ec8ff`), `champion` (`#b77bff`), `grand-champion` (`#ff4d6d`), `supersonic-legend` (`#f0f0ff`).
- **`DEFAULT_MODES`**:
  - `"1v1 Soccar"`, `"2v2 Soccar"`, `"3v3 Soccar"`, `"2v2 Heatseeker"`, `"2v2 Pentathlon"`, `"3v3 Heatseeker"`, `"3v3 Dropshot"`.
  - L'admin può aggiungere modalità personalizzate salvate in `AppData.customModes`.
- **`STAGES`**:
  1. `r1` — **Round 1** (`bo1`, 1 partita)
  2. `r2` — **Round 2** (`bo1`, 1 partita)
  3. `qf` — **Quarti di Finale** (`bo1`, 1 partita)
  4. `sf` — **Semifinale** (`bo3`, fino a 3 partite)
  5. `f` — **Finale** (`bo3`, fino a 3 partite)

### Interfacce Principali

```typescript
export type RankId = "bronze" | "silver" | "gold" | "platinum" | "diamond" | "champion" | "grand-champion" | "supersonic-legend";
export type StageId = "r1" | "r2" | "qf" | "sf" | "f";

/** Punteggio di una singola partita: `me` (giocatore/team di casa) vs `opp` (avversario). Pareggio non ammesso. */
export interface Score {
  me: number;  // Intero 0..99, me !== opp
  opp: number; // Intero 0..99
}

/** Stato persistito di un singolo torneo */
export interface TournamentState {
  id: string;                                // UUID o "t-1"
  number: number;                            // Numero progressivo (#1, #2, ...)
  createdAt: number;                         // Timestamp ms della data/ora del torneo
  rank: RankId;                              // Rank del torneo
  mode: string;                              // Modalità (es. "2v2 Soccar")
  teammates: string[];                       // Nomi dei compagni di squadra (es. ["Mario", "Luigi"])
  results: Record<StageId, (Score | null)[]>; // Risultati grezzi per ogni stage
  updatedAt: number;                         // Timestamp ms ultima modifica
}

/** Struttura radice salvata su Redis / localStorage */
export interface AppData {
  tournaments: TournamentState[]; // Ordine cronologico inverso: index 0 = torneo attuale, index 1+ = storico (max 500)
  customModes: string[];          // Modalità personalizzate aggiunte dall'admin
  updatedAt: number;
}
```

### Stato Derivato del Tabellone (`computeBracket`)
I componenti UI non calcolano manualmente chi ha vinto: invocano `computeBracket(tournament)` che restituisce un `BracketView`:
- **`StageStatus`**: `"locked" | "active" | "won" | "lost"`
- **`GameStatus`**: `"locked" | "playable" | "won" | "lost" | "skipped"`
- **Regole di calcolo**:
  - Uno stage si sblocca solo se lo stage precedente è `"won"`.
  - Nei turni `bo3` (Semifinale e Finale) servono **2 vittorie** per vincere lo stage o **2 sconfitte** per essere eliminati. Se la serie si chiude sul 2-0 o 0-2, la 3ª partita assume stato `"skipped"`.
  - All'interno di un `bo3`, la partita `i` è `"playable"` solo se la partita `i - 1` ha già un risultato.
  - Se l'admin modifica un risultato passato trasformando una vittoria in sconfitta, gli stage successivi tornano `"locked"` nella vista derivata, ma i punteggi grezzi in `results` vengono preservati (così correggere un errore di battitura ripristina l'albero).

### Statistiche Compagni (`getMatesStats`)
- Calcola al volo da `data.tournaments` un array di `MateStats` (raggruppando i nomi case-insensitive):
  - `name`, `totalTournaments`, `victories` (tornei in cui `computeBracket(t).champion === true`), `losses`, `winRate` (0-100%), `ranks` giocati, `modes` giocate, `lastPlayed` (timestamp), `tournamentNumbers` (lista `#n`).

---

## 5. Architettura Backend, API e Sicurezza

### Autenticazione (`lib/auth.ts` & `app/api/auth/route.ts`)
- La password admin è letta da `process.env.ADMIN_PASSWORD` (in sviluppo, se non specificata, fa fallback su `"admin"`; in produzione è obbligatoria).
- Il confronto avviene tramite hash SHA-256 e `crypto.timingSafeEqual` per prevenire timing attacks.
- **Sessione Client**: Quando il login ha successo (`POST /api/auth`), il client salva la password in `sessionStorage` (`tornei-lega-del-razzo:admin`) e la invia nell'header HTTP `x-admin-password` a ogni richiesta `PUT /api/state`.

### Persistenza (`lib/store.ts` & `app/api/state/route.ts`)
- **`GET /api/state`**: Pubblica, `Cache-Control: no-store`. Restituisce `{ data: AppData, persistent: boolean }`.
- **`PUT /api/state`**: Richiede header `x-admin-password` valido. Sanitizza il payload tramite `sanitizeAppData()` (che valida tipi, range dei punteggi 0-99, lunghezze stringhe, unicità degli ID e migra eventuale vecchio formato a torneo singolo) e lo salva su Redis o in memoria.

---

## 6. Gestione Stato Client (`hooks/useTournament.ts`)

Il custom hook `useTournament()` centralizza tutta la logica applicativa client-side:
- **Caricamento iniziale**: Chiama `GET /api/state`. Se `persistent === false`, confronta `updatedAt` del server con il `localStorage` e usa il più recente.
- **Live Polling**: Se l'utente è un visitatore (`!password`) e il server è `persistent`, esegue un polling di `GET /api/state` ogni `20_000` ms (20 secondi).
- **Mutazioni (solo Admin)**: Tutte le funzioni di modifica (`setRank`, `updateTournament`, `updateCurrentTournament`, `addCustomMode`, `setScore`, `reset`, `newTournament`, `deleteTournament`) aggiornano lo stato React ottimisticamente, salvano una copia su `localStorage` e inviano `PUT /api/state`.
- **Modifica Tornei in Corso e Passati (`withUpdatedTournament` / `EditTournamentModal`)**:
  - L'admin può preparare un torneo prima dell'avvio lasciando vuoti i compagni (es. quando gioca con mate random) e aggiungerli o modificarli in qualsiasi momento sia sul torneo in corso, sia a torneo appena concluso, sia sui tornei archiviati nello **Storico tornei**.
  - `EditTournamentModal` monta un form sincronizzato tramite `key` con i valori salvati del torneo selezionato (preservando il timestamp `createdAt` originale se la data/ora non viene toccata e includendo automaticamente eventuale testo digitato nel campo mate anche senza premere Invio prima di salvare).
- **Overlay OBS Studio (`/obs`)**:
  - Configurabile dall'admin tramite `ObsModal` con supporto per 3 layout (`bar`, `bracket`, `card`), 7 posizioni (`align`), scala (`0.5x` - `2.0x`), intervallo di polling (`2s` - `60s`), visibilità mate e celebrazione trofeo.

---

## 7. Design System e Stile (`app/globals.css`)

Il progetto utilizza un'estetica **Sci-Fi / E-Sports Dark** ispirata a Rocket League:
- **Colori Custom (`@theme`)**:
  - `razzo-bg`: `#070a14` (sfondo principale con griglia 40x40px e bagliori radiali ciano/arancio)
  - `razzo-panel`: `#0e1424` (sfondo card e pannelli con glassmorphism / backdrop-blur)
  - `razzo-cyan`: `#22d3ee` (accento primario, elementi attivi, team "in casa")
  - `razzo-orange`: `#ff7a1a` (accento secondario, badge admin, team "avversario")
  - `razzo-win`: `#34d399` (verde smeraldo per vittorie e stage superati)
  - `razzo-loss`: `#f43f5e` (rosso/rosa per sconfitte ed eliminazioni)
- **Animazioni Custom**:
  - `animate-fade-in`, `animate-fade-out`, `animate-pop-in`, `animate-pop-out`, `animate-unlock`, `animate-glow` (pulsazione neon ciano sugli slot giocabili), `animate-float` (levitazione trofeo), `animate-trophy`, `.text-shine` (gradiente scorrevole sul titolo).

---

## 8. Convenzioni e Linee Guida per Nuove Funzionalità

Se devi progettare o scrivere codice per estendere questo progetto, rispetta queste regole:
1. **Unica Fonte di Verità (`AppData`)**: Qualsiasi nuovo dato persistente (es. statistiche extra, note partita, nomi avversari, MVP, gol/assist individuali, stagioni) deve essere aggiunto alle interfacce in `lib/tournament.ts` (`TournamentState` o `AppData`) e **deve** essere gestito dentro `sanitizeState` / `sanitizeAppData` con valori di default retrocompatibili per non corrompere i tornei già salvati su Redis.
2. **Retrocompatibilità Dati**: Quando aggiungi campi a `TournamentState` o `Score`, rendili opzionali o fornisci sempre un fallback in `sanitizeState()` così i tornei storici già presenti in database continuano a funzionare senza errori.
3. **Zero Dipendenze Inutili**: Il progetto è volutamente leggero (nessuna libreria di state management esterna, nessuna libreria UI pesante, nessun client Redis esterno). Mantieni questo approccio usando React hooks, Tailwind CSS v4 e API Web standard.
4. **Localizzazione**: L'interfaccia utente, i messaggi di errore e i commenti principali nel codice sono in **italiano**.
5. **Note Tecniche**:
   - Tutti i componenti interattivi usano la direttiva `"use client"` in cima al file. `lib/store.ts` e `lib/auth.ts` usano `import "server-only"`.
   - I modali con form (`EditTournamentModal`, `NewTournamentModal`, `ScoreModal`) usano un componente form interno con `key` legata al target e al contatore di apertura, così ad ogni apertura mostrano istantaneamente i dati correnti salvati senza mai trattenere stato stantio dal mount iniziale.

---

## 9. Registro Progressi e Funzionalità Implementate

- **Base Torneo & Storico**:
  - Tabellone a 5 turni (`R1`, `R2`, `QF` in Bo1; `SF`, `F` in Bo3) con sblocco progressivo a cascata e preservazione dei punteggi grezzi.
  - Autenticazione Admin timing-safe (`POST /api/auth`) e persistenza duale Upstash Redis REST / `localStorage`.
  - Archivio storico tornei (`TournamentHistory`, `HistoryCard`) con calcolo trofei e celebrazione vittoria (`TrophyOverlay`).
- **Modalità, Data/Ora e Statistiche Compagni (Mate)**:
  - Supporto modalità predefinite e personalizzate (`customModes`), data/ora personalizzabile (`createdAt`) e gestione compagni di squadra (`teammates`).
  - Pannello statistiche compagni (`MatesModal` / `getMatesStats`) con ricerca per nome/modalità/rank, conteggio tornei, vittorie e win rate %.
- **Integrazione Overlay OBS Studio (`/obs`)**:
  - Pagina `/obs` a sfondo trasparente (`.obs-mode`) per Browser Source di OBS Studio con 3 layout (`bar`, `bracket`, `card`), 7 allineamenti, zoom (`scale`), polling configurabile (`useObsTournament`) e animazioni sui cambi di punteggio/stage.
  - Configuratore interattivo `ObsModal` in modalità Admin con copia rapida dell'URL e anteprima live.
- **Modifica Live Tornei Avviati e Modifica Mate su Tornei in Corso / Finiti / Passati**:
  - Risolto il problema di stato stantio nei modali di modifica/creazione: `EditTournamentModal` monta `EditTournamentForm` con `key` sincronizzata su `tournament.id`, `tournament.updatedAt` e contatore di apertura, mostrando sempre i dati realmente inseriti del torneo e preservando il timestamp `createdAt` originale quando la data/ora non viene modificata.
  - Migliorata l'ergonomia di inserimento mate: eventuale testo digitato nell'input mate viene salvato automaticamente anche premendo direttamente *Salva Modifiche* (senza dover premere prima `Invio` o `+ Aggiungi`), e cliccando su un chip `@nome` esistente lo si riporta nell'input per correggerlo rapidamente.
  - Introdotti `withUpdatedTournament(data, id, patch)` in `lib/tournament.ts` e `updateTournament(id, patch)` in `hooks/useTournament.ts` per modificare qualsiasi torneo (sia quello attivo in corso o appena concluso, sia quelli archiviati nello storico).
  - Aggiunti pulsanti rapidi `+ Aggiungi mate` (quando un torneo 2v2/3v3 viene preparato prima dell'avvio senza conoscere ancora il mate random), badge `Mate: @...` cliccabili per modifica immediata e pulsante `Modifica mate / info` su ogni `HistoryCard` dello storico.
