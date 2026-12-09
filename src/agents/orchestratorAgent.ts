import { CHENNAI_CENTER } from '../data/chennaiSeed';
import { runGeminiOrchestrator } from '../services/geminiService';
import { geocodeLocation } from '../services/mapsService';
import { validateNeedRequest } from '../services/sanitize';
import {
  DangerZone,
  NeedRequestInput,
  OrchestratorPlan,
  ReliefOrder,
  Supplier,
  SwarmLogEntry,
  Vehicle,
  WeatherSnapshot
} from '../types/domain';
import { createSwarmLog } from './base';
import { runOrderCoordinatorAgent, selectBestVehicle } from './orderCoordinatorAgent';
import { runRouteSafetyAgent } from './routeSafetyAgent';
import { runSupplierDiscoveryAgent } from './supplierDiscoveryAgent';

export interface OrchestrateNeedResult {
  order: ReliefOrder;
  plan: OrchestratorPlan;
  updatedSuppliers: Supplier[];
  updatedVehicles: Vehicle[];
  logs: SwarmLogEntry[];
}

/**
 * Orchestrator Agent (Gemini): coordinates Weather, Supplier, Route Safety,
 * Order Coordinator, and Fleet agents in sequence with retries and fallbacks.
 */
export async function orchestrateNeedRequest(params: {
  rawInput: NeedRequestInput;
  weather: WeatherSnapshot;
  dangerZones: DangerZone[];
  suppliers: Supplier[];
  vehicles: Vehicle[];
  enablePlacesLookup?: boolean;
}): Promise<OrchestrateNeedResult> {
  const need = validateNeedRequest(params.rawInput);
  const orderId = `ord-${Date.now().toString(36)}`;
  const logs: SwarmLogEntry[] = [];

  logs.push(
    createSwarmLog({
      fromAgent: 'orchestrator',
      toAgent: 'all',
      kind: 'telemetry',
      orderId,
      summary: `Received ${need.urgency.toUpperCase()} request: ${need.quantity} ${need.category} for ${need.locationName}.`,
      detail: 'Delegating to Supplier Discovery, Route Safety, and Order Coordinator agents.'
    })
  );

  const destination = need.destination ?? (await geocodeLocation(need.locationName));

  const supplierResult = await runSupplierDiscoveryAgent({
    suppliers: params.suppliers,
    category: need.category,
    quantity: need.quantity,
    destination,
    enablePlacesLookup: params.enablePlacesLookup
  });
  logs.push(...supplierResult.logs);

  const chosenSupplier = supplierResult.updatedSuppliers.find(
    (s) => s.id === supplierResult.match.supplierId
  );
  const origin = chosenSupplier?.location ?? CHENNAI_CENTER;

  const routeResult = await runRouteSafetyAgent({
    origin,
    destination,
    dangerZones: params.dangerZones,
    orderId
  });
  logs.push(...routeResult.logs);

  const selectedVehicle =
    supplierResult.match.supplierId !== null
      ? selectBestVehicle(params.vehicles, origin, supplierResult.match.allocatedQuantity)
      : null;
  const provisionalOrder: ReliefOrder = {
    id: orderId,
    requesterName: need.requesterName,
    category: need.category,
    quantity: need.quantity,
    locationName: need.locationName,
    destination,
    urgency: need.urgency,
    status: 'Requested',
    supplierId: supplierResult.match.supplierId,
    supplierName: supplierResult.match.supplierName,
    vehicleId: selectedVehicle?.id ?? null,
    vehicleCallsign: selectedVehicle?.callsign ?? null,
    route: routeResult.assessment,
    etaMinutes: routeResult.assessment.etaMinutes,
    riskScore: routeResult.assessment.riskScore,
    aiExplanation: '',
    notes: need.notes ?? '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const plan = await runGeminiOrchestrator({
    order: provisionalOrder,
    weather: params.weather,
    supplierMatch: supplierResult.match,
    route: routeResult.assessment,
    vehicleCallsign: selectedVehicle?.callsign ?? null
  });

  const coordinated = runOrderCoordinatorAgent({
    orderId,
    need,
    destination,
    supplierMatch: supplierResult.match,
    supplierOrigin: origin,
    route: routeResult.assessment,
    vehicles: params.vehicles,
    aiExplanation: plan.plainLanguageExplanation
  });
  logs.push(...coordinated.logs);

  logs.push(
    createSwarmLog({
      fromAgent: 'orchestrator',
      toAgent: 'all',
      kind: plan.usedFallback ? 'fallback' : 'decision',
      orderId,
      summary: plan.plainLanguageExplanation,
      detail: `Priority ${plan.priorityScore}/100 · Action: ${plan.selectedAction}`
    })
  );

  return {
    order: coordinated.order,
    plan,
    updatedSuppliers: supplierResult.updatedSuppliers,
    updatedVehicles: coordinated.updatedVehicles,
    logs
  };
}
