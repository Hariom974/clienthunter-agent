import type { Business, RealCategory, ScoredBusiness, ServiceId } from './types';
import { scoreBusiness } from './scoring';

/**
 * Real discovery — OpenStreetMap, no API key, no paid service.
 * Nominatim geocodes the city, Overpass returns named businesses.
 * Results are cached 24h in localStorage (also polite to the free
 * public endpoints: one search = at most two requests).
 */

export const REAL_CATEGORIES: RealCategory[] = ['Cafe', 'Restaurant', 'Hotel', 'Store', 'Salon', 'Gym'];

/** OSM tag filters per category (node + way). */
const CATEGORY_FILTERS: Record<RealCategory, string[]> = {
  Cafe: ['"amenity"="cafe"'],
  Restaurant: ['"amenity"="restaurant"'],
  Hotel: ['"tourism"="hotel"', '"tourism"="guest_house"'],
  Store: [
    '"shop"="clothes"', '"shop"="supermarket"', '"shop"="convenience"',
    '"shop"="department_store"', '"shop"="electronics"', '"shop"="furniture"',
    '"shop"="jewelry"', '"shop"="bakery"', '"shop"="mobile_phone"',
  ],
  Salon: ['"shop"="hairdresser"', '"shop"="beauty"'],
  Gym: ['"leisure"="fitness_centre"', '"leisure"="sports_centre"', '"sport"="fitness"'],
};

export function buildOverpassQuery(category: RealCategory, lat: number, lon: number, radiusKm: number): string {
  const r = Math.round(radiusKm * 1000);
  const parts = CATEGORY_FILTERS[category].flatMap((f) => [
    `node[${f}]["name"](around:${r},${lat},${lon});`,
    `way[${f}]["name"](around:${r},${lat},${lon});`,
  ]);
  return `[out:json][timeout:30];(${parts.join('')});out center tags 60;`;
}

export interface OsmElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

