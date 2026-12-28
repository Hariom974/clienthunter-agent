export type WebsiteStatus = 'none' | 'instagram-only' | 'outdated' | 'good' | 'listed';
export type Category = 'Cafe' | 'Restaurant' | 'Hotel' | 'Store' | 'Salon' | 'Gym' | 'Boutique';
export type RealCategory = 'Cafe' | 'Restaurant' | 'Hotel' | 'Store' | 'Salon' | 'Gym';
export type ServiceId = 'website' | 'ai-ad' | 'google-whatsapp';
export type Stage = 'new' | 'pitched' | 'replied' | 'demo-sent' | 'won';
export type LeadSource = 'osm' | 'sample';

export interface Business {
  id: string;
  name: string;
  city: string;
  area: string;
  category: Category;
  /** Sample data only. Real OSM leads have null — never invented. */
  rating: number | null;
  reviews: number | null;
  websiteStatus: WebsiteStatus;
  instagramFollowers: number | null;
  yearsOpen: number | null;
  tagline: string;
  services: string[];
  highlights: string[];
  hours: string;
  hue: number;
  ownerFirstName: string;
  source?: LeadSource;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  openingHours?: string;
  lat?: number;
  lon?: number;
  distanceKm?: number;
  cuisine?: string;
  brand?: string;
  osmUrl?: string;
}

export interface ScoreReason { label: string; points: number }

export interface ScoredBusiness extends Business {
  score: number;
  reasons: ScoreReason[];
  verdict: 'Hot lead' | 'Warm lead' | 'Low priority';
}

export interface Campaign {
  city: string;
  category: string;
  radiusKm: number;
  service: ServiceId;
  priceInr: number;
  senderName: string;
}

export const HOT_THRESHOLD = 70;
export const WARM_THRESHOLD = 52;

export const SERVICES: Record<ServiceId, { label: string; short: string; deliverable: string }> = {
  website: {
    label: 'Frontend website',
    short: 'a website',
    deliverable: 'a fast, mobile-first website with your menu/services, photos, timings and a tap-to-call / WhatsApp button',
  },
  'ai-ad': {
    label: 'AI ad / reel video',
    short: 'an AI ad video',
    deliverable: 'a 40-55 second AI ad reel with motion, on-screen text and music, made for Instagram and WhatsApp sharing',
  },
  'google-whatsapp': {
    label: 'Google + WhatsApp setup',
    short: 'a Google + WhatsApp setup',
    deliverable: 'a complete Google Business profile plus a WhatsApp catalogue so customers can find you and order/book in one tap',
  },
};

export const STAGES: { id: Stage; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'pitched', label: 'Pitched' },
  { id: 'replied', label: 'Replied' },
  { id: 'demo-sent', label: 'Preview Sent' },
  { id: 'won', label: 'Won' },
];

export const WEBSITE_LABEL: Record<WebsiteStatus, string> = {
  none: 'No website listed',
  'instagram-only': 'Instagram only',
  outdated: 'Outdated website',
  good: 'Good website',
  listed: 'Website listed',
};
