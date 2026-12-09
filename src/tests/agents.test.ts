import { beforeEach, describe, expect, it, vi } from 'vitest';
import { runFleetTrackerAgent } from '../agents/fleetTrackerAgent';
import { orchestrateNeedRequest } from '../agents/orchestratorAgent';
import { runOrderCoordinatorAgent } from '../agents/orderCoordinatorAgent';
import { rerouteAffectedDeliveries, runRouteSafetyAgent } from '../agents/routeSafetyAgent';
import { runSupplierDiscoveryAgent } from '../agents/supplierDiscoveryAgent';
import { runWeatherMonitorAgent } from '../agents/weatherMonitorAgent';
import {
  SEED_DANGER_ZONES,
  SEED_ORDERS,
  SEED_SUPPLIERS,
  SEED_VEHICLES,
  SEED_WEATHER
} from '../data/chennaiSeed';
import { clearRouteCache } from '../services/mapsService';
import { clearWeatherCache } from '../services/weatherService';

describe('ResQChain Multi-Agent Swarm Units', () => {
  beforeEach(() => {
    clearWeatherCache();
    clearRouteCache();
    vi.restoreAllMocks();
  });

  it('Weather Monitor Agent polls weather and flags active danger polygons', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          current: { temperature_2m: 26.8, rain: 48.2, wind_speed_10m: 50, weather_code: 95 }
        }),
        { status: 200 }
      )
    );

    const res = await runWeatherMonitorAgent(SEED_DANGER_ZONES, true);
    expect(res.output.snapshot.source).toBe('open_meteo');
    expect(res.output.snapshot.floodRisk).toBe('high');
    expect(res.output.flaggedZoneIds.length).toBeGreaterThanOrEqual(3);
    expect(res.logs[0].fromAgent).toBe('weather');
  });

  it('Fleet Tracker Agent advances active vehicles and emits delivery signal at completion', () => {
    const vehicles = structuredClone(SEED_VEHICLES);
    vehicles[0].routeProgress = 0.9;

    const tick = runFleetTrackerAgent(vehicles, 0.2);
    expect(tick.completedOrderIds).toContain('ord-seed-1');
    expect(tick.updatedVehicles[0].status).toBe('available');
    expect(tick.logs[0].kind).toBe('delivery');
  });

  it('Supplier Discovery Agent selects supplier with sufficient stock and deducts inventory', async () => {
    const res = await runSupplierDiscoveryAgent({
      suppliers: structuredClone(SEED_SUPPLIERS),
      category: 'water',
      quantity: 200,
      destination: { lat: 12.9815, lng: 80.218 }
    });

    expect(res.match.supplierId).not.toBeNull();
    expect(res.match.allocatedQuantity).toBe(200);
    expect(res.match.shortageQuantity).toBe(0);
    const chosen = res.updatedSuppliers.find((s) => s.id === res.match.supplierId)!;
    const orig = SEED_SUPPLIERS.find((s) => s.id === res.match.supplierId)!;
    expect(chosen.inventory.water).toBe(orig.inventory.water - 200);
  });

  it('Route Safety Agent bypasses active danger polygons and auto-reroutes affected orders', async () => {
    const routeRes = await runRouteSafetyAgent({
      origin: { lat: 13.0382, lng: 80.1565 },
      destination: { lat: 12.9815, lng: 80.23 },
      dangerZones: SEED_DANGER_ZONES
    });
    expect(routeRes.assessment.etaMinutes).toBeGreaterThan(0);
    expect(routeRes.assessment.riskScore).toBeLessThan(100);

    // Simulate surge intersecting seed order 1
    const surgeZones = [
      {
        id: 'dz-test-surge',
        name: 'Arcot Road Surge',
        severity: 'critical' as const,
        rainfallMm: 110,
        windKmh: 60,
        floodDepthCm: 120,
        active: true,
        updatedAt: new Date().toISOString(),
        polygon: [
          { lat: 13.06, lng: 80.17 },
          { lat: 13.06, lng: 80.22 },
          { lat: 13.02, lng: 80.22 },
          { lat: 13.02, lng: 80.17 }
        ]
      }
    ];
    const reroute = await rerouteAffectedDeliveries({
      orders: structuredClone(SEED_ORDERS),
      vehicles: structuredClone(SEED_VEHICLES),
      dangerZones: surgeZones
    });

    expect(reroute.logs.length).toBe(1);
    expect(reroute.updatedOrders[0].route?.rerouted).toBe(true);
  });

  it('Order Coordinator Agent assigns nearest available vehicle or queues when fleet is full', () => {
    const matched = runOrderCoordinatorAgent({
      orderId: 'ord-test-1',
      need: {
        requesterName: 'Test Desk',
        category: 'water',
        quantity: 200,
        locationName: 'Velachery Flood Zone',
        urgency: 'critical',
        notes: ''
      },
      destination: { lat: 12.9815, lng: 80.218 },
      supplierMatch: {
        supplierId: 'sup-guindy',
        supplierName: 'Guindy Relief Logistics Depot',
        allocatedQuantity: 200,
        shortageQuantity: 0,
        candidatesChecked: 4,
        reasoning: 'Stock verified'
      },
      supplierOrigin: { lat: 13.0067, lng: 80.209 },
      route: {
        origin: { lat: 13.0067, lng: 80.209 },
        destination: { lat: 12.9815, lng: 80.218 },
        waypoints: [
          { lat: 13.0067, lng: 80.209 },
          { lat: 12.9815, lng: 80.218 }
        ],
        distanceKm: 4.5,
        etaMinutes: 11,
        riskScore: 18,
        avoidedZones: [],
        rerouted: false,
        source: 'safe_corridor_fallback',
        summary: 'Clear corridor'
      },
      vehicles: structuredClone(SEED_VEHICLES),
      aiExplanation: 'Dispatched cleanly.'
    });

    expect(matched.order.status).toBe('In transit');
    expect(matched.assignedVehicle).not.toBeNull();
  });

  it('Orchestrator Agent coordinates end-to-end dispatch with Gemini fallback', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline test'));

    const res = await orchestrateNeedRequest({
      rawInput: {
        requesterName: 'Velachery Shelter',
        category: 'water',
        quantity: 200,
        locationName: 'Velachery Flood Zone, Chennai',
        urgency: 'critical',
        notes: 'Urgent clean drinking water'
      },
      weather: SEED_WEATHER,
      dangerZones: SEED_DANGER_ZONES,
      suppliers: structuredClone(SEED_SUPPLIERS),
      vehicles: structuredClone(SEED_VEHICLES)
    });

    expect(res.order.status).toBe('In transit');
    expect(res.order.vehicleCallsign).toBeTruthy();
    expect(res.plan.plainLanguageExplanation.length).toBeGreaterThan(10);
    expect(res.logs.length).toBeGreaterThanOrEqual(4);
  });
});
