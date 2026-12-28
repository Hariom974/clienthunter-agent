import type { Business, Campaign } from './types';
import { SERVICES } from './types';
import { gapSentence } from './scoring';

export type PitchTone = 'friendly' | 'professional' | 'short';

export interface Pitch {
  emailSubject: string;
  emailBody: string;
  whatsapp: string;
}

export function formatInr(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}

/**
 * Built-in pitch generator (works fully offline).
 * Strategy: compliment with real numbers -> name the specific gap ->
 * demo-first offer (show, don't sell) -> price only at the end.
 */
export function generatePitch(b: Business, campaign: Campaign, tone: PitchTone = 'friendly'): Pitch {
  const svc = SERVICES[campaign.service];
  const sender = campaign.senderName.trim() || 'Hariom';
  const price = formatInr(campaign.priceInr);
  const gap = gapSentence(b);
  const proof = `${b.rating}★ from ${b.reviews.toLocaleString('en-IN')} reviews`;

  const emailSubject = `A free demo ${svc.short === 'a website' ? 'homepage' : 'concept'} for ${b.name}?`;

  let emailBody: string;
  let whatsapp: string;

  if (tone === 'short') {
    emailBody = [
      `Hi ${b.ownerFirstName},`,
      ``,
      `I'm ${sender}, a frontend developer. ${b.name} has ${proof} — clearly customers love you. But ${gap}.`,
      ``,
      `I've already made a free demo for ${b.name} so you can see exactly how it would look. Want me to send it? No obligation.`,
      ``,
      `If you like it, the full ${svc.label.toLowerCase()} is ${price} (50% advance, rest on delivery).`,
      ``,
      `— ${sender}`,
    ].join('\n');
    whatsapp = `Hi ${b.ownerFirstName}, I'm ${sender}. ${b.name} has ${proof}, but ${gap}. I've made a free demo for you — shall I send it here? If you like it, it's ${price}. No obligation.`;
  } else if (tone === 'professional') {
    emailBody = [
      `Dear ${b.ownerFirstName},`,
      ``,
      `I am ${sender}, a frontend developer working with local businesses in ${b.city}. I came across ${b.name} in ${b.area} — ${proof} is an impressive record.`,
      ``,
      `One gap stood out: ${gap}. That means ready-to-buy customers are likely choosing competitors who are easier to find and contact.`,
      ``,
      `Rather than asking you to imagine a solution, I have prepared a complimentary demo tailored to ${b.name} — ${svc.deliverable}. I would be glad to share it for your review, with no obligation.`,
      ``,
      `Should you wish to proceed, the complete ${svc.label.toLowerCase()} is ${price}, with 50% payable in advance and the balance on delivery.`,
      ``,
      `Best regards,`,
      sender,
    ].join('\n');
    whatsapp = `Hello ${b.ownerFirstName}, I'm ${sender}, a frontend developer. ${b.name} (${proof}) stood out to me, but ${gap}. I've prepared a free demo tailored to ${b.name} — may I share it here for your review? If you like it, the full ${svc.label.toLowerCase()} is ${price} (50% advance). No obligation either way.`;
  } else {
    emailBody = [
      `Hi ${b.ownerFirstName},`,
      ``,
      `I'm ${sender} — I build websites and AI ads for local businesses like yours. I found ${b.name} in ${b.area} and honestly, ${proof} tells me you're doing something right.`,
      ``,
      `The one thing holding you back: ${gap}. People ready to visit or book often pick the place that's easiest to find.`,
      ``,
      `So instead of a sales pitch, I've already built a free demo for ${b.name} — ${svc.deliverable}. Want me to send it over? If you don't like it, no hard feelings and no cost.`,
      ``,
      `And if you do like it, the full ${svc.label.toLowerCase()} is just ${price} (50% advance, rest only when it's live).`,
      ``,
      `Thanks for your time,`,
      sender,
    ].join('\n');
    whatsapp = `Hi ${b.ownerFirstName}, I'm ${sender}, I make websites & AI ads for local businesses. ${b.name} has ${proof} — amazing! But ${gap}. So I built a free demo for ${b.name} to show you how it could look. Shall I send it here? If you like it, it's only ${price}. If not, no problem at all.`;
  }

  return { emailSubject, emailBody, whatsapp };
}

/**
 * Optional AI enhancement via any OpenAI-compatible endpoint.
 * The key is supplied by the user and stored only in their browser.
 * Returns null on any failure so callers fall back to generatePitch().
 */
export async function enhancePitchWithAI(
  b: Business,
  _campaign: Campaign,
  base: Pitch,
  settings: { endpoint: string; apiKey: string; model: string },
): Promise<Pitch | null> {
  if (!settings.endpoint || !settings.apiKey) return null;
  try {
    const res = await fetch(settings.endpoint.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.apiKey}` },
      body: JSON.stringify({
        model: settings.model || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'You rewrite outreach pitches for a freelancer. Keep every fact identical, keep the price at the end, keep it warm and concise. Reply with JSON only: {"emailSubject": string, "emailBody": string, "whatsapp": string}.',
          },
          {
            role: 'user',
            content: `Business: ${b.name}, ${b.category} in ${b.area}, ${b.city}. Rating ${b.rating}, ${b.reviews} reviews.\n\nCurrent pitch:\nSubject: ${base.emailSubject}\n${base.emailBody}\n\nWhatsApp:\n${base.whatsapp}`,
          },
        ],
        temperature: 0.7,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? '';
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim()) as Partial<Pitch>;
    if (parsed.emailSubject && parsed.emailBody && parsed.whatsapp) {
      return { emailSubject: parsed.emailSubject, emailBody: parsed.emailBody, whatsapp: parsed.whatsapp };
    }
    return null;
  } catch {
    return null;
  }
}
