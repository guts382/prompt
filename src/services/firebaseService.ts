import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  onSnapshot,
  setDoc,
  updateDoc,
  Firestore,
  query,
  orderBy,
  limit
} from 'firebase/firestore';
import {
  SEED_DANGER_ZONES,
  SEED_ORDERS,
  SEED_SUPPLIERS,
  SEED_SWARM_LOGS,
  SEED_VEHICLES
} from '../data/chennaiSeed';
import {
  DangerZone,
  ReliefOrder,
  Supplier,
  SwarmLogEntry,
  Vehicle
} from '../types/domain';

export interface RealtimeStateSnapshot {
  dangerZones: DangerZone[];
  suppliers: Supplier[];
  vehicles: Vehicle[];
  orders: ReliefOrder[];
  swarmLogs: SwarmLogEntry[];
  mode: 'live' | 'demo';
}

type Listener<T> = (items: T[]) => void;

function hasValidFirebaseConfig(): boolean {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  return Boolean(
    apiKey &&
      projectId &&
      !String(apiKey).includes('your_') &&
      !String(projectId).includes('your_')
  );
}

class LocalRealtimeStore {
  private dangerZones: DangerZone[] = structuredClone(SEED_DANGER_ZONES);
  private suppliers: Supplier[] = structuredClone(SEED_SUPPLIERS);
  private vehicles: Vehicle[] = structuredClone(SEED_VEHICLES);
  private orders: ReliefOrder[] = structuredClone(SEED_ORDERS);
  private swarmLogs: SwarmLogEntry[] = structuredClone(SEED_SWARM_LOGS);

  private zoneListeners = new Set<Listener<DangerZone>>();
  private supplierListeners = new Set<Listener<Supplier>>();
  private vehicleListeners = new Set<Listener<Vehicle>>();
  private orderListeners = new Set<Listener<ReliefOrder>>();
  private logListeners = new Set<Listener<SwarmLogEntry>>();

  subscribeDangerZones(cb: Listener<DangerZone>): () => void {
    this.zoneListeners.add(cb);
    cb([...this.dangerZones]);
    return () => this.zoneListeners.delete(cb);
  }

  subscribeSuppliers(cb: Listener<Supplier>): () => void {
    this.supplierListeners.add(cb);
    cb([...this.suppliers]);
    return () => this.supplierListeners.delete(cb);
  }

  subscribeVehicles(cb: Listener<Vehicle>): () => void {
    this.vehicleListeners.add(cb);
    cb([...this.vehicles]);
    return () => this.vehicleListeners.delete(cb);
  }

  subscribeOrders(cb: Listener<ReliefOrder>): () => void {
    this.orderListeners.add(cb);
    cb([...this.orders]);
    return () => this.orderListeners.delete(cb);
  }

  subscribeSwarmLogs(cb: Listener<SwarmLogEntry>): () => void {
    this.logListeners.add(cb);
    cb([...this.swarmLogs]);
    return () => this.logListeners.delete(cb);
  }

  getSnapshot(): RealtimeStateSnapshot {
    return {
      dangerZones: [...this.dangerZones],
      suppliers: [...this.suppliers],
      vehicles: [...this.vehicles],
      orders: [...this.orders],
      swarmLogs: [...this.swarmLogs],
      mode: 'demo'
    };
  }

  setDangerZones(zones: DangerZone[]): void {
    this.dangerZones = zones;
    this.zoneListeners.forEach((cb) => cb([...this.dangerZones]));
  }

  upsertSupplier(supplier: Supplier): void {
    const idx = this.suppliers.findIndex((s) => s.id === supplier.id);
    if (idx >= 0) {
      this.suppliers[idx] = supplier;
    } else {
      this.suppliers = [supplier, ...this.suppliers];
    }
    this.supplierListeners.forEach((cb) => cb([...this.suppliers]));
  }

  updateVehicle(vehicle: Vehicle): void {
    const idx = this.vehicles.findIndex((v) => v.id === vehicle.id);
    if (idx >= 0) {
      this.vehicles[idx] = vehicle;
    } else {
      this.vehicles = [vehicle, ...this.vehicles];
    }
    this.vehicleListeners.forEach((cb) => cb([...this.vehicles]));
  }

  upsertOrder(order: ReliefOrder): void {
    const idx = this.orders.findIndex((o) => o.id === order.id);
    if (idx >= 0) {
      this.orders[idx] = order;
    } else {
      this.orders = [order, ...this.orders];
    }
    this.orderListeners.forEach((cb) => cb([...this.orders]));
  }

  appendSwarmLog(entry: SwarmLogEntry): void {
    this.swarmLogs = [entry, ...this.swarmLogs].slice(0, 80);
    this.logListeners.forEach((cb) => cb([...this.swarmLogs]));
  }

  resetDemo(): void {
    this.dangerZones = structuredClone(SEED_DANGER_ZONES);
    this.suppliers = structuredClone(SEED_SUPPLIERS);
    this.vehicles = structuredClone(SEED_VEHICLES);
    this.orders = structuredClone(SEED_ORDERS);
    this.swarmLogs = structuredClone(SEED_SWARM_LOGS);
    this.zoneListeners.forEach((cb) => cb([...this.dangerZones]));
    this.supplierListeners.forEach((cb) => cb([...this.suppliers]));
    this.vehicleListeners.forEach((cb) => cb([...this.vehicles]));
    this.orderListeners.forEach((cb) => cb([...this.orders]));
    this.logListeners.forEach((cb) => cb([...this.swarmLogs]));
  }
}

