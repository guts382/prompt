import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createSwarmLog } from '../agents/base';
import { runFleetTrackerAgent } from '../agents/fleetTrackerAgent';
import { orchestrateNeedRequest } from '../agents/orchestratorAgent';
import { rerouteAffectedDeliveries } from '../agents/routeSafetyAgent';
import { runWeatherMonitorAgent } from '../agents/weatherMonitorAgent';
import { SEED_WEATHER } from '../data/chennaiSeed';
import {
  appendSwarmLog,
  initFirebaseService,
  localDemoStore,
  saveDangerZones,
  saveOrder,
  saveSupplier,
  saveVehicle,
  subscribeDangerZones,
  subscribeOrders,
  subscribeSuppliers,
  subscribeSwarmLogs,
  subscribeVehicles
} from '../services/firebaseService';
import { hasGeminiKey } from '../services/geminiService';
import { clearRouteCache, hasGoogleMapsKey, loadGoogleMapsApi } from '../services/mapsService';
import { hasCloudTranslationKey } from '../services/translationService';
import {
  AgentId,
  DangerZone,
  NeedRequestInput,
  ReliefOrder,
  ServiceStatus,
  Supplier,
  SwarmLogEntry,
  SwarmMetrics,
  ToastMessage,
  Vehicle,
  WeatherSnapshot
} from '../types/domain';

