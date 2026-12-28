import type { Business, Campaign, ScoreReason, ScoredBusiness, ServiceId } from './types';
import { HOT_THRESHOLD, WARM_THRESHOLD } from './types';

/**
 * Transparent opportunity scoring (0-100). Every point is explained in
 * `reasons`. Real OSM leads are scored ONLY on real signals (website
 * presence, contactability, data completeness, distance, franchise
 * penalty) — no invented ratings. Sample leads keep the richer
 * labelled-sample scoring.
 */

const KNOWN_CHAINS = [
  'cafe coffee day', 'starbucks', 'mcdonald', 'domino', 'pizza hut', 'kfc',
  'burger king', 'subway', 'barista', 'chaayos', 'haldiram', 'bikanervala',
  'reliance', 'big bazaar', 'dmart', 'more supermarket', 'apollo pharmacy',
  'cult.fit', 'gold\'s gym', 'anytime fitness', 'lakme', 'naturals salon',
];

export function isLikelyFranchise(b: Business): boolean {
  if (b.brand) return true;
  const name = b.name.toLowerCase();
  return KNOWN_CHAINS.some((c) => name.includes(c));
}

function verdictFor(score: number): ScoredBusiness['verdict'] {
  return score >= HOT_THRESHOLD ? 'Hot lead' : score >= WARM_THRESHOLD ? 'Warm lead' : 'Low priority';
}

function scoreReal(b: Business, service: ServiceId): ScoredBusiness {
  const reasons: ScoreReason[] = [];
  const add = (label: string, points: number) => reasons.push({ label, points });

  add('Real named business listed on OpenStreetMap', 10);

  // Web-presence gap — the core signal
  if (!b.website) add('No website listed — biggest possible gap', 38);
  else add('Website already listed — redesign/upgrade angle only', 6);
  if (service === 'google-whatsapp' && !b.website) add('No website usually means a weak Google profile too', 5);
  if (service === 'ai-ad' && b.phone) add('Phone listed — WhatsApp is a ready home for an ad reel', 4);

  // Contactability — can you actually reach the owner?
  if (b.phone) add('Phone number listed — directly contactable', 16);
  if (b.email) add('Email listed on OpenStreetMap — verified source', 16);
  if (!b.phone && !b.email) add('No phone or email listed — walk-in or social DM needed', -4);

  // Completeness — richer listing = established, invested owner
  const fields = [b.address, b.openingHours, b.cuisine, b.phone, b.email, b.website].filter(Boolean).length;
  if (fields >= 4) add(`Complete listing (${fields} data fields) — established business`, 8);
  else if (fields >= 2) add(`Partial listing (${fields} data fields)`, 5);
  else if (fields === 1) add('Sparse listing (1 data field)', 2);
  if (b.address) add('Street address listed — easy to visit or verify', 4);
  if (b.openingHours) add('Opening hours listed — owner maintains their presence', 3);

  // Distance from search centre
  if (b.distanceKm != null) {
    if (b.distanceKm <= 1) add(`${b.distanceKm} km from centre — prime location, walk-in possible`, 7);
    else if (b.distanceKm <= 3) add(`${b.distanceKm} km from centre`, 5);
    else if (b.distanceKm <= 6) add(`${b.distanceKm} km from centre`, 3);
    else add(`${b.distanceKm} km from centre — further out`, 1);
  }

  // Franchise penalty — chains don't buy from freelancers
  if (isLikelyFranchise(b)) add(`Likely franchise/chain${b.brand ? ` (brand: ${b.brand})` : ''} — decisions happen at HQ`, -20);

  const raw = reasons.reduce((sum, r) => sum + r.points, 0);
  const score = Math.max(0, Math.min(100, raw));
  return { ...b, score, reasons, verdict: verdictFor(score) };
}

