import { z } from 'zod';

export type SupportedLanguage = 'en' | 'hi' | 'ta';

export const SupplyCategorySchema = z.enum(['water', 'food', 'medicine', 'blankets', 'fuel']);
export type SupplyCategory = z.infer<typeof SupplyCategorySchema>;

export const UrgencySchema = z.enum(['normal', 'high', 'critical']);
export type UrgencyLevel = z.infer<typeof UrgencySchema>;

export const OrderStatusSchema = z.enum(['Requested', 'Matched', 'In transit', 'Delivered']);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const AgentIdSchema = z.enum([
  'orchestrator',
  'weather',
  'fleet',
  'supplier',
  'route',
  'order'
]);
export type AgentId = z.infer<typeof AgentIdSchema>;

export interface LatLng {
  lat: number;
  lng: number;
}

export interface DangerZone {
  id: string;
  name: string;
  severity: 'moderate' | 'high' | 'critical';
  rainfallMm: number;
  windKmh: number;
  floodDepthCm: number;
  active: boolean;
  polygon: LatLng[];
  updatedAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  area: string;
  roadCorridor?: string;
  location: LatLng;
  inventory: Record<SupplyCategory, number>;
  shelterCapacity?: number;
  shelterOccupied?: number;
  verified: boolean;
  source: 'seed' | 'places';
  contactPhone: string;
}

export interface Vehicle {
  id: string;
  callsign: string;
  driverName: string;
  driverStatus?: 'on_duty' | 'standby' | 'break';
  vehicleType: '4x4_truck' | 'boat_carrier' | 'medical_van' | 'tanker';
  capacityUnits: number;
  status: 'available' | 'en_route' | 'delivering' | 'offline';
  location: LatLng;
  headingDeg: number;
  speedKmh: number;
  assignedOrderId: string | null;
  routePath: LatLng[];
  routeProgress: number;
  updatedAt: string;
}

export interface RouteAssessment {
  origin: LatLng;
  destination: LatLng;
  waypoints: LatLng[];
  distanceKm: number;
  etaMinutes: number;
  riskScore: number; // 0 (safest) to 100 (blocked)
  avoidedZones: string[];
  rerouted: boolean;
  source: 'google_routes' | 'safe_corridor_fallback';
  summary: string;
}

export interface ReliefOrder {
  id: string;
  requesterName: string;
  category: SupplyCategory;
  quantity: number;
  locationName: string;
  destination: LatLng;
  urgency: UrgencyLevel;
  status: OrderStatus;
  supplierId: string | null;
  supplierName: string | null;
  vehicleId: string | null;
  vehicleCallsign: string | null;
  route: RouteAssessment | null;
  etaMinutes: number | null;
  initialEtaMinutes?: number | null;
  riskScore: number | null;
  shelterCapacity?: number;
  shelterOccupied?: number;
  aiExplanation: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SwarmLogEntry {
  id: string;
  fromAgent: AgentId;
  toAgent: AgentId | 'all';
  kind: 'telemetry' | 'alert' | 'proposal' | 'decision' | 'delivery' | 'fallback';
  summary: string;
  detail?: string;
  orderId?: string;
  timestamp: string;
}

export interface WeatherSnapshot {
  locationName: string;
  rainfallMmHr: number;
  windKmh: number;
  temperatureC: number;
  condition: string;
  floodRisk: 'low' | 'moderate' | 'high' | 'critical';
  source: 'open_meteo' | 'demo_seed';
  fetchedAt: string;
}

export interface NeedRequestInput {
  requesterName: string;
  category: SupplyCategory;
  quantity: number;
  locationName: string;
  urgency: UrgencyLevel;
  notes?: string;
  destination?: LatLng;
}

export const NeedRequestInputSchema = z.object({
  requesterName: z.string().trim().min(2).max(80),
  category: SupplyCategorySchema,
  quantity: z.coerce.number().int().min(1).max(10000),
  locationName: z.string().trim().min(2).max(160),
  urgency: UrgencySchema,
  notes: z.string().trim().max(300).optional().default(''),
  destination: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180)
    })
    .optional()
});

// Typed Agent I/O Schemas
export const WeatherAgentOutputSchema = z.object({
  snapshot: z.object({
    locationName: z.string(),
    rainfallMmHr: z.number(),
    windKmh: z.number(),
    temperatureC: z.number(),
    condition: z.string(),
    floodRisk: z.enum(['low', 'moderate', 'high', 'critical']),
    source: z.enum(['open_meteo', 'demo_seed']),
    fetchedAt: z.string()
  }),
  flaggedZoneIds: z.array(z.string()),
  advisory: z.string()
});
export type WeatherAgentOutput = z.infer<typeof WeatherAgentOutputSchema>;

export const SupplierMatchResultSchema = z.object({
  supplierId: z.string().nullable(),
  supplierName: z.string().nullable(),
  allocatedQuantity: z.number().int().nonnegative(),
  shortageQuantity: z.number().int().nonnegative(),
  candidatesChecked: z.number().int().nonnegative(),
  reasoning: z.string()
});
export type SupplierMatchResult = z.infer<typeof SupplierMatchResultSchema>;

export const OrchestratorPlanSchema = z.object({
  priorityScore: z.number().min(1).max(100),
  steps: z.array(z.string()).min(1).max(6),
  selectedAction: z.enum(['dispatch_standard', 'dispatch_rerouted', 'split_supply', 'escalate_wait']),
  plainLanguageExplanation: z.string(),
  usedFallback: z.boolean()
});
export type OrchestratorPlan = z.infer<typeof OrchestratorPlanSchema>;

export interface SwarmMetrics {
  peopleHelped: number;
  deliveriesCompleted: number;
  suppliesMoved: number;
  activeAlerts: number;
}

export interface ServiceStatus {
  googleMaps: 'live' | 'demo';
  gemini: 'live' | 'demo';
  firebase: 'live' | 'demo';
  weather: 'live' | 'demo';
  translation: 'live' | 'demo';
}

export interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'warning';
  title: string;
  description: string;
}

export interface QuoteItem {
  id: string;
  text: Record<SupportedLanguage, string>;
  author: Record<SupportedLanguage, string>;
}
