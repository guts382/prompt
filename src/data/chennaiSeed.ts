import {
  DangerZone,
  LatLng,
  QuoteItem,
  ReliefOrder,
  Supplier,
  SwarmLogEntry,
  Vehicle,
  WeatherSnapshot
} from '../types/domain';

export const CHENNAI_CENTER: LatLng = { lat: 13.0827, lng: 80.2707 };

export const CHENNAI_LANDMARKS: Array<{ label: string; coords: LatLng }> = [
  { label: 'Velachery 100ft Bypass Relief Camp, Chennai', coords: { lat: 12.9815, lng: 80.218 } },
  { label: 'Corporation School Camp, T. Nagar, Chennai', coords: { lat: 13.0418, lng: 80.2341 } },
  { label: 'GST Road Tambaram Shelter Hub, Chennai', coords: { lat: 12.9249, lng: 80.1 } },
  { label: 'Sardar Patel Road Adyar Camp, Chennai', coords: { lat: 13.0067, lng: 80.257 } },
  { label: 'Ennore High Road Coastal Camp, Chennai', coords: { lat: 13.2016, lng: 80.3204 } },
  { label: 'Anna Nagar Tower Community Shelter, Chennai', coords: { lat: 13.085, lng: 80.2101 } }
];

export const SEED_DANGER_ZONES: DangerZone[] = [
  {
    id: 'dz-velachery',
    name: 'Velachery 100ft Bypass Basin',
    severity: 'critical',
    rainfallMm: 94,
    windKmh: 58,
    floodDepthCm: 115,
    active: true,
    updatedAt: '2026-12-09T06:00:00Z',
    polygon: [
      { lat: 12.994, lng: 80.205 },
      { lat: 12.996, lng: 80.236 },
      { lat: 12.971, lng: 80.239 },
      { lat: 12.968, lng: 80.206 }
    ]
  },
  {
    id: 'dz-adyar-basin',
    name: 'Adyar Kotturpuram Bridge Surge',
    severity: 'high',
    rainfallMm: 72,
    windKmh: 49,
    floodDepthCm: 78,
    active: true,
    updatedAt: '2026-12-09T06:02:00Z',
    polygon: [
      { lat: 13.021, lng: 80.244 },
      { lat: 13.022, lng: 80.273 },
      { lat: 12.999, lng: 80.274 },
      { lat: 12.998, lng: 80.245 }
    ]
  },
  {
    id: 'dz-ennore',
    name: 'Ennore Express Corridor Belt',
    severity: 'moderate',
    rainfallMm: 51,
    windKmh: 44,
    floodDepthCm: 45,
    active: true,
    updatedAt: '2026-12-09T06:04:00Z',
    polygon: [
      { lat: 13.224, lng: 80.308 },
      { lat: 13.224, lng: 80.336 },
      { lat: 13.194, lng: 80.336 },
      { lat: 13.194, lng: 80.308 }
    ]
  }
];