export const localDemoStore = new LocalRealtimeStore();

let firebaseApp: FirebaseApp | null = null;
let firestoreDb: Firestore | null = null;
let initAttempted = false;

export async function initFirebaseService(): Promise<'live' | 'demo'> {
  if (initAttempted) {
    return firestoreDb ? 'live' : 'demo';
  }
  initAttempted = true;

  if (!hasValidFirebaseConfig()) {
    return 'demo';
  }

  try {
    firebaseApp =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({
            apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
            authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
            projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
            storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
            messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
            appId: import.meta.env.VITE_FIREBASE_APP_ID
          });

    const auth = getAuth(firebaseApp);
    await signInAnonymously(auth).catch(() => undefined);
    firestoreDb = getFirestore(firebaseApp);
    return 'live';
  } catch {
    firestoreDb = null;
    return 'demo';
  }
}

export function isFirebaseLive(): boolean {
  return firestoreDb !== null;
}

export function subscribeDangerZones(cb: Listener<DangerZone>): () => void {
  if (!firestoreDb) return localDemoStore.subscribeDangerZones(cb);
  return onSnapshot(
    collection(firestoreDb, 'dangerZones'),
    (snap) => {
      if (snap.empty) {
        cb([...SEED_DANGER_ZONES]);
        return;
      }
      cb(snap.docs.map((d) => d.data() as DangerZone));
    },
    () => cb(localDemoStore.getSnapshot().dangerZones)
  );
}

export function subscribeSuppliers(cb: Listener<Supplier>): () => void {
  if (!firestoreDb) return localDemoStore.subscribeSuppliers(cb);
  return onSnapshot(
    collection(firestoreDb, 'suppliers'),
    (snap) => {
      if (snap.empty) {
        cb([...SEED_SUPPLIERS]);
        return;
      }
      cb(snap.docs.map((d) => d.data() as Supplier));
    },
    () => cb(localDemoStore.getSnapshot().suppliers)
  );
}

export function subscribeVehicles(cb: Listener<Vehicle>): () => void {
  if (!firestoreDb) return localDemoStore.subscribeVehicles(cb);
  return onSnapshot(
    collection(firestoreDb, 'vehicles'),
    (snap) => {
      if (snap.empty) {
        cb([...SEED_VEHICLES]);
        return;
      }
      cb(snap.docs.map((d) => d.data() as Vehicle));
    },
    () => cb(localDemoStore.getSnapshot().vehicles)
  );
}

export function subscribeOrders(cb: Listener<ReliefOrder>): () => void {
  if (!firestoreDb) return localDemoStore.subscribeOrders(cb);
  const q = query(collection(firestoreDb, 'orders'), orderBy('createdAt', 'desc'), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        cb([...SEED_ORDERS]);
        return;
      }
      cb(snap.docs.map((d) => d.data() as ReliefOrder));
    },
    () => cb(localDemoStore.getSnapshot().orders)
  );
}

export function subscribeSwarmLogs(cb: Listener<SwarmLogEntry>): () => void {
  if (!firestoreDb) return localDemoStore.subscribeSwarmLogs(cb);
  const q = query(collection(firestoreDb, 'swarmLogs'), orderBy('timestamp', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        cb([...SEED_SWARM_LOGS]);
        return;
      }
      cb(snap.docs.map((d) => d.data() as SwarmLogEntry));
    },
    () => cb(localDemoStore.getSnapshot().swarmLogs)
  );
}

export async function saveOrder(order: ReliefOrder): Promise<void> {
  localDemoStore.upsertOrder(order);
  if (!firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, 'orders', order.id), order, { merge: true });
  } catch {
    // Fallback already updated localDemoStore
  }
}

export async function saveVehicle(vehicle: Vehicle): Promise<void> {
  localDemoStore.updateVehicle(vehicle);
  if (!firestoreDb) return;
  try {
    await updateDoc(doc(firestoreDb, 'vehicles', vehicle.id), { ...vehicle });
  } catch {
    // Fallback already updated localDemoStore
  }
}

export async function saveSupplier(supplier: Supplier): Promise<void> {
  localDemoStore.upsertSupplier(supplier);
  if (!firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, 'suppliers', supplier.id), supplier, { merge: true });
  } catch {
    // Fallback already updated localDemoStore
  }
}

export async function saveDangerZones(zones: DangerZone[]): Promise<void> {
  localDemoStore.setDangerZones(zones);
  if (!firestoreDb) return;
  try {
    await Promise.all(
      zones.map((zone) => setDoc(doc(firestoreDb!, 'dangerZones', zone.id), zone, { merge: true }))
    );
  } catch {
    // Fallback already updated localDemoStore
  }
}

export async function appendSwarmLog(entry: SwarmLogEntry): Promise<void> {
  localDemoStore.appendSwarmLog(entry);
  if (!firestoreDb) return;
  try {
    await setDoc(doc(firestoreDb, 'swarmLogs', entry.id), entry);
  } catch {
    // Fallback already updated localDemoStore
  }
}
