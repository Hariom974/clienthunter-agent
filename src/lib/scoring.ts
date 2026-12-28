import type { Business, Campaign, ScoreReason, ScoredBusiness, ServiceId } from './types';

/**
 * Transparent opportunity scoring (0-100).
 * Every point is explained in `reasons` so a freelancer can see exactly
 * why the agent ranked a business — no black box.
 */
export function scoreBusiness(b: Business, service: ServiceId): ScoredBusiness {
  const reasons: ScoreReason[] = [];
  const add = (label: string, points: number) => reasons.push({ label, points });

  // 1. Web-presence gap — the core signal (max 40)
  if (b.websiteStatus === 'none') add('No website at all — biggest possible gap', 40);
  else if (b.websiteStatus === 'instagram-only') add('Instagram only — no website customers can find on Google', 34);
  else if (b.websiteStatus === 'outdated') add('Outdated website — redesign opportunity', 24);
  else add('Already has a good website', 4);

  // Service fit adjustments
  if (service === 'google-whatsapp' && b.websiteStatus === 'none') add('No website usually means an unclaimed Google profile too', 6);
  if (service === 'ai-ad' && (b.instagramFollowers ?? 0) >= 5000) add('Active Instagram audience — an ad reel has somewhere to run', 6);
  if (service === 'ai-ad' && b.instagramFollowers === null) add('No Instagram presence — ad would have no home', -6);

  // 2. Proof of demand: rating (max 20)
  if (b.rating >= 4.6) add(`Excellent rating ${b.rating}★ — customers already love them`, 20);
  else if (b.rating >= 4.4) add(`Strong rating ${b.rating}★`, 16);
  else if (b.rating >= 4.2) add(`Decent rating ${b.rating}★`, 12);
  else add(`Rating ${b.rating}★ — weaker social proof`, 7);

  // 3. Proof of demand: review volume (max 20)
  if (b.reviews >= 800) add(`${b.reviews} reviews — high footfall, can afford to invest`, 20);
  else if (b.reviews >= 450) add(`${b.reviews} reviews — established demand`, 16);
  else if (b.reviews >= 250) add(`${b.reviews} reviews — growing business`, 12);
  else add(`${b.reviews} reviews — still early`, 7);

  // 4. Digital awareness: Instagram audience (max 12)
  const followers = b.instagramFollowers ?? 0;
  if (followers >= 10000) add(`${followers.toLocaleString('en-IN')} Instagram followers — digitally aware owner`, 12);
  else if (followers >= 4000) add(`${followers.toLocaleString('en-IN')} Instagram followers — active online`, 9);
  else if (followers >= 1000) add(`${followers.toLocaleString('en-IN')} Instagram followers — some online presence`, 5);
  else add('No meaningful Instagram presence', 1);

  // 5. Stability: years open (max 8)
  if (b.yearsOpen >= 6) add(`${b.yearsOpen} years in business — stable, likely to pay`, 8);
  else if (b.yearsOpen >= 3) add(`${b.yearsOpen} years in business`, 6);
  else add(`Only ${b.yearsOpen} years old — budget risk`, 3);

  const raw = reasons.reduce((sum, r) => sum + r.points, 0);
  const score = Math.max(0, Math.min(100, raw));
  const verdict = score >= 80 ? 'Hot lead' : score >= 60 ? 'Warm lead' : 'Low priority';
  return { ...b, score, reasons, verdict };
}

export function runDiscovery(campaign: Campaign, pool: Business[]): ScoredBusiness[] {
  return pool
    .filter((b) => campaign.city === 'All cities' || b.city === campaign.city)
    .filter((b) => campaign.category === 'All categories' || b.category === campaign.category)
    .map((b) => scoreBusiness(b, campaign.service))
    .sort((a, b) => b.score - a.score);
}

export function gapSentence(b: Business): string {
  switch (b.websiteStatus) {
    case 'none':
      return `you don't have a website yet, so customers searching on Google can't find your services, prices or timings in one place`;
    case 'instagram-only':
      return `you're only on Instagram right now, so customers who search on Google (and aren't on Instagram) can't find your services, prices or timings`;
    case 'outdated':
      return `your current website looks dated and is hard to use on mobile, which is where most customers will see it`;
    case 'good':
      return `your website is decent, but there's room to turn more visitors into calls and bookings`;
  }
}
