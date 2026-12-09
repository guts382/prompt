import React, { useEffect, useMemo, useRef, useState } from 'react';
import { List, Map as MapIcon, Navigation, ShieldAlert, Truck, Warehouse } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CHENNAI_CENTER } from '../../data/chennaiSeed';
import { DangerZone, LatLng, ReliefOrder, Supplier, Vehicle } from '../../types/domain';

interface MissionMapProps {
  dangerZones: DangerZone[];
  suppliers: Supplier[];
  vehicles: Vehicle[];
  orders: ReliefOrder[];
  googleMapsLive: boolean;
}

const DARK_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#091224' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#040814' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#334155' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#061830' }] }
];

// Bounds around Chennai metropolitan relief corridor for tactical SVG projection
const BOUNDS = {
  minLat: 12.90,
  maxLat: 13.24,
  minLng: 79.92,
  maxLng: 80.36
};

function projectToSvg(pt: LatLng): { x: number; y: number } {
  const x = ((pt.lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 680 + 20;
  const y = (1 - (pt.lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 340 + 20;
  return {
    x: Math.min(700, Math.max(20, x)),
    y: Math.min(360, Math.max(20, y))
  };
}

const MissionMap: React.FC<MissionMapProps> = ({
  dangerZones,
  suppliers,
  vehicles,
  orders,
  googleMapsLive
}) => {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [mapsUnavailable, setMapsUnavailable] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const overlaysRef = useRef<{
    polygons: google.maps.Polygon[];
    polylines: google.maps.Polyline[];
    markers: google.maps.Marker[];
  }>({ polygons: [], polylines: [], markers: [] });

  useEffect(() => {
    const win = window as unknown as { gm_authFailure?: () => void };
    const prevHandler = win.gm_authFailure;
    win.gm_authFailure = () => {
      setMapsUnavailable(true);
    };
    return () => {
      win.gm_authFailure = prevHandler;
    };
  }, []);

  const canUseGoogleMap =
    googleMapsLive &&
    !mapsUnavailable &&
    typeof window !== 'undefined' &&
    Boolean(window.google?.maps?.Map);

  // Initialize Google Map once when ready
  useEffect(() => {
    if (viewMode !== 'map' || !canUseGoogleMap || !mapContainerRef.current) return;
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new window.google.maps.Map(mapContainerRef.current, {
        center: CHENNAI_CENTER,
        zoom: 11,
        styles: DARK_MAP_STYLES,
        disableDefaultUI: false,
        mapTypeControl: false,
        streetViewControl: false
      });
    }
  }, [canUseGoogleMap, viewMode]);

  // Sync danger polygons, safe routes, suppliers, and vehicles onto Google Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !canUseGoogleMap || viewMode !== 'map') return;

    overlaysRef.current.polygons.forEach((p) => p.setMap(null));
    overlaysRef.current.polylines.forEach((p) => p.setMap(null));
    overlaysRef.current.markers.forEach((m) => m.setMap(null));
    overlaysRef.current = { polygons: [], polylines: [], markers: [] };

    dangerZones
      .filter((z) => z.active)
      .forEach((zone) => {
        const polygon = new window.google.maps.Polygon({
          paths: zone.polygon,
          strokeColor: zone.severity === 'critical' ? '#f43f5e' : '#f59e0b',
          strokeOpacity: 0.9,
          strokeWeight: 2,
          fillColor: zone.severity === 'critical' ? '#f43f5e' : '#f59e0b',
          fillOpacity: 0.28,
          map
        });
        overlaysRef.current.polygons.push(polygon);
      });

    orders
      .filter((o) => o.status === 'In transit' && o.route)
      .forEach((order) => {
        const line = new window.google.maps.Polyline({
          path: order.route!.waypoints,
          geodesic: true,
          strokeColor: '#22d3ee',
          strokeOpacity: 0.9,
          strokeWeight: 4,
          map
        });
        overlaysRef.current.polylines.push(line);
      });

    suppliers.forEach((supplier) => {
      const marker = new window.google.maps.Marker({
        position: supplier.location,
        map,
        title: `${supplier.name} (${supplier.area})`,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 7,
          fillColor: '#10b981',
          fillOpacity: 1,
          strokeColor: '#ecfdf5',
          strokeWeight: 2
        }
      });
      overlaysRef.current.markers.push(marker);
    });

    vehicles.forEach((vehicle) => {
      const marker = new window.google.maps.Marker({
        position: vehicle.location,
        map,
        title: `${vehicle.callsign} (${vehicle.status})`,
        icon: {
          path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
          scale: 6,
          rotation: vehicle.headingDeg,
          fillColor: vehicle.status === 'en_route' ? '#22d3ee' : '#94a3b8',
          fillOpacity: 1,
          strokeColor: '#040814',
          strokeWeight: 1.5
        }
      });
      overlaysRef.current.markers.push(marker);
    });
  }, [canUseGoogleMap, dangerZones, orders, suppliers, vehicles, viewMode]);

  const activeRoutes = useMemo(
    () => orders.filter((o) => o.status === 'In transit' && o.route),
    [orders]
  );

  return (
    <section aria-labelledby="mission-map-heading" className="glass-panel rounded-2xl p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="mission-map-heading" className="font-display text-base font-bold text-white">
            {t('map.title')}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-500/80" />
              {t('map.legendDanger')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              {t('map.legendSupplier')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              {t('map.legendVehicle')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-cyan-300" />
              {t('map.legendRoute')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            aria-pressed={viewMode === 'map'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'map' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {t('actions.mapView')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            aria-pressed={viewMode === 'list'}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'list' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            {t('actions.accessibleList')}
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
            Accessible Corridor & Fleet Summary
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-200">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                Active Flood Polygons ({dangerZones.filter((z) => z.active).length})
              </p>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {dangerZones.map((z) => (
                  <li key={z.id} className="rounded-lg bg-slate-900 p-2">
                    <strong>{z.name}</strong> — {z.severity} ({z.rainfallMm} mm/hr, {z.floodDepthCm} cm depth)
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
                <Truck className="h-4 w-4" aria-hidden="true" />
                Relief Fleet ({vehicles.length})
              </p>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {vehicles.map((v) => (
                  <li key={v.id} className="rounded-lg bg-slate-900 p-2">
                    <strong>{v.callsign}</strong> ({v.driverName}) — {v.status} ·{' '}
                    {v.location.lat.toFixed(3)}, {v.location.lng.toFixed(3)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : canUseGoogleMap ? (
        <div
          ref={mapContainerRef}
          className="h-[390px] w-full overflow-hidden rounded-xl border border-cyan-500/25"
          aria-label="Google Map showing Chennai danger zones, supply hubs, and vehicles"
        />
      ) : (
        <div className="relative overflow-hidden rounded-xl border border-cyan-500/25 bg-slate-950/90">
          <svg
            viewBox="0 0 720 380"
            className="h-[390px] w-full"
            role="img"
            aria-label="Chennai relief tactical corridor map"
          >
            <defs>
              <pattern id="radarGrid" width="36" height="36" patternUnits="userSpaceOnUse">
                <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#1e293b" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="720" height="380" fill="url(#radarGrid)" />

            {/* Danger zone flood polygons */}
            {dangerZones
              .filter((z) => z.active)
              .map((zone) => {
                const points = zone.polygon
                  .map((pt) => {
                    const p = projectToSvg(pt);
                    return `${p.x},${p.y}`;
                  })
                  .join(' ');
                const center = projectToSvg(zone.polygon[0]);
                return (
                  <g key={zone.id}>
                    <polygon
                      points={points}
                      fill={zone.severity === 'critical' ? 'rgba(244,63,94,0.32)' : 'rgba(245,158,11,0.26)'}
                      stroke={zone.severity === 'critical' ? '#f43f5e' : '#f59e0b'}
                      strokeWidth="2"
                    />
                    <text x={center.x} y={center.y - 6} fill="#fecdd3" fontSize="10" fontWeight="600">
                      {zone.name}
                    </text>
                  </g>
                );
              })}

            {/* Safe delivery corridors */}
            {activeRoutes.map((order) => {
              const pts = order.route!.waypoints
                .map((pt) => {
                  const p = projectToSvg(pt);
                  return `${p.x},${p.y}`;
                })
                .join(' ');
              const dest = projectToSvg(order.destination);
              return (
                <g key={order.id}>
                  <polyline
                    points={pts}
                    fill="none"
                    stroke="#22d3ee"
                    strokeWidth="3"
                    strokeDasharray="6 4"
                  />
                  <circle cx={dest.x} cy={dest.y} r="6" fill="#f43f5e" stroke="#fff" strokeWidth="1.5" />
                </g>
              );
            })}

            {/* Suppliers */}
            {suppliers.map((sup) => {
              const p = projectToSvg(sup.location);
              return (
                <g key={sup.id}>
                  <circle cx={p.x} cy={p.y} r="7" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.5" />
                  <text x={p.x + 10} y={p.y + 4} fill="#a7f3d0" fontSize="10" fontWeight="600">
                    {sup.area}
                  </text>
                </g>
              );
            })}

            {/* Live Vehicles */}
            {vehicles.map((veh) => {
              const p = projectToSvg(veh.location);
              const enRoute = veh.status === 'en_route';
              return (
                <g key={veh.id}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={enRoute ? 9 : 6}
                    fill={enRoute ? '#22d3ee' : '#64748b'}
                    stroke="#040814"
                    strokeWidth="2"
                  />
                  <text x={p.x - 18} y={p.y - 12} fill="#e0f2fe" fontSize="10" fontWeight="700">
                    {veh.callsign.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/90 px-3 py-2 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              Tactical Chennai Basin Radar (Live coordinates & safe bypass corridors)
            </span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Warehouse className="h-3.5 w-3.5" aria-hidden="true" />
              {suppliers.length} hubs · {vehicles.length} vehicles
            </span>
          </div>
        </div>
      )}
    </section>
  );
};

export default MissionMap;
