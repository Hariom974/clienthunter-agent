import type { Business, Campaign, ScoredBusiness, Stage } from './types';
import { HOT_THRESHOLD } from './types';
import { formatInr } from './pitch';

export interface FollowUp { day: number; channel: 'WhatsApp' | 'Email'; message: string }

/**
 * One-click campaign pack: the follow-up sequence that goes with the
 * preview + first pitch. Preview-first, one polite nudge, one clean close.
 * The agent prepares everything; a human approves before anything sends.
 */
export function generateFollowUps(b: Business, campaign: Campaign): FollowUp[] {
  const sender = campaign.senderName.trim() || 'Hariom';
  const price = formatInr(campaign.priceInr);
  return [
    {
      day: 0,
      channel: 'WhatsApp',
      message: `Hi ${b.ownerFirstName || 'there'}, ${sender} here. Sharing the free homepage preview I made for ${b.name} — ${b.rating != null && b.reviews != null ? `it uses your real rating (${b.rating} from ${b.reviews.toLocaleString('en-IN')} reviews) and services` : `it uses your real name, ${b.address ? 'address' : 'area'}${b.phone ? ', phone number' : ''}${b.openingHours ? ' and opening hours' : ''}`}. Have a look when you get a minute; happy to change anything you don't like.`,
    },
    {
      day: 3,
      channel: 'WhatsApp',
      message: `Hi ${b.ownerFirstName || 'there'}, just checking you saw the ${b.name} preview. Most owners ask for two things first — tap-to-call and WhatsApp ordering — both are already in it. Want me to put your real photos and prices in?`,
    },
    {
      day: 7,
      channel: 'Email',
      message: `Hi ${b.ownerFirstName || 'there'},\n\nLast note from me on the ${b.name} homepage preview. If you'd like it live, the full package is ${price} (50% advance, balance on delivery) and I can have it ready this week.\n\nIf the timing isn't right, no problem at all — the preview is yours to keep, and I'm one message away when you're ready.\n\n— ${sender}`,
    },
  ];
}

export interface RoiEstimate {
  hotLeads: number;
  expectedClients: number;
  projectedRevenue: number;
  pipelineValue: number;
}

/** Revenue estimator: what a hunt is worth at a given close rate. */
export function estimateRoi(
  leads: ScoredBusiness[],
  stages: Record<string, Stage>,
  priceInr: number,
  closeRatePct: number,
): RoiEstimate {
  const hot = leads.filter((l) => l.score >= HOT_THRESHOLD);
  const expectedClients = Math.round(((hot.length * closeRatePct) / 100) * 10) / 10;
  const inFlight = leads.filter((l) =>
    ['pitched', 'replied', 'demo-sent', 'won'].includes(stages[l.id] ?? 'new'),
  ).length;
  return {
    hotLeads: hot.length,
    expectedClients,
    projectedRevenue: Math.round(expectedClients * priceInr),
    pipelineValue: inFlight * priceInr,
  };
}

export interface TerritoryRow {
  city: string;
  businesses: number;
  hot: number;
  avgScore: number;
  noWebsite: number;
}

/** Ranked market view: where the opportunity concentrates. */
export function territoryRanking(leads: ScoredBusiness[]): TerritoryRow[] {
  const byCity = new Map<string, ScoredBusiness[]>();
  for (const l of leads) {
    const arr = byCity.get(l.city) ?? [];
    arr.push(l);
    byCity.set(l.city, arr);
  }
  return [...byCity.entries()]
    .map(([city, rows]) => ({
      city,
      businesses: rows.length,
      hot: rows.filter((r) => r.score >= HOT_THRESHOLD).length,
      avgScore: Math.round(rows.reduce((a, r) => a + r.score, 0) / rows.length),
      noWebsite: rows.filter((r) => !r.website && (r.websiteStatus === 'none' || r.websiteStatus === 'instagram-only')).length,
    }))
    .sort((a, b) => b.hot - a.hot || b.avgScore - a.avgScore);
}
