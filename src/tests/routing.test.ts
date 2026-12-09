import { describe, expect, it } from 'vitest';
import { SEED_DANGER_ZONES } from '../data/chennaiSeed';
import { RateLimiter, TTLCache } from '../services/cache';
import {
  buildSafeBypassPath,
  calculateRouteRiskScore,
  haversineKm,
  pathIntersectsZone,
  pointInPolygon
} from '../services/mapsService';
import { sanitizeText, validateNeedRequest } from '../services/sanitize';

describe('Routing Geometry, Caching & Security Validation', () => {
  it('computes accurate haversine distance between Guindy and Velachery', () => {
    const dist = haversineKm({ lat: 13.0067, lng: 80.209 }, { lat: 12.9815, lng: 80.218 });
    expect(dist).toBeGreaterThan(2);
    expect(dist).toBeLessThan(5);
  });

  it('detects point and path intersection with flood polygons', () => {
    const velacheryZone = SEED_DANGER_ZONES[0];
    expect(pointInPolygon({ lat: 12.982, lng: 80.22 }, velacheryZone.polygon)).toBe(true);
    expect(pointInPolygon({ lat: 13.114, lng: 80.154 }, velacheryZone.polygon)).toBe(false);

    const crossingPath = [
      { lat: 13.005, lng: 80.209 },
      { lat: 12.96, lng: 80.23 }
    ];
    expect(pathIntersectsZone(crossingPath, velacheryZone)).toBe(true);

    const bypass = buildSafeBypassPath(crossingPath[0], crossingPath[1], [velacheryZone]);
    expect(bypass.rerouted).toBe(true);
    expect(bypass.avoidedZones).toContain(velacheryZone.name);

    const risk = calculateRouteRiskScore(bypass.waypoints, [velacheryZone], true);
    expect(risk).toBeGreaterThanOrEqual(5);
  });

  it('sanitizes XSS payloads and enforces Zod input bounds', () => {
    expect(sanitizeText('<script>alert(1)</script>')).toBe(
      '&lt;script&gt;alert(1)&lt;&#x2F;script&gt;'
    );

    const valid = validateNeedRequest({
      requesterName: '<b>Relief</b> Desk',
      category: 'water',
      quantity: '200',
      locationName: 'Chennai Flood Zone',
      urgency: 'high',
      notes: '<script>bad()</script>Urgent'
    });
    expect(valid.requesterName).toBe('Relief Desk');
    expect(valid.notes).toBe('Urgent');
    expect(valid.quantity).toBe(200);

    expect(() =>
      validateNeedRequest({
        requesterName: 'A',
        category: 'water',
        quantity: 0,
        locationName: 'Chennai',
        urgency: 'high'
      })
    ).toThrow();
  });

  it('enforces TTLCache and RateLimiter boundaries', () => {
    const cache = new TTLCache<string>(1000);
    cache.set('k', 'val');
    expect(cache.get('k')).toBe('val');

    const limiter = new RateLimiter(2, 60_000);
    expect(limiter.allow()).toBe(true);
    expect(limiter.allow()).toBe(true);
    expect(limiter.allow()).toBe(false);
  });
});
