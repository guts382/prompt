import { z } from 'zod';
import { computeSafeRoute, pathIntersectsZone } from '../services/mapsService';
import { DangerZone, LatLng, ReliefOrder, RouteAssessment, SwarmLogEntry, Vehicle } from '../types/domain';
import { createSwarmLog } from './base';

export const RouteSafetyInputSchema = z.object({
  origin: z.object({ lat: z.number(), lng: z.number() }),
  destination: z.object({ lat: z.number(), lng: z.number() })
});

export interface RouteSafetyResult {
  assessment: RouteAssessment;
  logs: SwarmLogEntry[];
}

/**
 * Route Safety Agent: calculates safest route around active flood polygons
 * with ETA and risk score, and dynamically re-routes in-transit vehicles on surge.
 */
export async function runRouteSafetyAgent(params: {
  origin: LatLng;
  destination: LatLng;
  dangerZones: DangerZone[];
  orderId?: string;
}): Promise<RouteSafetyResult> {
  const assessment = await computeSafeRoute(params.origin, params.destination, params.dangerZones);

  const logs: SwarmLogEntry[] = [
    createSwarmLog({
      fromAgent: 'route',
      toAgent: 'order',
      kind: assessment.rerouted ? 'alert' : 'proposal',
      orderId: params.orderId,
      summary: assessment.rerouted
        ? `Rerouted around ${assessment.avoidedZones.join(', ')} (ETA ${assessment.etaMinutes}m, risk ${assessment.riskScore}/100).`
        : `Verified safe corridor (${assessment.distanceKm} km, ETA ${assessment.etaMinutes}m, risk ${assessment.riskScore}/100).`,
      detail: assessment.summary
    })
  ];

  return { assessment, logs };
}

/**
 * Checks all active en-route vehicles/orders against newly updated danger zones
 * and re-routes any corridor that intersects an active flood polygon.
 */
export async function rerouteAffectedDeliveries(params: {
  orders: ReliefOrder[];
  vehicles: Vehicle[];
  dangerZones: DangerZone[];
}): Promise<{
  updatedOrders: ReliefOrder[];
  updatedVehicles: Vehicle[];
  logs: SwarmLogEntry[];
}> {
  const activeZones = params.dangerZones.filter((z) => z.active);
  const logs: SwarmLogEntry[] = [];
  const updatedOrders = [...params.orders];
  const updatedVehicles = [...params.vehicles];

  for (let i = 0; i < updatedOrders.length; i++) {
    const order = updatedOrders[i];
    if (order.status !== 'In transit' || !order.route || !order.vehicleId) continue;

    const hitsZone = activeZones.some((zone) => pathIntersectsZone(order.route!.waypoints, zone));
    if (!hitsZone) continue;

    const vehIdx = updatedVehicles.findIndex((v) => v.id === order.vehicleId);
    const currentOrigin = vehIdx >= 0 ? updatedVehicles[vehIdx].location : order.route.origin;
    const newRoute = await computeSafeRoute(currentOrigin, order.destination, activeZones);

    updatedOrders[i] = {
      ...order,
      route: { ...newRoute, rerouted: true },
      etaMinutes: newRoute.etaMinutes,
      riskScore: newRoute.riskScore,
      updatedAt: new Date().toISOString()
    };

    if (vehIdx >= 0) {
      updatedVehicles[vehIdx] = {
        ...updatedVehicles[vehIdx],
        routePath: newRoute.waypoints,
        routeProgress: 0.1,
        updatedAt: new Date().toISOString()
      };
    }

    logs.push(
      createSwarmLog({
        fromAgent: 'route',
        toAgent: 'fleet',
        kind: 'alert',
        orderId: order.id,
        summary: `Auto-rerouted ${order.vehicleCallsign ?? 'vehicle'} around newly flagged flood surge.`,
        detail: `New ETA: ${newRoute.etaMinutes} min · Risk score: ${newRoute.riskScore}/100.`
      })
    );
  }

  return { updatedOrders, updatedVehicles, logs };
}
