import { describe, expect, it } from 'vitest';
import { DEMO_BUSINESSES } from './data';
import { runDiscovery, scoreBusiness, gapSentence } from './scoring';
import { generatePitch, formatInr } from './pitch';
import { leadsToCsv } from './csv';
import type { Business, Campaign } from './types';

const campaign: Campaign = {
  city: 'All cities',
  category: 'All categories',
  radiusKm: 5,
  service: 'website',
  priceInr: 3999,
  senderName: 'Hariom',
};

function biz(overrides: Partial<Business>): Business {
  return {
    id: 'test-1',
    name: 'Test Cafe',
    city: 'Pune',
    area: 'Baner',
    category: 'Cafe',
    rating: 4.6,
    reviews: 900,
    websiteStatus: 'none',
    instagramFollowers: 6000,
    yearsOpen: 5,
    tagline: 'Great coffee',
    services: ['Coffee'],
    highlights: ['Wi-Fi'],
    hours: '8 AM – 10 PM',
    hue: 30,
    ownerFirstName: 'Priya',
    ...overrides,
  };
}

describe('sample dataset', () => {
  it('has at least 24 businesses across 3+ cities and 4 categories', () => {
    expect(DEMO_BUSINESSES.length).toBeGreaterThanOrEqual(24);
    expect(new Set(DEMO_BUSINESSES.map((b) => b.city)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(DEMO_BUSINESSES.map((b) => b.category)).size).toBe(4);
  });
  it('covers every website status', () => {
    const statuses = new Set(DEMO_BUSINESSES.map((b) => b.websiteStatus));
    expect(statuses).toEqual(new Set(['none', 'instagram-only', 'outdated', 'good']));
  });
});

describe('scoring', () => {
  it('scores a no-website, high-demand business as a hot lead', () => {
    const s = scoreBusiness(biz({}), 'website');
    expect(s.score).toBeGreaterThanOrEqual(80);
    expect(s.verdict).toBe('Hot lead');
  });
  it('scores a business with a good website much lower', () => {
    const noSite = scoreBusiness(biz({ websiteStatus: 'none' }), 'website');
    const goodSite = scoreBusiness(biz({ websiteStatus: 'good' }), 'website');
    expect(noSite.score - goodSite.score).toBeGreaterThanOrEqual(30);
  });
  it('always explains the score with reasons that sum near the score', () => {
    const s = scoreBusiness(biz({}), 'website');
    expect(s.reasons.length).toBeGreaterThanOrEqual(4);
    const sum = s.reasons.reduce((a, r) => a + r.points, 0);
    expect(Math.abs(sum - s.score)).toBeLessThanOrEqual(6); // clamping tolerance
  });
  it('keeps scores within 0-100 for the whole dataset and every service', () => {
    for (const service of ['website', 'ai-ad', 'google-whatsapp'] as const) {
      for (const b of DEMO_BUSINESSES) {
        const s = scoreBusiness(b, service);
        expect(s.score).toBeGreaterThanOrEqual(0);
        expect(s.score).toBeLessThanOrEqual(100);
      }
    }
  });
  it('rewards Instagram audience for the AI-ad service', () => {
    const withAudience = scoreBusiness(biz({ instagramFollowers: 15000 }), 'ai-ad');
    const without = scoreBusiness(biz({ instagramFollowers: null }), 'ai-ad');
    expect(withAudience.score).toBeGreaterThan(without.score);
  });
});

describe('discovery', () => {
  it('filters by city and category and sorts by score desc', () => {
    const leads = runDiscovery({ ...campaign, city: 'Pune', category: 'Cafe' }, DEMO_BUSINESSES);
    expect(leads.length).toBe(2);
    expect(leads.every((l) => l.city === 'Pune' && l.category === 'Cafe')).toBe(true);
    expect(leads[0].score).toBeGreaterThanOrEqual(leads[1].score);
  });
  it('returns all businesses for an unfiltered campaign', () => {
    expect(runDiscovery(campaign, DEMO_BUSINESSES).length).toBe(DEMO_BUSINESSES.length);
  });
});

describe('pitch generation', () => {
  it('mentions the business, its proof, the gap, demo-first offer and price last', () => {
    const p = generatePitch(biz({}), campaign, 'friendly');
    expect(p.emailBody).toContain('Test Cafe');
    expect(p.emailBody).toContain('4.6');
    expect(p.emailBody).toContain('900');
    expect(p.emailBody.toLowerCase()).toContain('free homepage preview');
    expect(p.emailBody).toContain('₹3,999');
    // price appears after the demo offer (demo-first strategy)
    expect(p.emailBody.indexOf('₹3,999')).toBeGreaterThan(p.emailBody.toLowerCase().indexOf('free homepage preview'));
    expect(p.whatsapp).toContain('Priya');
    expect(p.emailSubject).toContain('Test Cafe');
  });
  it('adapts the gap sentence to website status', () => {
    expect(gapSentence(biz({ websiteStatus: 'none' }))).toContain("don't have a website");
    expect(gapSentence(biz({ websiteStatus: 'instagram-only' }))).toContain('only on Instagram');
    expect(gapSentence(biz({ websiteStatus: 'outdated' }))).toContain('dated');
  });
  it('supports all tones and services without empty output', () => {
    for (const tone of ['friendly', 'professional', 'short'] as const) {
      for (const service of ['website', 'ai-ad', 'google-whatsapp'] as const) {
        const p = generatePitch(biz({}), { ...campaign, service }, tone);
        expect(p.emailBody.length).toBeGreaterThan(80);
        expect(p.whatsapp.length).toBeGreaterThan(40);
      }
    }
  });
  it('formats INR with Indian digit grouping', () => {
    expect(formatInr(3999)).toBe('₹3,999');
    expect(formatInr(100000)).toBe('₹1,00,000');
  });
});

describe('csv export', () => {
  it('produces a header plus one row per lead with stage', () => {
    const leads = runDiscovery(campaign, DEMO_BUSINESSES);
    const csv = leadsToCsv(leads, { [leads[0].id]: 'pitched' });
    const lines = csv.split('\n');
    expect(lines.length).toBe(leads.length + 1);
    expect(lines[0]).toContain('Opportunity score');
    expect(lines[1]).toContain('pitched');
  });
});
