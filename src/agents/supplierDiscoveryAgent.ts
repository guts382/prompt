import { z } from 'zod';
import { discoverPlacesSuppliers, haversineKm } from '../services/mapsService';
import {
  LatLng,
  Supplier,
  SupplierMatchResult,
  SupplierMatchResultSchema,
  SupplyCategory,
  SupplyCategorySchema,
  SwarmLogEntry
} from '../types/domain';
import { createSwarmLog } from './base';

export const SupplierDiscoveryInputSchema = z.object({
  category: SupplyCategorySchema,
  quantity: z.number().int().positive(),
  destination: z.object({ lat: z.number(), lng: z.number() })
});

export interface SupplierDiscoveryOutput {
  match: SupplierMatchResult;
  updatedSuppliers: Supplier[];
  logs: SwarmLogEntry[];
}

/**
 * Supplier Discovery Agent: searches regional suppliers (seeded inventory + Google Places API)
 * and chooses the closest depot with sufficient or highest available stock.
 */
export async function runSupplierDiscoveryAgent(params: {
  suppliers: Supplier[];
  category: SupplyCategory;
  quantity: number;
  destination: LatLng;
  enablePlacesLookup?: boolean;
}): Promise<SupplierDiscoveryOutput> {
  const pool = [...params.suppliers];

  if (params.enablePlacesLookup) {
    const placesSuppliers = await discoverPlacesSuppliers(params.destination);
    for (const candidate of placesSuppliers) {
      if (!pool.some((existing) => existing.id === candidate.id)) {
        pool.push(candidate);
      }
    }
  }

  const withStock = pool
    .filter((s) => (s.inventory[params.category] ?? 0) > 0)
    .map((supplier) => {
      const available = supplier.inventory[params.category] ?? 0;
      const distanceKm = haversineKm(supplier.location, params.destination);
      const coversFull = available >= params.quantity ? 1 : 0;
      // Prefer suppliers covering full quantity, then shorter distance
      const score = coversFull * 1000 - distanceKm * 10 + Math.min(available, params.quantity) * 0.1;
      return { supplier, available, distanceKm, score };
    })
    .sort((a, b) => b.score - a.score);

  if (withStock.length === 0) {
    const emptyMatch = SupplierMatchResultSchema.parse({
      supplierId: null,
      supplierName: null,
      allocatedQuantity: 0,
      shortageQuantity: params.quantity,
      candidatesChecked: pool.length,
      reasoning: `No regional supplier currently holds ${params.category} stock.`
    });

    return {
      match: emptyMatch,
      updatedSuppliers: pool,
      logs: [
        createSwarmLog({
          fromAgent: 'supplier',
          toAgent: 'orchestrator',
          kind: 'alert',
          summary: `Stock shortage for ${params.quantity} ${params.category} units; escalating to Orchestrator.`
        })
      ]
    };
  }

  const best = withStock[0];
  const allocated = Math.min(best.available, params.quantity);
  const shortage = Math.max(0, params.quantity - allocated);

  const updatedSuppliers = pool.map((s) =>
    s.id === best.supplier.id
      ? {
          ...s,
          inventory: {
            ...s.inventory,
            [params.category]: Math.max(0, s.inventory[params.category] - allocated)
          }
        }
      : s
  );

  const match = SupplierMatchResultSchema.parse({
    supplierId: best.supplier.id,
    supplierName: best.supplier.name,
    allocatedQuantity: allocated,
    shortageQuantity: shortage,
    candidatesChecked: pool.length,
    reasoning:
      shortage > 0
        ? `Reserved ${allocated} ${params.category} units at ${best.supplier.name} (${best.distanceKm.toFixed(1)} km away); ${shortage} units flagged for follow-up.`
        : `Reserved full ${allocated} ${params.category} units at ${best.supplier.name} (${best.distanceKm.toFixed(1)} km away).`
  });

  return {
    match,
    updatedSuppliers,
    logs: [
      createSwarmLog({
        fromAgent: 'supplier',
        toAgent: 'route',
        kind: 'proposal',
        summary: `Locked ${allocated} ${params.category} units at ${best.supplier.name}.`,
        detail: match.reasoning
      })
    ]
  };
}
