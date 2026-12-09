import { haversineKm } from '../services/mapsService';
import {
  LatLng,
  NeedRequestInput,
  ReliefOrder,
  RouteAssessment,
  SupplierMatchResult,
  SwarmLogEntry,
  Vehicle
} from '../types/domain';
import { createSwarmLog } from './base';

export interface OrderCoordinationResult {
  order: ReliefOrder;
  updatedVehicles: Vehicle[];
  assignedVehicle: Vehicle | null;
  logs: SwarmLogEntry[];
}

export function selectBestVehicle(
  vehicles: Vehicle[],
  origin: LatLng,
  quantity: number
): Vehicle | null {
  const available = vehicles.filter((v) => v.status === 'available');
  if (available.length === 0) return null;

  return [...available].sort((a, b) => {
    const aCapOk = a.capacityUnits >= quantity ? 1 : 0;
    const bCapOk = b.capacityUnits >= quantity ? 1 : 0;
    if (aCapOk !== bCapOk) return bCapOk - aCapOk;
    return haversineKm(a.location, origin) - haversineKm(b.location, origin);
  })[0];
}

/**
 * Order Coordinator Agent: binds a relief request, matched supplier, safe route,
 * and best available vehicle into a tracked delivery order.
 */
export function runOrderCoordinatorAgent(params: {
  orderId: string;
  need: NeedRequestInput;
  destination: LatLng;
  supplierMatch: SupplierMatchResult;
  supplierOrigin: LatLng;
  route: RouteAssessment;
  vehicles: Vehicle[];
  aiExplanation: string;
}): OrderCoordinationResult {
  const now = new Date().toISOString();
  const bestVehicle =
    params.supplierMatch.supplierId !== null
      ? selectBestVehicle(params.vehicles, params.supplierOrigin, params.supplierMatch.allocatedQuantity)
      : null;

  const status: ReliefOrder['status'] = bestVehicle
    ? 'In transit'
    : params.supplierMatch.supplierId
      ? 'Matched'
      : 'Requested';

  const order: ReliefOrder = {
    id: params.orderId,
    requesterName: params.need.requesterName,
    category: params.need.category,
    quantity: params.need.quantity,
    locationName: params.need.locationName,
    destination: params.destination,
    urgency: params.need.urgency,
    status,
    supplierId: params.supplierMatch.supplierId,
    supplierName: params.supplierMatch.supplierName,
    vehicleId: bestVehicle?.id ?? null,
    vehicleCallsign: bestVehicle?.callsign ?? null,
    route: params.route,
    etaMinutes: bestVehicle ? params.route.etaMinutes : null,
    riskScore: params.route.riskScore,
    aiExplanation: params.aiExplanation,
    notes: params.need.notes ?? '',
    createdAt: now,
    updatedAt: now
  };

  const updatedVehicles = params.vehicles.map((v) =>
    bestVehicle && v.id === bestVehicle.id
      ? {
          ...v,
          status: 'en_route' as const,
          assignedOrderId: params.orderId,
          routePath: params.route.waypoints,
          routeProgress: 0.08,
          speedKmh: 34,
          updatedAt: now
        }
      : v
  );

  const logs: SwarmLogEntry[] = [
    createSwarmLog({
      fromAgent: 'order',
      toAgent: 'fleet',
      kind: bestVehicle ? 'decision' : 'fallback',
      orderId: params.orderId,
      summary: bestVehicle
        ? `Assigned ${bestVehicle.callsign} (${bestVehicle.driverName}) to deliver ${params.supplierMatch.allocatedQuantity} ${params.need.category} to ${params.need.locationName}.`
        : `Order ${params.orderId} queued in '${status}' state; awaiting vehicle or stock clearance.`
    })
  ];

  return {
    order,
    updatedVehicles,
    assignedVehicle: bestVehicle,
    logs
  };
}
