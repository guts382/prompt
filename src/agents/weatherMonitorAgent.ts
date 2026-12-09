import { z } from 'zod';
import { fetchChennaiWeather } from '../services/weatherService';
import { DangerZone, SwarmLogEntry, WeatherAgentOutput, WeatherAgentOutputSchema } from '../types/domain';
import { createSwarmLog } from './base';

export const WeatherAgentInputSchema = z.object({
  dangerZones: z.array(z.any()),
  forceRefresh: z.boolean().optional().default(false)
});

export interface WeatherAgentResult {
  output: WeatherAgentOutput;
  updatedZones: DangerZone[];
  logs: SwarmLogEntry[];
}

/**
 * Weather Monitor Agent: polls live weather (Open-Meteo with Chennai fallback),
 * updates flood-zone severity, and alerts Route Safety & Orchestrator agents.
 */
export async function runWeatherMonitorAgent(
  dangerZones: DangerZone[],
  forceRefresh = false
): Promise<WeatherAgentResult> {
  const snapshot = await fetchChennaiWeather(forceRefresh);

  const updatedZones = dangerZones.map((zone) => {
    const elevatedRainfall =
      snapshot.rainfallMmHr > 10 ? Math.max(zone.rainfallMm, Math.round(snapshot.rainfallMmHr * 1.4)) : zone.rainfallMm;
    return {
      ...zone,
      rainfallMm: elevatedRainfall,
      windKmh: Math.max(zone.windKmh, snapshot.windKmh),
      updatedAt: snapshot.fetchedAt
    };
  });

  const flaggedZoneIds = updatedZones.filter((z) => z.active).map((z) => z.id);
  const advisory = `${snapshot.condition} (${snapshot.rainfallMmHr} mm/hr, wind ${snapshot.windKmh} km/h). ${flaggedZoneIds.length} danger polygons active.`;

  const output = WeatherAgentOutputSchema.parse({
    snapshot,
    flaggedZoneIds,
    advisory
  });

  const logs: SwarmLogEntry[] = [
    createSwarmLog({
      fromAgent: 'weather',
      toAgent: 'route',
      kind: snapshot.floodRisk === 'critical' || snapshot.floodRisk === 'high' ? 'alert' : 'telemetry',
      summary: `Weather update (${snapshot.source === 'open_meteo' ? 'Open-Meteo' : 'Seed'}): ${snapshot.rainfallMmHr} mm/hr, ${snapshot.windKmh} km/h.`,
      detail: advisory
    })
  ];

  return { output, updatedZones, logs };
}
