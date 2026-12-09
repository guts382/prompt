import { CHENNAI_CENTER, SEED_WEATHER } from '../data/chennaiSeed';
import { WeatherSnapshot } from '../types/domain';
import { TTLCache } from './cache';

const weatherCache = new TTLCache<WeatherSnapshot>(60_000);

function describeWeatherCode(code: number): string {
  if (code >= 95) return 'Thunderstorm & heavy downpour';
  if (code >= 80) return 'Violent rain showers';
  if (code >= 61) return 'Monsoon rainfall';
  if (code >= 51) return 'Light drizzle';
  if (code >= 45) return 'Coastal mist';
  return 'Overcast monsoon sky';
}

export function classifyFloodRisk(
  rainfallMmHr: number,
  windKmh: number
): WeatherSnapshot['floodRisk'] {
  if (rainfallMmHr >= 65 || windKmh >= 65) return 'critical';
  if (rainfallMmHr >= 30 || windKmh >= 42) return 'high';
  if (rainfallMmHr >= 12 || windKmh >= 28) return 'moderate';
  return 'low';
}

/**
 * Fetches live Chennai weather from Open-Meteo with TTL caching and graceful demo fallback.
 */
export async function fetchChennaiWeather(forceRefresh = false): Promise<WeatherSnapshot> {
  const cacheKey = 'chennai-weather';
  if (!forceRefresh) {
    const cached = weatherCache.get(cacheKey);
    if (cached) return cached;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${CHENNAI_CENTER.lat}&longitude=${CHENNAI_CENTER.lng}&current=temperature_2m,rain,wind_speed_10m,weather_code`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      current?: {
        temperature_2m?: number;
        rain?: number;
        wind_speed_10m?: number;
        weather_code?: number;
      };
    };

    const current = data.current;
    if (!current) {
      throw new Error('Missing current weather payload');
    }

    const liveRain = Number(current.rain ?? 0);
    const liveWind = Number(current.wind_speed_10m ?? 18);
    // Keep flood scenario realistic if live Chennai weather is calm while preserving live telemetry
    const effectiveRisk = classifyFloodRisk(Math.max(liveRain, 0), liveWind);

    const snapshot: WeatherSnapshot = {
      locationName: 'Chennai Metropolitan Basin',
      rainfallMmHr: Number(liveRain.toFixed(1)),
      windKmh: Math.round(liveWind),
      temperatureC: Number((current.temperature_2m ?? 27).toFixed(1)),
      condition: describeWeatherCode(Number(current.weather_code ?? 63)),
      floodRisk: effectiveRisk,
      source: 'open_meteo',
      fetchedAt: new Date().toISOString()
    };

    weatherCache.set(cacheKey, snapshot);
    return snapshot;
  } catch {
    const fallback: WeatherSnapshot = {
      ...SEED_WEATHER,
      fetchedAt: new Date().toISOString()
    };
    weatherCache.set(cacheKey, fallback, 20_000);
    return fallback;
  }
}

export function clearWeatherCache(): void {
  weatherCache.clear();
}