export const SEED_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-guindy',
    name: 'Guindy Kathipara Relief Depot',
    area: 'Guindy Industrial Estate',
    roadCorridor: 'GST Road / Kathipara Flyover',
    location: { lat: 13.0067, lng: 80.209 },
    inventory: { water: 620, food: 410, medicine: 180, blankets: 290, fuel: 150 },
    shelterCapacity: 400,
    shelterOccupied: 290,
    verified: true,
    source: 'seed',
    contactPhone: '+91-44-2250-1104'
  },
  {
    id: 'sup-ambattur',
    name: 'Ambattur Humanitarian Warehouse',
    area: 'Ambattur Estate West',
    roadCorridor: 'MTH Road / Inner Ring Road',
    location: { lat: 13.1143, lng: 80.1548 },
    inventory: { water: 950, food: 720, medicine: 240, blankets: 510, fuel: 300 },
    shelterCapacity: 600,
    shelterOccupied: 340,
    verified: true,
    source: 'seed',
    contactPhone: '+91-44-2625-8820'
  },
  {
    id: 'sup-sriperumbudur',
    name: 'Sriperumbudur Medical & Cold Chain',
    area: 'NH-48 Logistics Park',
    roadCorridor: 'Chennai-Bengaluru Highway (NH-48)',
    location: { lat: 12.9675, lng: 79.9419 },
    inventory: { water: 400, food: 300, medicine: 540, blankets: 200, fuel: 420 },
    shelterCapacity: 250,
    shelterOccupied: 110,
    verified: true,
    source: 'seed',
    contactPhone: '+91-44-2716-3390'
  },
  {
    id: 'sup-porur',
    name: 'Porur Community Kitchen & Water Bank',
    area: 'Porur Mount-Poonamallee Road',
    roadCorridor: 'Arcot Road / Bypass Corridor',
    location: { lat: 13.0382, lng: 80.1565 },
    inventory: { water: 520, food: 640, medicine: 95, blankets: 340, fuel: 110 },
    shelterCapacity: 350,
    shelterOccupied: 265,
    verified: true,
    source: 'seed',
    contactPhone: '+91-44-2476-4412'
  }
];

export const SEED_VEHICLES: Vehicle[] = [
  {
    id: 'veh-rq101',
    callsign: 'RQ-101 Kaveri',
    driverName: 'Aravind S.',
    driverStatus: 'on_duty',
    vehicleType: '4x4_truck',
    capacityUnits: 450,
    status: 'en_route',
    location: { lat: 13.028, lng: 80.188 },
    headingDeg: 112,
    speedKmh: 36,
    assignedOrderId: 'ord-seed-1',
    routePath: [
      { lat: 13.0382, lng: 80.1565 },
      { lat: 13.032, lng: 80.189 },
      { lat: 13.0418, lng: 80.2341 }
    ],
    routeProgress: 0.45,
    updatedAt: '2026-12-09T06:08:00Z'
  },
  {
    id: 'veh-rq104',
    callsign: 'RQ-104 Vaigai',
    driverName: 'Meenakshi R.',
    driverStatus: 'standby',
    vehicleType: 'boat_carrier',
    capacityUnits: 320,
    status: 'available',
    location: { lat: 13.009, lng: 80.207 },
    headingDeg: 85,
    speedKmh: 0,
    assignedOrderId: null,
    routePath: [],
    routeProgress: 0,
    updatedAt: '2026-12-09T06:08:00Z'
  },
  {
    id: 'veh-rq108',
    callsign: 'RQ-108 Lifeline',
    driverName: 'Karthik V.',
    driverStatus: 'standby',
    vehicleType: 'medical_van',
    capacityUnits: 260,
    status: 'available',
    location: { lat: 13.085, lng: 80.175 },
    headingDeg: 140,
    speedKmh: 0,
    assignedOrderId: null,
    routePath: [],
    routeProgress: 0,
    updatedAt: '2026-12-09T06:08:00Z'
  },
  {
    id: 'veh-rq112',
    callsign: 'RQ-112 Horizon',
    driverName: 'Farhan A.',
    driverStatus: 'standby',
    vehicleType: 'tanker',
    capacityUnits: 600,
    status: 'available',
    location: { lat: 13.112, lng: 80.158 },
    headingDeg: 95,
    speedKmh: 0,
    assignedOrderId: null,
    routePath: [],
    routeProgress: 0,
    updatedAt: '2026-12-09T06:08:00Z'
  }
];

