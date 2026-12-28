import type { Business, Campaign } from './types';
import type { Pitch } from './pitch';

/**
 * Bring-your-own-key AI polish. The key is entered by the user, kept
 * ONLY in their browser's localStorage, and sent only to the provider
 * they chose. No key exists in this codebase.
 */
export interface AiProvider { id: string; label: string; baseUrl: string; modelHint: string }

export const AI_PROVIDERS: AiProvider[] = [
  { id: 'groq', label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', modelHint: 'llama-3.3-70b-versatile' },
  { id: 'openrouter', label: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', modelHint: 'meta-llama/llama-3.3-70b-instruct:free' },
  { id: 'gemini', label: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', modelHint: 'gemini-2.0-flash' },
  { id: 'custom', label: 'Custom (OpenAI-compatible)', baseUrl: '', modelHint: 'your-model-name' },
];

export interface AiSettings { provider: string; baseUrl: string; model: string; apiKey: string }

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: 'groq',
  baseUrl: AI_PROVIDERS[0].baseUrl,
  model: AI_PROVIDERS[0].modelHint,
  apiKey: '',
};

export async function polishPitchWithAI(
  b: Business,
  _campaign: Campaign,
  base: Pitch,
  settings: AiSettings,
): Promise<Pitch> {
  if (!settings.baseUrl.trim()) throw new Error('Add a provider base URL in Settings first.');
  if (!settings.apiKey.trim()) throw new Error('Add your API key in Settings first — it stays in this browser only.');
  if (!settings.model.trim()) throw new Error('Add a model name in Settings first.');

  let res: Response;
  try {
    res = await fetch(settings.baseUrl.replace(/\/$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.apiKey.trim()}` },
      body: JSON.stringify({
        model: settings.model.trim(),
        messages: [
          {
            role: 'system',
            content:
              'You rewrite outreach pitches for a freelancer. Keep every fact identical, invent nothing, keep the price at the end, keep it warm and concise. Reply with JSON only: {"emailSubject": string, "emailBody": string, "whatsapp": string}.',
          },
          {
            role: 'user',
            content: `Business: ${b.name}, ${b.category} in ${b.area}, ${b.city}.${b.cuisine ? ` Cuisine: ${b.cuisine}.` : ''}${b.rating ? ` Rating ${b.rating}, ${b.reviews} reviews.` : ''} Website: ${b.website ?? 'none listed'}.\n\nCurrent pitch:\nSubject: ${base.emailSubject}\n${base.emailBody}\n\nWhatsApp:\n${base.whatsapp}`,
          },
        ],
        temperature: 0.7,
      }),
    });
  } catch {
    throw new Error('Could not reach the AI provider. Check the base URL and your connection.');
  }
  if (!res.ok) {
    throw new Error(`AI provider returned HTTP ${res.status}. Check your key and model name.`);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = data.choices?.[0]?.message?.content ?? '';
  let parsed: Partial<Pitch>;
  try {
    parsed = JSON.parse(text.replace(/```json|```/g, '').trim()) as Partial<Pitch>;
  } catch {
    throw new Error('AI reply was not valid JSON. Built-in pitch kept.');
  }
  if (parsed.emailSubject && parsed.emailBody && parsed.whatsapp) {
    return { emailSubject: parsed.emailSubject, emailBody: parsed.emailBody, whatsapp: parsed.whatsapp };
  }
  throw new Error('AI reply was incomplete. Built-in pitch kept.');
}