export function haversineKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLon = ((bLon - aLon) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

function hueFromName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

const CATEGORY_SERVICES: Record<RealCategory, string[]> = {
  Cafe: ['Coffee & Tea', 'Snacks', 'Breakfast', 'Desserts'],
  Restaurant: ['Lunch & Dinner', 'Family Seating', 'Takeaway', 'Group Bookings'],
  Hotel: ['Rooms', 'Room Service', 'Check-in Desk', 'Group Stays'],
  Store: ['In-store Shopping', 'New Arrivals', 'Offers', 'Easy Exchange'],
  Salon: ['Haircut & Styling', 'Skin Care', 'Bridal Packages', 'Walk-ins'],
  Gym: ['Strength Training', 'Personal Training', 'Cardio Zone', 'Free Trial'],
};

export function formatAddress(tags: Record<string, string>): string {
  const parts = [
    [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' '),
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'],
    tags['addr:postcode'],
  ].filter(Boolean);
  return parts.join(', ');
}

/** Parse Overpass elements into leads. Unnamed elements are dropped. */
export function parseOsmElements(
  elements: OsmElement[],
  opts: { city: string; category: RealCategory; centerLat: number; centerLon: number },
): Business[] {
  const seen = new Set<string>();
  const leads: Business[] = [];
  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags.name?.trim();
    if (!name) continue;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat == null || lon == null) continue;
    const dedupeKey = `${name.toLowerCase()}|${lat.toFixed(4)}|${lon.toFixed(4)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const website = tags.website || tags['contact:website'] || undefined;
    const phone = tags.phone || tags['contact:phone'] || undefined;
    const email = tags.email || tags['contact:email'] || undefined;
    const address = formatAddress(tags) || undefined;
    const area = tags['addr:suburb'] || tags['addr:neighbourhood'] || tags['addr:city'] || opts.city;
    const cuisine = tags.cuisine?.replace(/;/g, ', ');
    const distanceKm = Math.round(haversineKm(opts.centerLat, opts.centerLon, lat, lon) * 10) / 10;

    leads.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      city: opts.city,
      area,
      category: opts.category,
      rating: null,
      reviews: null,
      websiteStatus: website ? 'listed' : 'none',
      instagramFollowers: null,
      yearsOpen: null,
      tagline: cuisine
        ? `${cuisine[0].toUpperCase()}${cuisine.slice(1)} in ${area}`
        : area === opts.city ? `${opts.category} in ${opts.city}` : `${opts.category} in ${area}, ${opts.city}`,
      services: CATEGORY_SERVICES[opts.category],
      highlights: [
        ...(cuisine ? [cuisine] : []),
        ...(tags.opening_hours ? ['Open hours listed'] : []),
        ...(phone ? ['Tap-to-call ready'] : []),
        'Easy to reach',
      ].slice(0, 3),
      hours: tags.opening_hours || 'Hours on request',
      hue: hueFromName(name),
      ownerFirstName: '',
      source: 'osm',
      address,
      phone,
      email,
      website,
      openingHours: tags.opening_hours || undefined,
      lat,
      lon,
      distanceKm,
      cuisine,
      brand: tags.brand || undefined,
      osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    });
  }
  return leads.slice(0, 60);
}

/* ---------------- email helpers ---------------- */

export function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

export function domainOf(url: string): string | null {
  try {
    return new URL(url.startsWith('http') ? url : `https://${url}`).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Pattern guesses ONLY when OSM has no email. Always labelled
 * unverified in the UI — these are guesses, not data.
 */
export function emailPatternGuesses(name: string, website?: string): string[] {
  const domain = (website && domainOf(website)) || `${slugify(name)}.in`;
  return [`info@${domain}`, `hello@${domain}`, `contact@${domain}`];
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

export function extractEmails(text: string): string[] {
  const found = text.match(EMAIL_RE) ?? [];
  return [...new Set(found.map((e) => e.toLowerCase()))].filter(
    (e) => !/\.(png|jpg|jpeg|gif|svg|webp)$/.test(e) && !e.includes('example.'),
  );
}

/* ---------------- website check ---------------- */

export interface WebsiteCheck {
  status: 'reachable' | 'unknown';
  ms: number | null;
  favicon: boolean;
  note: string;
}

/**
 * Browser-side reachability check. A no-cors fetch resolves when the
 * server responds (opaque — content unreadable), and a favicon load
 * confirms the host serves assets. Either = reachable; neither =
 * unknown (CORS/network can hide a live site, so we never claim dead).
 */
export async function checkWebsite(rawUrl: string): Promise<WebsiteCheck> {
  const url = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
  const start = performance.now();
  let responded = false;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    await fetch(url, { mode: 'no-cors', signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    responded = true;
  } catch {
    responded = false;
  }
  const ms = responded ? Math.round(performance.now() - start) : null;

  const favicon = await new Promise<boolean>((resolve) => {
    try {
      const img = new Image();
      const t = setTimeout(() => resolve(false), 5000);
      img.onload = () => { clearTimeout(t); resolve(true); };
      img.onerror = () => { clearTimeout(t); resolve(false); };
      img.src = `${new URL(url).origin}/favicon.ico`;
    } catch {
      resolve(false);
    }
  });

  if (responded || favicon) {
    return {
      status: 'reachable',
      ms,
      favicon,
      note: `Server responded${ms != null ? ` in ${ms} ms` : ''}${favicon ? ', favicon found' : ''}. Content not readable from the browser (CORS), so quality is unverified.`,
    };
  }
  return {
    status: 'unknown',
    ms: null,
    favicon: false,
    note: 'No response from the browser. The site may be down, or blocking cross-origin checks — status unknown, not confirmed dead.',
  };
}

/** Best-effort contact extraction; only works where the site allows CORS. */
export async function extractContactEmails(rawUrl: string): Promise<string[]> {
  const url = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return [];
    return extractEmails(await res.text()).slice(0, 5);
  } catch {
    return [];
  }
}

/* ---------------- search ---------------- */

export interface SearchResult {
  leads: ScoredBusiness[];
  center: { lat: number; lon: number };
  displayName: string;
  cached: boolean;
  mirrorUsed: string;
}

export type SearchStep = (step: { title: string; detail: string }) => void;

const CACHE_PREFIX = 'ch-osm-cache-v2:';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

export function cacheKey(city: string, category: string, radiusKm: number): string {
  return `${CACHE_PREFIX}${city.trim().toLowerCase()}|${category}|${radiusKm}`;
}

interface CachedSearch { at: number; result: Omit<SearchResult, 'cached'> }

function readCache(key: string): SearchResult | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedSearch;
    if (Date.now() - parsed.at > CACHE_TTL_MS) return null;
    return { ...parsed.result, cached: true };
  } catch {
    return null;
  }
}

function writeCache(key: string, result: SearchResult): void {
  try {
    const { cached: _ignored, ...rest } = result;
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), result: rest } satisfies CachedSearch));
  } catch {
    /* storage full — search still works uncached */
  }
}

export class SearchError extends Error {}

