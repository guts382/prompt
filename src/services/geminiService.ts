import {
  OrchestratorPlan,
  OrchestratorPlanSchema,
  ReliefOrder,
  RouteAssessment,
  SupplierMatchResult,
  WeatherSnapshot
} from '../types/domain';
import { RateLimiter } from './cache';
import { stripUnsafeMarkup } from './sanitize';

const geminiRateLimiter = new RateLimiter(20, 60_000);

export interface OrchestrationContext {
  order: ReliefOrder;
  weather: WeatherSnapshot;
  supplierMatch: SupplierMatchResult;
  route: RouteAssessment;
  vehicleCallsign: string | null;
}

export function hasGeminiKey(): boolean {
  const key = import.meta.env.VITE_GEMINI_API_KEY;
  return Boolean(key && !String(key).includes('your_'));
}

export function buildFallbackOrchestratorPlan(ctx: OrchestrationContext): OrchestratorPlan {
  const urgencyWeight = ctx.order.urgency === 'critical' ? 95 : ctx.order.urgency === 'high' ? 80 : 60;
  const riskPenalty = ctx.route.rerouted ? 6 : 0;
  const priorityScore = Math.min(100, urgencyWeight + riskPenalty);

  let selectedAction: OrchestratorPlan['selectedAction'] = 'dispatch_standard';
  if (!ctx.supplierMatch.supplierId || !ctx.vehicleCallsign) {
    selectedAction = 'escalate_wait';
  } else if (ctx.supplierMatch.shortageQuantity > 0) {
    selectedAction = 'split_supply';
  } else if (ctx.route.rerouted) {
    selectedAction = 'dispatch_rerouted';
  }

  const explanation =
    selectedAction === 'escalate_wait'
      ? `Order queued safely for ${ctx.order.locationName}. Waiting for next available vehicle or stock replenishment.`
      : `Dispatched ${ctx.vehicleCallsign} from ${ctx.supplierMatch.supplierName} with ${ctx.supplierMatch.allocatedQuantity} ${ctx.order.category} units. ${ctx.route.summary} Estimated arrival in ${ctx.route.etaMinutes} minutes.`;

  return {
    priorityScore,
    steps: [
      `Weather Monitor checked ${ctx.weather.locationName} (${ctx.weather.rainfallMmHr} mm/hr)`,
      `Supplier Discovery allocated ${ctx.supplierMatch.allocatedQuantity} units`,
      `Route Safety computed ${ctx.route.distanceKm} km corridor (risk ${ctx.route.riskScore}/100)`,
      `Order Coordinator assigned ${ctx.vehicleCallsign ?? 'pending fleet unit'}`
    ],
    selectedAction,
    plainLanguageExplanation: explanation,
    usedFallback: true
  };
}

/**
 * Calls the Gemini API with structured JSON output and function-calling tool definitions.
 * Falls back cleanly to deterministic swarm reasoning on missing key, rate limit, or API failure.
 */
export async function runGeminiOrchestrator(ctx: OrchestrationContext): Promise<OrchestratorPlan> {
  if (!hasGeminiKey() || !geminiRateLimiter.allow()) {
    return buildFallbackOrchestratorPlan(ctx);
  }

  const model = (import.meta.env.VITE_GEMINI_MODEL as string) || 'gemini-2.5-flash';
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const prompt = [
    'You are the ResQChain Emergency Swarm Orchestrator.',
    'Respond ONLY as valid JSON matching the schema.',
    'Explain the dispatch decision in calm, compassionate, plain language.',
    `Context: ${JSON.stringify({
      category: ctx.order.category,
      quantity: ctx.order.quantity,
      location: ctx.order.locationName,
      urgency: ctx.order.urgency,
      weatherRisk: ctx.weather.floodRisk,
      rainfallMmHr: ctx.weather.rainfallMmHr,
      supplier: ctx.supplierMatch.supplierName,
      allocated: ctx.supplierMatch.allocatedQuantity,
      shortage: ctx.supplierMatch.shortageQuantity,
      vehicle: ctx.vehicleCallsign,
      routeSummary: ctx.route.summary,
      etaMinutes: ctx.route.etaMinutes,
      riskScore: ctx.route.riskScore,
      rerouted: ctx.route.rerouted
    })}`
  ].join('\n');

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    tools: [
      {
        functionDeclarations: [
          {
            name: 'dispatch_relief_vehicle',
            description: 'Assigns a verified supplier batch and safe route to an emergency relief vehicle.',
            parameters: {
              type: 'OBJECT',
              properties: {
                vehicleCallsign: { type: 'STRING' },
                supplierName: { type: 'STRING' },
                etaMinutes: { type: 'INTEGER' }
              },
              required: ['vehicleCallsign', 'supplierName', 'etaMinutes']
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          priorityScore: { type: 'INTEGER' },
          steps: { type: 'ARRAY', items: { type: 'STRING' } },
          selectedAction: {
            type: 'STRING',
            enum: ['dispatch_standard', 'dispatch_rerouted', 'split_supply', 'escalate_wait']
          },
          plainLanguageExplanation: { type: 'STRING' }
        },
        required: ['priorityScore', 'steps', 'selectedAction', 'plainLanguageExplanation']
      }
    }
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!res.ok) continue;

      const payload = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = payload.candidates?.[0]?.content?.parts?.find((p) => p.text)?.text;
      if (!rawText) continue;

      const parsedJson = JSON.parse(rawText);
      const validated = OrchestratorPlanSchema.parse({
        ...parsedJson,
        plainLanguageExplanation: stripUnsafeMarkup(String(parsedJson.plainLanguageExplanation ?? '')),
        steps: Array.isArray(parsedJson.steps)
          ? parsedJson.steps.slice(0, 6).map((s: unknown) => stripUnsafeMarkup(String(s)))
          : ['Swarm plan verified'],
        usedFallback: false
      });

      return validated;
    } catch {
      // Retry once then fallback
    }
  }

  return buildFallbackOrchestratorPlan(ctx);
}
