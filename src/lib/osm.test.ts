import { describe, expect, it } from 'vitest';
import {
  buildOverpassQuery, cacheKey, emailPatternGuesses, extractEmails,
  formatAddress, haversineKm, parseOsmElements, type OsmElement,
} from './osm';
import { isLikelyFranchise, scoreBusiness } from './scoring';
import { generatePitch } from './pitch';
import type { Campaign } from './types';

const campaign: Campaign = {
  city: 'Patna', category: 'Cafe', radiusKm: 5, service: 'website', priceInr: 3999, senderName: 'Hariom',
};

const ELEMENTS: OsmElement[] = [
  {
    type: 'node', id: 1, lat: 25.61, lon: 85.124,
    tags: {
      name: 'Pappu Chaiwala', amenity: 'cafe',
      'contact:email': 'franchise@pappuchaiwala.com',
      'addr:street': 'Boring Road', 'addr:suburb': 'Boring Road', 'addr:city': 'Patna',
      opening_hours: 'Mo-Su 08:00-22:00', cuisine: 'tea;coffee',
    },
  },
  {
    type: 'way', id: 2, center: { lat: 25.62, lon: 85.13 },
    tags: {
      name: 'Sardar-Ji-Bakhsh Coffee', amenity: 'cafe',
      website: 'https://www.sardarjibakhsh.com/', 'contact:phone': '+91 9304273848',
    },
  },
  {
    type: 'node', id: 3, lat: 25.611, lon: 85.125,
    tags: { name: 'Cafe Coffee Day', amenity: 'cafe', brand: 'Cafe Coffee Day' },
  },
  { type: 'node', id: 4, lat: 25.612, lon: 85.126, tags: { amenity: 'cafe' } },
  {
    type: 'node', id: 5, lat: 25.61, lon: 85.124,
    tags: { name: 'Pappu Chaiwala', amenity: 'cafe' },
  },
];

const parsed = parseOsmElements(ELEMENTS, {
  city: 'Patna', category: 'Cafe', centerLat: 25.6093, centerLon: 85.1235,
});

describe('overpass query building', () => {
  it('uses the right OSM tags per category and requires names', () => {
    expect(buildOverpassQuery('Cafe', 25.6, 85.1, 5)).toContain('"amenity"="cafe"');
    expect(buildOverpassQuery('Restaurant', 25.6, 85.1, 5)).toContain('"amenity"="restaurant"');
    expect(buildOverpassQuery('Hotel', 25.6, 85.1, 5)).toContain('"tourism"="hotel"');
    expect(buildOverpassQuery('Store', 25.6, 85.1, 5)).toContain('"shop"="clothes"');
    expect(buildOverpassQuery('Salon', 25.6, 85.1, 5)).toContain('"shop"="hairdresser"');
    expect(buildOverpassQuery('Gym', 25.6, 85.1, 5)).toContain('"leisure"="fitness_centre"');
    const q = buildOverpassQuery('Cafe', 25.6, 85.1, 5);
    expect(q).toContain('around:5000,25.6,85.1');
    expect(q).toContain('["name"]');
    expect(q).toContain('out center tags 60');
  });
});

describe('osm parsing', () => {
  it('drops unnamed and duplicate elements, reads way centres', () => {
    expect(parsed.map((b) => b.name)).toEqual(['Pappu Chaiwala', 'Sardar-Ji-Bakhsh Coffee', 'Cafe Coffee Day']);
    expect(parsed[1].lat).toBe(25.62);
  });
  it('reads contact:* fallbacks and never invents ratings', () => {
    expect(parsed[0].email).toBe('franchise@pappuchaiwala.com');
    expect(parsed[1].phone).toBe('+91 9304273848');
    expect(parsed[1].websiteStatus).toBe('listed');
    expect(parsed[0].websiteStatus).toBe('none');
    for (const b of parsed) {
      expect(b.rating).toBeNull();
      expect(b.reviews).toBeNull();
      expect(b.source).toBe('osm');
      expect(b.distanceKm).toBeGreaterThanOrEqual(0);
    }
  });
  it('formats addresses from addr:* tags', () => {
    expect(formatAddress({ 'addr:housenumber': '12', 'addr:street': 'MG Road', 'addr:city': 'Patna', 'addr:postcode': '800001' }))
      .toBe('12 MG Road, Patna, 800001');
    expect(formatAddress({})).toBe('');
  });
  it('computes haversine distance', () => {
    expect(haversineKm(25.6093, 85.1235, 25.6093, 85.1235)).toBe(0);
    expect(haversineKm(28.6139, 77.209, 19.076, 72.8777)).toBeGreaterThan(1100);
    expect(haversineKm(28.6139, 77.209, 19.076, 72.8777)).toBeLessThan(1200);
  });
  it('builds stable cache keys', () => {
    expect(cacheKey(' Patna ', 'Cafe', 5)).toBe(cacheKey('patna', 'Cafe', 5));
    expect(cacheKey('Patna', 'Cafe', 5)).not.toBe(cacheKey('Patna', 'Gym', 5));
  });
});

describe('real scoring', () => {
  it('ranks no-website + contactable above has-website', () => {
    const pappu = scoreBusiness(parsed[0], 'website');
    const sardar = scoreBusiness(parsed[1], 'website');
    expect(pappu.score).toBeGreaterThan(sardar.score);
    expect(pappu.reasons.some((r) => r.label.includes('No website'))).toBe(true);
    expect(pappu.reasons.some((r) => r.label.includes('verified source'))).toBe(true);
  });
  it('penalises franchises', () => {
    const ccd = scoreBusiness(parsed[2], 'website');
    expect(isLikelyFranchise(parsed[2])).toBe(true);
    expect(ccd.reasons.some((r) => r.points === -20)).toBe(true);
    expect(ccd.score).toBeLessThan(scoreBusiness(parsed[0], 'website').score);
  });
  it('keeps real scores in 0-100 with explained reasons', () => {
    for (const b of parsed) {
      const s = scoreBusiness(b, 'website');
      expect(s.score).toBeGreaterThanOrEqual(0);
      expect(s.score).toBeLessThanOrEqual(100);
      expect(s.reasons.length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('email helpers', () => {
  it('guesses patterns from the website domain when present', () => {
    expect(emailPatternGuesses('Sardar Coffee', 'https://www.sardarjibakhsh.com/'))
      .toEqual(['info@sardarjibakhsh.com', 'hello@sardarjibakhsh.com', 'contact@sardarjibakhsh.com']);
  });
  it('falls back to a slug domain without a website', () => {
    expect(emailPatternGuesses('Pappu Chaiwala')[0]).toBe('info@pappuchaiwala.in');
  });
  it('extracts and dedupes emails from page text', () => {
    const html = 'Mail HELLO@cafe.in or hello@cafe.in, logo@2x.png, a@example.com, order@cafe.in';
    expect(extractEmails(html)).toEqual(['hello@cafe.in', 'order@cafe.in']);
  });
});

describe('real pitch', () => {
  it('uses real facts and invents no rating', () => {
    const p = generatePitch(parsed[0], campaign, 'friendly');
    expect(p.emailBody).toContain('Pappu Chaiwala');
    expect(p.emailBody).not.toContain('★');
    expect(p.emailBody.toLowerCase()).toContain('free homepage preview');
    expect(p.emailBody.indexOf('₹3,999')).toBeGreaterThan(p.emailBody.toLowerCase().indexOf('free homepage preview'));
  });
});