export const SEED_ORDERS: ReliefOrder[] = [
  {
    id: 'ord-seed-1',
    requesterName: 'Corporation School Camp, T. Nagar',
    category: 'food',
    quantity: 180,
    locationName: 'Venkatanarayana Rd, T. Nagar Camp, Chennai',
    destination: { lat: 13.0418, lng: 80.2341 },
    urgency: 'high',
    status: 'In transit',
    supplierId: 'sup-porur',
    supplierName: 'Porur Community Kitchen & Water Bank',
    vehicleId: 'veh-rq101',
    vehicleCallsign: 'RQ-101 Kaveri',
    route: {
      origin: { lat: 13.0382, lng: 80.1565 },
      destination: { lat: 13.0418, lng: 80.2341 },
      waypoints: [
        { lat: 13.0382, lng: 80.1565 },
        { lat: 13.044, lng: 80.194 },
        { lat: 13.0418, lng: 80.2341 }
      ],
      distanceKm: 10.4,
      etaMinutes: 18,
      riskScore: 16,
      avoidedZones: ['Adyar Kotturpuram Bridge Surge'],
      rerouted: false,
      source: 'safe_corridor_fallback',
      summary: 'Elevated Arcot Road corridor clear of Adyar waterlogging.'
    },
    etaMinutes: 18,
    initialEtaMinutes: 28,
    riskScore: 16,
    shelterCapacity: 320,
    shelterOccupied: 256,
    aiExplanation:
      'Matched 180 hot meal kits from Porur Community Kitchen via RQ-101 Kaveri using elevated Arcot Road to avoid Adyar waterlogging.',
    notes: 'Priority for 65 elderly residents and infants at T. Nagar Relief Camp.',
    createdAt: '2026-12-09T05:54:00Z',
    updatedAt: '2026-12-09T06:05:00Z'
  },
  {
    id: 'ord-seed-2',
    requesterName: 'Anna Nagar Tower Shelter Team',
    category: 'blankets',
    quantity: 120,
    locationName: '2nd Avenue, Anna Nagar Shelter, Chennai',
    destination: { lat: 13.085, lng: 80.2101 },
    urgency: 'normal',
    status: 'Delivered',
    supplierId: 'sup-ambattur',
    supplierName: 'Ambattur Humanitarian Warehouse',
    vehicleId: 'veh-rq112',
    vehicleCallsign: 'RQ-112 Horizon',
    route: {
      origin: { lat: 13.1143, lng: 80.1548 },
      destination: { lat: 13.085, lng: 80.2101 },
      waypoints: [
        { lat: 13.1143, lng: 80.1548 },
        { lat: 13.099, lng: 80.184 },
        { lat: 13.085, lng: 80.2101 }
      ],
      distanceKm: 8.2,
      etaMinutes: 0,
      riskScore: 11,
      avoidedZones: [],
      rerouted: false,
      source: 'safe_corridor_fallback',
      summary: 'Dry arterial corridor via MTH Road and Inner Ring Road.'
    },
    etaMinutes: 0,
    initialEtaMinutes: 22,
    riskScore: 11,
    shelterCapacity: 280,
    shelterOccupied: 195,
    aiExplanation:
      'Delivered 120 thermal blankets safely to Anna Nagar shelter ahead of evening rain squalls.',
    notes: 'Handed over to shelter coordinator Priya N.',
    createdAt: '2026-12-09T05:10:00Z',
    updatedAt: '2026-12-09T05:45:00Z'
  }
];

export const SEED_WEATHER: WeatherSnapshot = {
  locationName: 'Chennai Metropolitan Basin',
  rainfallMmHr: 42.5,
  windKmh: 46,
  temperatureC: 26.4,
  condition: 'Heavy monsoon squalls',
  floodRisk: 'high',
  source: 'demo_seed',
  fetchedAt: '2026-12-09T06:08:00Z'
};