async function geocode(city: string): Promise<{ lat: number; lon: number; displayName: string }> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(city)}`;
  let res: Response;
  try {
    res = await fetch(url, { headers: { Accept: 'application/json' } });
  } catch {
    throw new SearchError('Could not reach OpenStreetMap geocoding. Check your connection and retry.');
  }
  if (res.status === 429) throw new SearchError('OpenStreetMap is rate-limiting searches. Wait a minute, then retry.');
  if (!res.ok) throw new SearchError(`Geocoding failed (HTTP ${res.status}). Retry in a moment.`);
  const data = (await res.json()) as { lat: string; lon: string; display_name: string }[];
  if (!data.length) throw new SearchError(`No place found for “${city}”. Try a nearby bigger city.`);
  return { lat: Number(data[0].lat), lon: Number(data[0].lon), displayName: data[0].display_name };
}

async function overpass(query: string, onStep: SearchStep): Promise<{ elements: OsmElement[]; mirror: string }> {
  let lastError = '';
  for (let i = 0; i < OVERPASS_MIRRORS.length; i++) {
    const mirror = OVERPASS_MIRRORS[i];
    try {
      const res = await fetch(mirror, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ data: query }).toString(),
      });
      if (res.status === 429 || res.status === 504) {
        lastError = `Overpass is busy (HTTP ${res.status})`;
        if (i === 0) onStep({ title: 'Mirror', detail: 'Main Overpass server is busy — switching to the backup mirror.' });
        continue;
      }
      if (!res.ok) {
        lastError = `Overpass error (HTTP ${res.status})`;
        continue;
      }
      const data = (await res.json()) as { elements?: OsmElement[] };
      return { elements: data.elements ?? [], mirror: new URL(mirror).hostname };
    } catch {
      lastError = 'Network error reaching Overpass';
      if (i === 0) onStep({ title: 'Mirror', detail: 'Main Overpass server unreachable — switching to the backup mirror.' });
    }
  }
  throw new SearchError(`${lastError}. Both Overpass mirrors failed — wait a moment and retry.`);
}

export async function searchRealBusinesses(
  opts: { city: string; category: RealCategory; radiusKm: number; service: ServiceId },
  onStep: SearchStep = () => {},
  forceRefresh = false,
): Promise<SearchResult> {
  const key = cacheKey(opts.city, opts.category, opts.radiusKm);
  if (!forceRefresh) {
    const hit = readCache(key);
    if (hit) {
      onStep({ title: 'Cache', detail: `Loaded ${hit.leads.length} leads from the 24-hour local cache — no network request made.` });
      // Re-score for the currently selected service.
      return { ...hit, leads: hit.leads.map((l) => scoreBusiness(l, opts.service)).sort((a, b) => b.score - a.score) };
    }
  }

  onStep({ title: 'Locate', detail: `Geocoding “${opts.city}” with Nominatim (OpenStreetMap).` });
  const place = await geocode(opts.city);
  onStep({ title: 'Locate', detail: `Found ${place.displayName.split(',').slice(0, 3).join(',')} (${place.lat.toFixed(3)}, ${place.lon.toFixed(3)}).` });

  onStep({ title: 'Discover', detail: `Querying Overpass for named ${opts.category.toLowerCase()}s within ${opts.radiusKm} km.` });
  const query = buildOverpassQuery(opts.category, place.lat, place.lon, opts.radiusKm);
  const { elements, mirror } = await overpass(query, onStep);

  const businesses = parseOsmElements(elements, {
    city: opts.city.trim(),
    category: opts.category,
    centerLat: place.lat,
    centerLon: place.lon,
  });
  const noSite = businesses.filter((b) => !b.website).length;
  const contactable = businesses.filter((b) => b.phone || b.email).length;
  onStep({ title: 'Audit', detail: `${businesses.length} real businesses from ${mirror}. ${noSite} list no website; ${contactable} list a phone or email.` });

  const leads = businesses
    .map((b) => scoreBusiness(b, opts.service))
    .sort((a, b) => b.score - a.score);
  onStep({ title: 'Score', detail: `Ranked on web gap, contactability, completeness, distance and franchise signals. Top: ${leads[0]?.name ?? '—'} (${leads[0]?.score ?? 0}).` });

  const result: SearchResult = {
    leads,
    center: { lat: place.lat, lon: place.lon },
    displayName: place.displayName,
    cached: false,
    mirrorUsed: mirror,
  };
  writeCache(key, result);
  return result;
}