function scoreSample(b: Business, service: ServiceId): ScoredBusiness {
  const reasons: ScoreReason[] = [];
  const add = (label: string, points: number) => reasons.push({ label, points });
  const rating = b.rating ?? 0;
  const reviews = b.reviews ?? 0;
  const years = b.yearsOpen ?? 0;

  if (b.websiteStatus === 'none') add('No website at all — biggest possible gap', 40);
  else if (b.websiteStatus === 'instagram-only') add('Instagram only — no website customers can find on Google', 34);
  else if (b.websiteStatus === 'outdated') add('Outdated website — redesign opportunity', 24);
  else add('Already has a good website', 4);

  if (service === 'google-whatsapp' && b.websiteStatus === 'none') add('No website usually means an unclaimed Google profile too', 6);
  if (service === 'ai-ad' && (b.instagramFollowers ?? 0) >= 5000) add('Active Instagram audience — an ad reel has somewhere to run', 6);
  if (service === 'ai-ad' && b.instagramFollowers === null) add('No Instagram presence — ad would have no home', -6);

  if (rating >= 4.6) add(`Excellent rating ${rating}★ — customers already love them`, 20);
  else if (rating >= 4.4) add(`Strong rating ${rating}★`, 16);
  else if (rating >= 4.2) add(`Decent rating ${rating}★`, 12);
  else add(`Rating ${rating}★ — weaker social proof`, 7);

  if (reviews >= 800) add(`${reviews} reviews — high footfall, can afford to invest`, 20);
  else if (reviews >= 450) add(`${reviews} reviews — established demand`, 16);
  else if (reviews >= 250) add(`${reviews} reviews — growing business`, 12);
  else add(`${reviews} reviews — still early`, 7);

  const followers = b.instagramFollowers ?? 0;
  if (followers >= 10000) add(`${followers.toLocaleString('en-IN')} Instagram followers — digitally aware owner`, 12);
  else if (followers >= 4000) add(`${followers.toLocaleString('en-IN')} Instagram followers — active online`, 9);
  else if (followers >= 1000) add(`${followers.toLocaleString('en-IN')} Instagram followers — some online presence`, 5);
  else add('No meaningful Instagram presence', 1);

  if (years >= 6) add(`${years} years in business — stable, likely to pay`, 8);
  else if (years >= 3) add(`${years} years in business`, 6);
  else add(`Only ${years} years old — budget risk`, 3);

  const raw = reasons.reduce((sum, r) => sum + r.points, 0);
  const score = Math.max(0, Math.min(100, raw));
  // Sample scoring was calibrated for an 80/60 split; keep its verdicts.
  const verdict = score >= 80 ? 'Hot lead' : score >= 60 ? 'Warm lead' : 'Low priority';
  return { ...b, score, reasons, verdict };
}

export function scoreBusiness(b: Business, service: ServiceId): ScoredBusiness {
  return b.source === 'osm' ? scoreReal(b, service) : scoreSample(b, service);
}

export function runDiscovery(campaign: Campaign, pool: Business[]): ScoredBusiness[] {
  return pool
    .filter((b) => campaign.city === 'All cities' || b.city === campaign.city)
    .filter((b) => campaign.category === 'All categories' || b.category === campaign.category)
    .map((b) => scoreBusiness(b, campaign.service))
    .sort((a, b) => b.score - a.score);
}

export function gapSentence(b: Business): string {
  if (b.source === 'osm') {
    return b.website
      ? `your website is listed, but there's room to turn more visitors into calls and bookings`
      : `I couldn't find a website for you, so customers searching on Google can't see your services, prices or timings in one place`;
  }
  switch (b.websiteStatus) {
    case 'none':
      return `you don't have a website yet, so customers searching on Google can't find your services, prices or timings in one place`;
    case 'instagram-only':
      return `you're only on Instagram right now, so customers who search on Google (and aren't on Instagram) can't find your services, prices or timings`;
    case 'outdated':
      return `your current website looks dated and is hard to use on mobile, which is where most customers will see it`;
    default:
      return `your website is decent, but there's room to turn more visitors into calls and bookings`;
  }
}