export const SEED_SWARM_LOGS: SwarmLogEntry[] = [
  {
    id: 'log-1',
    fromAgent: 'weather',
    toAgent: 'route',
    kind: 'alert',
    summary: 'Flagged 3 active flood polygons across Velachery 100ft Bypass, Adyar Kotturpuram, and Ennore.',
    detail: 'Rainfall intensity at 42.5 mm/hr; low-lying underpasses marked high risk.',
    timestamp: '2026-12-09T06:03:00Z'
  },
  {
    id: 'log-2',
    fromAgent: 'supplier',
    toAgent: 'order',
    kind: 'telemetry',
    summary: 'Verified 4 regional supply hubs holding 2,490 water kits and 1,055 medical packs.',
    detail: 'Guindy Kathipara, Ambattur, Sriperumbudur NH-48, and Porur hubs online.',
    timestamp: '2026-12-09T06:04:00Z'
  },
  {
    id: 'log-3',
    fromAgent: 'orchestrator',
    toAgent: 'all',
    kind: 'decision',
    summary: 'Dispatched RQ-101 Kaveri with 180 meal kits via Arcot Road to T. Nagar Corporation School Camp.',
    detail: 'Safe corridor verified around Adyar Kotturpuram surge zone (risk score 16/100).',
    orderId: 'ord-seed-1',
    timestamp: '2026-12-09T06:05:00Z'
  }
];

export const HUMANITY_QUOTES: QuoteItem[] = [
  {
    id: 'q1',
    text: {
      en: 'When rising waters divide our streets, compassion builds the bridge.',
      hi: 'जब बढ़ता पानी हमारी सड़कों को बाँट देता है, तब करुणा ही पुल बनाती है।',
      ta: 'வெள்ளம் நம் தெருக்களைப் பிரிக்கும்போது, கருணையே பாலமாக மாறுகிறது.'
    },
    author: {
      en: 'ResQChain Field Charter',
      hi: 'रेस्क्यूचेन सेवा संकल्प',
      ta: 'ரெஸ்க்யூசெயின் சேவை நெறி'
    }
  },
  {
    id: 'q2',
    text: {
      en: 'No family waits in the dark alone when neighbors link hands across the storm.',
      hi: 'जब तूफ़ान में पड़ोसी हाथ थाम लेते हैं, तो कोई परिवार अंधेरे में अकेला नहीं रहता।',
      ta: 'புயலில் அயலார் கைகோர்க்கும்போது, எந்தக் குடும்பமும் இருளில் தனித்திருப்பதில்லை.'
    },
    author: {
      en: 'Community Relief Network',
      hi: 'सामुदायिक राहत नेटवर्क',
      ta: 'சமூக நிவாரண வலைப்பின்னல்'
    }
  },
  {
    id: 'q3',
    text: {
      en: 'A single bottle of clean water delivered in time carries the strength of a thousand hearts.',
      hi: 'समय पर पहुँची स्वच्छ पानी की एक बोतल में हज़ारों दिलों की शक्ति होती है।',
      ta: 'நேரத்தில் சென்றடையும் ஒரு குடிநீர் பாட்டிலில் ஆயிரம் இதயங்களின் வலிமை உள்ளது.'
    },
    author: {
      en: 'Chennai Volunteer Corps',
      hi: 'चेन्नई स्वयंसेवक दल',
      ta: 'சென்னை தன்னார்வலர் படை'
    }
  }
];

export const GLOBE_HUBS: Array<{
  id: string;
  label: string;
  lat: number;
  lng: number;
  kind: 'supplier' | 'disaster' | 'vehicle';
}> = [
  { id: 'gh-chennai', label: 'Chennai Flood Zone', lat: 13.08, lng: 80.27, kind: 'disaster' },
  { id: 'gh-bengaluru', label: 'Bengaluru Medical Hub', lat: 12.97, lng: 77.59, kind: 'supplier' },
  { id: 'gh-hyderabad', label: 'Hyderabad Cold Chain', lat: 17.38, lng: 78.48, kind: 'supplier' },
  { id: 'gh-kochi', label: 'Kochi Maritime Fleet', lat: 9.93, lng: 76.26, kind: 'vehicle' },
  { id: 'gh-mumbai', label: 'Mumbai Airlift Depot', lat: 19.07, lng: 72.87, kind: 'supplier' },
  { id: 'gh-delhi', label: 'NDMA National Command', lat: 28.61, lng: 77.2, kind: 'vehicle' },
  { id: 'gh-kolkata', label: 'Kolkata River Rescue', lat: 22.57, lng: 88.36, kind: 'vehicle' }
];
