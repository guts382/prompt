# ResQChain – Autonomous Emergency Response & Supply Chain Swarm

> *"When the world breaks, humanity links together."*

ResQChain is a mission-control web platform powered by a collaborative 6-agent AI swarm that monitors live weather, tracks relief vehicles, discovers regional supplies, calculates safe routes around active flood polygons, and autonomously coordinates relief deliveries across Chennai in **English**, **Hindi (हिन्दी)**, and **Tamil (தமிழ்)**.

---

## Architecture Diagram

```text
+-----------------------------------------------------------------------+
|                         ResQChain Mission UI                          |
|  Hero 3D Globe (R3F) | Google Map / Tactical Radar | Swarm Feed & SOS |
+-----------------------------------+-----------------------------------+
                                    |
                                    v
+-----------------------------------------------------------------------+
|                      Orchestrator Agent (Gemini)                      |
|      Structured JSON Output + Function Calling + Retry/Fallback       |
+----+--------------+--------------+--------------+--------------+------+
     |              |              |              |              |
     v              v              v              v              v
+----------+  +-----------+  +-----------+  +-----------+  +------------+
| Weather  |  | Supplier  |  |   Route   |  |   Order   |  |   Fleet    |
| Monitor  |  | Discovery |  |  Safety   |  |Coordinator|  |  Tracker   |
+----+-----+  +-----+-----+  +-----+-----+  +-----+-----+  +-----+------+
     |              |              |              |              |
     v              v              v              v              v
 Open-Meteo    Seed + Places   Google Routes  Zod + Store   GPS Stream +
  Live API        API          + Polygon Avoid + Gemini     Firestore
```

---

## Multi-Agent Swarm Roles

| Agent | File | Role & Typed I/O |
| :--- | :--- | :--- |
| **Weather Monitor** | `src/agents/weatherMonitorAgent.ts` | Polls Open-Meteo for rainfall/wind, classifies flood risk, updates active danger polygons (`WeatherAgentOutputSchema`). |
| **Fleet Tracker** | `src/agents/fleetTrackerAgent.ts` | Advances active vehicles along safe corridors via simulated GPS ticks and Firestore state, emitting arrival events. |
| **Supplier Discovery** | `src/agents/supplierDiscoveryAgent.ts` | Ranks regional depots + Google Places results by stock and distance, reserving units (`SupplierMatchResultSchema`). |
| **Route Safety** | `src/agents/routeSafetyAgent.ts` | Computes safest corridor avoiding flood polygons via Google Directions or bypass geometry, returning ETA & risk score, and auto-reroutes on flood surge. |
| **Order Coordinator** | `src/agents/orderCoordinatorAgent.ts` | Binds needs, supplies, routes, and nearest available vehicles into tracked orders (`Requested -> Matched -> In transit -> Delivered`). |
| **Orchestrator (Gemini)** | `src/agents/orchestratorAgent.ts` | Coordinates all agents using Gemini structured JSON + function calling (`OrchestratorPlanSchema`) with retry and deterministic fallback. |

---

## Google Services Used

1. **Gemini API** (`src/services/geminiService.ts`): Structured JSON orchestration plans, function calling declarations, and calm plain-language dispatch summaries with rate limiting and fallback.
2. **Google Maps Platform** (`src/services/mapsService.ts`, `src/components/dashboard/MissionMap.tsx`): Maps JavaScript API, Directions/Routes evaluation around danger polygons, Geocoding, and Places nearby discovery.
3. **Firebase** (`src/services/firebaseService.ts`, `firestore.rules`, `firebase.json`): Firestore realtime `onSnapshot` listeners, anonymous Auth, strict security rules, and Hosting headers (with full reactive local demo mode when Firebase env vars are omitted).
4. **Google Cloud Translation API** (`src/services/translationService.ts`): Dynamic translation of agent alerts and explanations into Hindi and Tamil with caching and local glossary fallback.
5. **Google Fonts** (`index.html`): `Orbitron`, `Space Grotesk`, `Noto Sans`, `Noto Sans Devanagari`, and `Noto Sans Tamil`.

---

## Setup & Local Run

```bash
npm install
cp .env.example .env.local
# Add your optional API keys in .env.local (never commit secrets)
npm run dev
```

The app ships with a **seeded Chennai flood scenario** (`src/data/chennaiSeed.ts`) and graceful offline/demo fallbacks so every flow works out of the box even without API keys.

### Environment Variables (`.env.example`)

- `VITE_GOOGLE_MAPS_API_KEY`: Google Maps JavaScript, Routes, Places, Geocoding key (restrict by HTTP referrer in Google Cloud Console).
- `VITE_GEMINI_API_KEY`: Gemini API key.
- `VITE_GEMINI_MODEL`: Defaults to `gemini-2.5-flash`.
- `VITE_GOOGLE_TRANSLATE_API_KEY`: Optional Cloud Translation v2 key.
- `VITE_FIREBASE_*`: Optional Firebase config for live Firestore sync.

---

## Security & Efficiency Highlights

- **Input Validation & XSS Protection**: All need requests validated with `zod` and stripped/escaped via `src/services/sanitize.ts`.
- **Rate Limiting & Caching**: TTL caches for weather/routes/translations and sliding-window rate limiters in `src/services/cache.ts`.
- **Security Rules & Headers**: Strict Firestore schema/auth rules in `firestore.rules` and security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`) in `firebase.json` and `vite.config.ts`.
- **Lazy Loading & Accessibility**: Three.js 3D globe and Google Map are lazy-loaded (`React.lazy` + `Suspense`), respect `prefers-reduced-motion` with 2D fallback, include semantic landmarks, skip-to-content link, ARIA live regions, and a screen-reader delivery list view.

---

## Testing

```bash
npm test
npm run build
npm run lint
```

### Test Report

- `npm test` (`vitest run`): **4 test files passed, 14 tests passed** (0 failures, 0 console errors):
  - `src/tests/routing.test.ts`: 4 passed (haversine distance, flood polygon intersection & bypass, Zod/XSS sanitization, TTL cache & rate limiter)
  - `src/tests/agents.test.ts`: 6 passed (Weather Monitor, Fleet Tracker, Supplier Discovery, Route Safety + auto-reroute, Order Coordinator, Orchestrator fallback)
  - `src/tests/orderFlow.integration.test.tsx`: 1 passed (SOS need report -> swarm dispatch -> `In transit` -> `Confirm Delivery` -> `Delivered`)
  - `src/tests/components.test.tsx`: 3 passed (EN/HI/TA language switcher + `localStorage` + `html[lang]`, semantic landmarks & screen-reader delivery list, SOS form validation & presets)
- `npm run lint`: passed with **0 errors, 0 warnings**.
- `npm run build` (`tsc -b && vite build`): succeeded cleanly with code-split chunks (`Globe3D`, `MissionMap`, `three`, `firebase`, `motion`).

---

## Known Limitations

- Client-side API keys (Google Maps / Gemini) are protected via HTTP referrer restrictions in production; for high-scale production deployments, proxy Gemini and Cloud Translation calls through Cloud Run or Firebase Functions.
- Simulated GPS telemetry advances every 4 seconds in demo mode until connected to live hardware GPS streams in Firestore.
