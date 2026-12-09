# ResQChain – Key Prompts & Agent Design Notes

This file documents the core system and AI orchestration prompts used in ResQChain.

## 1. Orchestrator Agent Prompt (Gemini Structured JSON + Function Calling)

Used in `src/services/geminiService.ts`:

```text
You are the ResQChain Emergency Swarm Orchestrator.
Respond ONLY as valid JSON matching the schema.
Explain the dispatch decision in calm, compassionate, plain language.
Context: {
  category, quantity, location, urgency,
  weatherRisk, rainfallMmHr,
  supplier, allocated, shortage,
  vehicle, routeSummary, etaMinutes, riskScore, rerouted
}
```

Function declaration supplied to Gemini:
- `dispatch_relief_vehicle(vehicleCallsign, supplierName, etaMinutes)`

Structured output schema:
- `priorityScore` (integer 1–100)
- `steps` (array of coordination steps)
- `selectedAction` (`dispatch_standard | dispatch_rerouted | split_supply | escalate_wait`)
- `plainLanguageExplanation` (calm plain-language explanation)

## 2. Multi-Agent Coordination Flow

1. **Weather Monitor Agent** (`src/agents/weatherMonitorAgent.ts`): Polls Open-Meteo for rainfall/wind/flood risk and updates danger polygons.
2. **Supplier Discovery Agent** (`src/agents/supplierDiscoveryAgent.ts`): Scores regional seed depots and Google Places candidates by stock coverage and proximity.
3. **Route Safety Agent** (`src/agents/routeSafetyAgent.ts`): Calls Google Maps Routes/Directions or polygon-avoidance fallback to compute ETA, risk score, and automatic flood-surge reroutes.
4. **Order Coordinator Agent** (`src/agents/orderCoordinatorAgent.ts`): Matches Need -> Supply -> Available Vehicle and initializes the tracked delivery lifecycle (`Requested -> Matched -> In transit -> Delivered`).
5. **Fleet Tracker Agent** (`src/agents/fleetTrackerAgent.ts`): Consumes simulated GPS ticks + Firestore listeners to move vehicles along safe corridors and confirm handover.

## 3. Multilingual & Humanity Prompts

- Locale strings in `src/i18n/locales/{en,hi,ta}.json` keep microcopy calm, clear, and reassuring.
- Dynamic agent messages and explanations are translated via `src/services/translationService.ts` using Google Cloud Translation API with cached offline dictionary fallback.
