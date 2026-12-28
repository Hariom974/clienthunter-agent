import { describe, expect, it } from 'vitest';
import { homepageHtml, mailtoHref, mapsHref, phoneDigits, telHref, whatsappHref } from './contact';
import type { Business } from './types';

const biz: Business = {
  id: 'x', name: 'Authentic Rajasthani', city: 'Patna', area: 'Boring Road', category: 'Restaurant',
  rating: null, reviews: null, websiteStatus: 'none', instagramFollowers: null, yearsOpen: null,
  tagline: 'Thalis & more', services: ['Thali'], highlights: [], hours: '11 AM – 10 PM', hue: 28,
  ownerFirstName: '', source: 'osm', phone: '+91 93042 73848', lat: 25.6, lon: 85.1,
};

describe('contact links', () => {
  it('normalizes Indian numbers', () => {
    expect(phoneDigits('9304273848')).toBe('919304273848');
    expect(phoneDigits('09304273848')).toBe('919304273848');
    expect(phoneDigits('+91 93042 73848')).toBe('919304273848');
    expect(phoneDigits('123')).toBe('');
    expect(phoneDigits(undefined)).toBe('');
  });
  it('builds tel and wa.me hrefs, null without phone', () => {
    expect(telHref(biz.phone)).toBe('tel:+919304273848');
    expect(whatsappHref(biz.phone, 'Hi there')).toBe('https://wa.me/919304273848?text=Hi%20there');
    expect(telHref(undefined)).toBeNull();
    expect(whatsappHref(undefined, 'Hi')).toBeNull();
  });
  it('builds maps and mailto hrefs', () => {
    expect(mapsHref(biz)).toContain('query=25.6%2C85.1');
    expect(mailtoHref('a@b.in', 'Hi there', 'Line1\nLine2')).toBe('mailto:a@b.in?subject=Hi%20there&body=Line1%0ALine2');
  });
  it('homepage html has working CTAs and escaped text', () => {
    const html = homepageHtml(biz);
    expect(html).toContain('href="tel:+919304273848"');
    expect(html).toContain('https://wa.me/919304273848');
    expect(html).toContain('Thalis &amp; more');
    expect(homepageHtml({ ...biz, phone: undefined })).not.toContain('wa.me');
  });
});
