import { describe, expect, it } from 'vitest';
import { DEMO_BUSINESSES } from './data';
import { runDiscovery } from './scoring';
import { estimateRoi, generateFollowUps, territoryRanking } from './campaign';
import type { Campaign } from './types';

const campaign: Campaign = {
  city: 'All cities', category: 'All categories', service: 'website', priceInr: 3999, senderName: 'Hariom',
};

describe('campaign pack', () => {
  it('generates a day 0/3/7 follow-up sequence naming the business', () => {
    const b = DEMO_BUSINESSES[0];
    const seq = generateFollowUps(b, campaign);
    expect(seq.map((s) => s.day)).toEqual([0, 3, 7]);
    for (const s of seq) expect(s.message).toContain(b.name);
    expect(seq[2].message).toContain('₹3,999');
  });

  it('estimates ROI from hot leads and close rate', () => {
    const leads = runDiscovery(campaign, DEMO_BUSINESSES);
    const roi = estimateRoi(leads, {}, 3999, 20);
    expect(roi.hotLeads).toBe(leads.filter((l) => l.score >= 80).length);
    expect(roi.expectedClients).toBe(Math.round((roi.hotLeads * 20) / 100));
    expect(roi.projectedRevenue).toBe(roi.expectedClients * 3999);
    expect(roi.pipelineValue).toBe(0);
  });

  it('ranks territories by hot-lead concentration', () => {
    const leads = runDiscovery(campaign, DEMO_BUSINESSES);
    const rows = territoryRanking(leads);
    expect(rows).toHaveLength(3);
    expect(rows.reduce((a, r) => a + r.businesses, 0)).toBe(leads.length);
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].hot).toBeGreaterThanOrEqual(rows[i].hot);
  });
});
