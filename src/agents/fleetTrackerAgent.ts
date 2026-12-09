import { z } from 'zod';
import { LatLng, SwarmLogEntry, Vehicle } from '../types/domain';
import { createSwarmLog } from './base';

export const FleetTickInputSchema = z.object({
  stepProgress: z.number().min(0.02).max(1).default(0.18)
});

export interface FleetTickResult {
  updatedVehicles: Vehicle[];
  completedOrderIds: string[];
  logs: SwarmLogEntry[];
}

function interpolateAlongPath(path: LatLng[], progress: number): { location: LatLng; headingDeg: number } {
  if (path.length === 0) return { location: { lat: 13.0827, lng: 80.2707 }, headingDeg: 0 };
  if (path.length === 1) return { location: path[0], headingDeg: 0 };

  const clamped = Math.min(1, Math.max(0, progress));
  const scaled = clamped * (path.length - 1);
  const idx = Math.min(path.length - 2, Math.floor(scaled));
  const localT = scaled - idx;

  const start = path[idx];
  const end = path[idx + 1];

  const lat = start.lat + (end.lat - start.lat) * localT;
  const lng = start.lng + (end.lng - start.lng) * localT;
  const headingDeg = Math.round(((Math.atan2(end.lng - start.lng, end.lat - start.lat) * 180) / Math.PI + 360) % 360);

  return {
    location: { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) },
    headingDeg
  };
}

/**
 * Fleet Tracker Agent: consumes simulated GPS stream + Firestore listener state,
 * advances active vehicles along their assigned safe route, and signals arrival.
 */
export function runFleetTrackerAgent(
  vehicles: Vehicle[],
  stepProgress = 0.2
): FleetTickResult {
  const completedOrderIds: string[] = [];
  const logs: SwarmLogEntry[] = [];

  const updatedVehicles = vehicles.map((vehicle) => {
    if (vehicle.status !== 'en_route' || vehicle.routePath.length < 2) {
      return vehicle;
    }

    const nextProgress = Math.min(1, Number((vehicle.routeProgress + stepProgress).toFixed(2)));
    const { location, headingDeg } = interpolateAlongPath(vehicle.routePath, nextProgress);

    if (nextProgress >= 1) {
      if (vehicle.assignedOrderId) {
        completedOrderIds.push(vehicle.assignedOrderId);
        logs.push(
          createSwarmLog({
            fromAgent: 'fleet',
            toAgent: 'order',
            kind: 'delivery',
            orderId: vehicle.assignedOrderId,
            summary: `${vehicle.callsign} arrived at drop-off destination and confirmed safe handover.`,
            detail: `Driver ${vehicle.driverName} completed route; vehicle returning to standby.`
          })
        );
      }
      return {
        ...vehicle,
        location,
        headingDeg,
        speedKmh: 0,
        status: 'available' as const,
        assignedOrderId: null,
        routePath: [],
        routeProgress: 0,
        updatedAt: new Date().toISOString()
      };
    }

    return {
      ...vehicle,
      location,
      headingDeg,
      speedKmh: 34,
      routeProgress: nextProgress,
      updatedAt: new Date().toISOString()
    };
  });

  return { updatedVehicles, completedOrderIds, logs };
}
