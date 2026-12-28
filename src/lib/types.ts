export type WebsiteStatus = 'none' | 'instagram-only' | 'outdated' | 'good';
export type Category = 'Cafe' | 'Salon' | 'Gym' | 'Boutique';
export type ServiceId = 'website' | 'ai-ad' | 'google-whatsapp';
export type Stage = 'new' | 'pitched' | 'replied' | 'demo-sent' | 'won';

export interface Business {
  id: string;
  name: string;
  city: string;
  area: string;
  category: Category;
  rating: number;
  reviews: number;
  websiteStatus: WebsiteStatus;
  instagramFollowers: number | null;
  yearsOpen: number;
  tagline: string;
  services: string[];
  highlights: string[];
  hours: string;
  hue: number; // accent hue for the generated demo homepage
  ownerFirstName: string;
}

export interface ScoreReason {
  label: string;
  points: number;
}

export interface ScoredBusiness extends Business {
  score: number;
  reasons: ScoreReason[];
  verdict: 'Hot lead' | 'Warm lead' | 'Low priority';
}

export interface Campaign {
  city: string; // 'All cities' or a city name
  category: string; // 'All categories' or a Category
  service: ServiceId;
  priceInr: number;
  senderName: string;
}

export const SERVICES: Record<ServiceId, { label: string; short: string; deliverable: string }> = {
  website: {
    label: 'Frontend website',
    short: 'a website',
    deliverable: 'a fast, mobile-first website with your menu/services, photos, reviews and a tap-to-call / WhatsApp button',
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
  { id: 'demo-sent', label: 'Demo Sent' },
  { id: 'won', label: 'Won' },
];

export const WEBSITE_LABEL: Record<WebsiteStatus, string> = {
  none: 'No website',
  'instagram-only': 'Instagram only',
  outdated: 'Outdated website',
  good: 'Good website',
};
