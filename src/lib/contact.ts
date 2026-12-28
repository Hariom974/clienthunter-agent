import type { Business } from './types';

/** Digits only, with country code. Indian 10-digit numbers get 91. */
export function phoneDigits(phone?: string): string {
  if (!phone) return '';
  let d = phone.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = '91' + d.slice(1);
  if (d.length === 10) d = '91' + d;
  return d.length >= 11 && d.length <= 15 ? d : '';
}

export function telHref(phone?: string): string | null {
  const d = phoneDigits(phone);
  return d ? `tel:+${d}` : null;
}

export function whatsappHref(phone: string | undefined, message: string): string | null {
  const d = phoneDigits(phone);
  return d ? `https://wa.me/${d}?text=${encodeURIComponent(message)}` : null;
}

export function bookingMessage(b: Business): string {
  return `Hello ${b.name}, I would like to book a visit. Please let me know a suitable time. Thank you!`;
}

export function mapsHref(b: Business): string {
  const q = b.lat != null && b.lon != null
    ? `${b.lat},${b.lon}`
    : [b.name, b.address || b.area, b.city].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function mailtoHref(email: string, subject: string, body: string): string {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Standalone homepage HTML the freelancer can send/share as one file. */
export function homepageHtml(b: Business): string {
  const accent = `hsl(${b.hue} 58% 36%)`;
  const tel = telHref(b.phone);
  const wa = whatsappHref(b.phone, bookingMessage(b));
  const ctas = [
    tel ? `<a class="cta solid" href="${tel}">Call ${esc(b.phone!)}</a>` : '',
    wa ? `<a class="cta line" href="${wa}" target="_blank" rel="noreferrer">WhatsApp</a>` : '',
    `<a class="cta line" href="${mapsHref(b)}" target="_blank" rel="noreferrer">Get directions</a>`,
  ].filter(Boolean).join('\n      ');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(b.name)} — ${esc(b.category)} in ${esc(b.city)}</title>
<style>body{font-family:system-ui,sans-serif;margin:0;color:#1c2420;background:#fbfaf6}main{max-width:760px;margin:0 auto;padding:48px 24px}h1{font-size:40px;line-height:1.1;margin:8px 0}.kicker{color:${accent};font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:13px}.cta{display:inline-block;padding:12px 20px;border-radius:10px;font-weight:650;text-decoration:none;margin:6px 8px 6px 0}.solid{background:${accent};color:#fff}.line{border:1px solid #d8d5c9;color:#1c2420;background:#fff}li{margin:8px 0}footer{color:#5c665f;margin-top:40px;font-size:14px}</style>
</head><body><main>
<p class="kicker">${esc(b.category)} — ${esc(b.area === b.city ? b.city : `${b.area}, ${b.city}`)}</p>
<h1>${esc(b.name)}</h1>
<p>${esc(b.tagline)}</p>
<p>${ctas}</p>
<h2>Services</h2>
<ul>${b.services.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
<footer>${esc(b.address || `${b.area}, ${b.city}`)} · ${esc(b.openingHours || b.hours)}</footer>
</main></body></html>`;
}

export function downloadHomepage(b: Business): void {
  const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'homepage';
  const url = URL.createObjectURL(new Blob([homepageHtml(b)], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}-homepage.html`;
  a.click();
  URL.revokeObjectURL(url);
}