export function useSwarmEngine() {
  const [dangerZones, setDangerZones] = useState<DangerZone[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [orders, setOrders] = useState<ReliefOrder[]>([]);
  const [swarmLogs, setSwarmLogs] = useState<SwarmLogEntry[]>([]);
  const [weather, setWeather] = useState<WeatherSnapshot>(SEED_WEATHER);
  const [activeAgents, setActiveAgents] = useState<AgentId[]>(['weather', 'fleet']);
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [serviceStatus, setServiceStatus] = useState<ServiceStatus>({
    googleMaps: hasGoogleMapsKey() ? 'live' : 'demo',
    gemini: hasGeminiKey() ? 'live' : 'demo',
    firebase: 'demo',
    weather: 'demo',
    translation: hasCloudTranslationKey() ? 'live' : 'demo'
  });

  const latestRef = useRef({ dangerZones, suppliers, vehicles, orders, weather });
  latestRef.current = { dangerZones, suppliers, vehicles, orders, weather };

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pulseAgents = useCallback((ids: AgentId[], durationMs = 2600) => {
    setActiveAgents((prev) => Array.from(new Set([...prev, ...ids])));
    setTimeout(() => {
      setActiveAgents((prev) => prev.filter((a) => !ids.includes(a) || a === 'weather' || a === 'fleet'));
    }, durationMs);
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Initialize Firebase listeners (or reactive local demo store) + Maps + Weather
  useEffect(() => {
    let active = true;
    const unsubs: Array<() => void> = [];

    (async () => {
      const fbMode = await initFirebaseService();
      if (!active) return;

      setServiceStatus((prev) => ({
        ...prev,
        firebase: fbMode
      }));

      unsubs.push(subscribeDangerZones(setDangerZones));
      unsubs.push(subscribeSuppliers(setSuppliers));
      unsubs.push(subscribeVehicles(setVehicles));
      unsubs.push(subscribeOrders(setOrders));
      unsubs.push(subscribeSwarmLogs(setSwarmLogs));
      setLoading(false);

      loadGoogleMapsApi()
        .then((mapsLoaded) => {
          if (active) {
            setServiceStatus((prev) => ({
              ...prev,
              googleMaps: mapsLoaded ? 'live' : 'demo'
            }));
          }
        })
        .catch(() => undefined);

      const weatherRes = await runWeatherMonitorAgent(localDemoStore.getSnapshot().dangerZones);
      if (!active) return;
      setWeather(weatherRes.output.snapshot);
      setServiceStatus((prev) => ({
        ...prev,
        weather: weatherRes.output.snapshot.source === 'open_meteo' ? 'live' : 'demo'
      }));
      await saveDangerZones(weatherRes.updatedZones);
      for (const log of weatherRes.logs) {
        await appendSwarmLog(log);
      }
    })();

    return () => {
      active = false;
      unsubs.forEach((u) => u());
    };
  }, []);

  // Simulated real-time GPS fleet stream (every 4 seconds)
  useEffect(() => {
    const timer = setInterval(async () => {
      const current = latestRef.current;
      const activeEnRoute = current.vehicles.some((v) => v.status === 'en_route');
      if (!activeEnRoute) return;

      const tick = runFleetTrackerAgent(current.vehicles, 0.22);
      for (const v of tick.updatedVehicles) {
        await saveVehicle(v);
      }

      if (tick.completedOrderIds.length > 0) {
        pulseAgents(['fleet', 'order']);
        for (const orderId of tick.completedOrderIds) {
          const existing = current.orders.find((o) => o.id === orderId);
          if (existing && existing.status !== 'Delivered') {
            const delivered: ReliefOrder = {
              ...existing,
              status: 'Delivered',
              etaMinutes: 0,
              updatedAt: new Date().toISOString()
            };
            await saveOrder(delivered);
            pushToast({
              tone: 'success',
              title: 'Relief Delivery Confirmed',
              description: `${existing.quantity} ${existing.category} reached ${existing.locationName}.`
            });
          }
        }
        for (const log of tick.logs) {
          await appendSwarmLog(log);
        }
      }
    }, 4000);

    return () => clearInterval(timer);
  }, [pulseAgents, pushToast]);

  const pollWeatherNow = useCallback(async () => {
    pulseAgents(['weather', 'route']);
    try {
      const res = await runWeatherMonitorAgent(latestRef.current.dangerZones, true);
      setWeather(res.output.snapshot);
      setWeatherError(null);
      setServiceStatus((prev) => ({
        ...prev,
        weather: res.output.snapshot.source === 'open_meteo' ? 'live' : 'demo'
      }));
      await saveDangerZones(res.updatedZones);
      for (const log of res.logs) {
        await appendSwarmLog(log);
      }
    } catch {
      setWeatherError('Weather poll paused; active regional telemetry remains online.');
    }
  }, [pulseAgents]);

  const submitNeedRequest = useCallback(
    async (rawInput: NeedRequestInput) => {
      setDispatching(true);
      pulseAgents(['orchestrator', 'supplier', 'route', 'order', 'fleet'], 4200);
      try {
        const current = latestRef.current;
        const result = await orchestrateNeedRequest({
          rawInput,
          weather: current.weather,
          dangerZones: current.dangerZones,
          suppliers: current.suppliers,
          vehicles: current.vehicles,
          enablePlacesLookup: serviceStatus.googleMaps === 'live'
        });

        for (const s of result.updatedSuppliers) {
          await saveSupplier(s);
        }
        for (const v of result.updatedVehicles) {
          await saveVehicle(v);
        }
        await saveOrder(result.order);
        for (const log of result.logs) {
          await appendSwarmLog(log);
        }

        pushToast({
          tone: 'success',
          title:
            result.order.status === 'In transit'
              ? `Dispatched ${result.order.vehicleCallsign}`
              : 'Relief Request Logged',
          description: result.plan.plainLanguageExplanation
        });
        return result.order;
      } finally {
        setDispatching(false);
      }
    },
    [pulseAgents, pushToast, serviceStatus.googleMaps]
  );

  const simulateFloodSurge = useCallback(async () => {
    pulseAgents(['weather', 'route', 'fleet', 'orchestrator'], 3500);
    clearRouteCache();

    const surgeZone: DangerZone = {
      id: 'dz-guindy-surge',
      name: 'Guindy-Saidapet Flash Surge',
      severity: 'critical',
      rainfallMm: 112,
      windKmh: 64,
      floodDepthCm: 130,
      active: true,
      updatedAt: new Date().toISOString(),
      polygon: [
        { lat: 13.035, lng: 80.205 },
        { lat: 13.035, lng: 80.228 },
        { lat: 13.012, lng: 80.228 },
        { lat: 13.012, lng: 80.205 }
      ]
    };

    const existing = latestRef.current.dangerZones.filter((z) => z.id !== surgeZone.id);
    const nextZones = [surgeZone, ...existing];
    await saveDangerZones(nextZones);

    await appendSwarmLog(
      createSwarmLog({
        fromAgent: 'weather',
        toAgent: 'route',
        kind: 'alert',
        summary: 'Flash flood surge detected near Saidapet bridge (112 mm/hr). Flagging danger polygon.',
        detail: 'Route Safety Agent evaluating active vehicle corridors for automatic bypass.'
      })
    );

    const rerouteResult = await rerouteAffectedDeliveries({
      orders: latestRef.current.orders,
      vehicles: latestRef.current.vehicles,
      dangerZones: nextZones
    });

    for (const o of rerouteResult.updatedOrders) {
      await saveOrder(o);
    }
    for (const v of rerouteResult.updatedVehicles) {
      await saveVehicle(v);
    }
    for (const log of rerouteResult.logs) {
      await appendSwarmLog(log);
    }

    pushToast({
      tone: 'warning',
      title: 'Flood Surge Detected & Rerouted',
      description:
        rerouteResult.logs.length > 0
          ? 'Swarm automatically rerouted active vehicles around the new Saidapet flood polygon.'
          : 'New flood zone added to safe-routing perimeter.'
    });
  }, [pulseAgents, pushToast]);

  const markOrderDelivered = useCallback(
    async (orderId: string) => {
      const order = latestRef.current.orders.find((o) => o.id === orderId);
      if (!order) return;

      const updated: ReliefOrder = {
        ...order,
        status: 'Delivered',
        etaMinutes: 0,
        updatedAt: new Date().toISOString()
      };
      await saveOrder(updated);

      if (order.vehicleId) {
        const veh = latestRef.current.vehicles.find((v) => v.id === order.vehicleId);
        if (veh) {
          await saveVehicle({
            ...veh,
            status: 'available',
            assignedOrderId: null,
            routePath: [],
            routeProgress: 0,
            speedKmh: 0,
            updatedAt: new Date().toISOString()
          });
        }
      }

      await appendSwarmLog(
        createSwarmLog({
          fromAgent: 'order',
          toAgent: 'all',
          kind: 'delivery',
          orderId,
          summary: `Confirmed delivery of ${order.quantity} ${order.category} at ${order.locationName}.`,
          detail: 'Every delivery is a hand held in the dark.'
        })
      );

      pushToast({
        tone: 'success',
        title: 'Delivery Completed',
        description: `${order.locationName} received ${order.quantity} ${order.category}.`
      });
    },
    [pushToast]
  );

  const resetDemoScenario = useCallback(() => {
    clearRouteCache();
    localDemoStore.resetDemo();
    pushToast({
      tone: 'info',
      title: 'Chennai Flood Scenario Reset',
      description: 'Restored initial danger zones, suppliers, fleet, and orders.'
    });
  }, [pushToast]);

  const metrics: SwarmMetrics = useMemo(() => {
    const delivered = orders.filter((o) => o.status === 'Delivered');
    const suppliesMoved = orders.reduce((sum, o) => sum + o.quantity, 0);
    const peopleHelped = delivered.reduce((sum, o) => sum + o.quantity * 3, 240);
    return {
      peopleHelped,
      deliveriesCompleted: delivered.length,
      suppliesMoved,
      activeAlerts: dangerZones.filter((z) => z.active).length
    };
  }, [dangerZones, orders]);

  return {
    dangerZones,
    suppliers,
    vehicles,
    orders,
    swarmLogs,
    weather,
    activeAgents,
    loading,
    dispatching,
    isOffline,
    weatherError,
    toasts,
    serviceStatus,
    metrics,
    dismissToast,
    pollWeatherNow,
    submitNeedRequest,
    simulateFloodSurge,
    markOrderDelivered,
    resetDemoScenario
  };
}
