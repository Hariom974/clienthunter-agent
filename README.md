# ClientHunter — Real local leads, no paid APIs

**Find real local businesses that need a website, rank them by opportunity, and pitch with a homepage preview — before talking money.**

ClientHunter discovers real businesses live from **OpenStreetMap** (Nominatim geocoding + Overpass API — free, no API key), scores each lead on transparent real signals, generates a homepage preview from the business's own data, writes a preview-first pitch and campaign pack, and runs your sales pipeline. Built solo by Hariom Kushwaha, a frontend developer hunting his own first clients — this is the tool he wanted to exist.

![ClientHunter workspace with real Patna cafe leads](submission/screenshots/01-home.png)

- **Live app:** https://clienthunter-agent.vercel.app *(real OpenStreetMap search is the default — try Cafes within 5 km of Patna)*
- **Demo video:** https://youtu.be/7j6RXaX0f9w
- **Repo:** https://github.com/Hariom974/clienthunter-agent

## Real search (default)

Type any city, pick a business type (Cafe / Restaurant / Hotel / Store / Salon / Gym) and a radius (1–15 km). ClientHunter:

1. **Locates** the city with Nominatim.
2. **Discovers** named businesses with Overpass (correct OSM tags per category, node + way, max 60), with automatic fallback to a backup Overpass mirror on rate-limit/busy errors.
3. **Parses** name, address (`addr:*`), phone, email, website, opening hours, cuisine, brand and coordinates.
4. **Caches** results 24 hours in localStorage — one search is at most two requests, polite to the free public endpoints. A refresh button skips the cache.
5. **Shows progress** step by step, with skeleton loading and a retryable error state.

Verified live (28 Dec 2026): searching cafes within 5 km of Patna returned **22 real businesses** — Pappu Chaiwala (with a listed email, top-scored hot lead at 71), Cafe Hideout, Tan Coffee Cafe, Sardar-Ji-Bakhsh Coffee (website + phone listed), Kokomojo, Anti Social Cafe and more. **21 of 22 list no website.** That gap is the product.

## Transparent scoring — real signals only

No invented ratings: OpenStreetMap has none, so real leads are scored only on what is true:

- **No website listed** — the biggest gap (+38)
- **Contactability** — phone listed (+16), email listed (+16, labelled verified source)
- **Completeness** — address, hours, cuisine, richer listing = established owner
- **Distance** from the search centre
- **Franchise penalty** (−20) — chains decide at HQ, not with freelancers

Every point is explained in the lead detail. Hot ≥ 70, Warm ≥ 52.

## Contact verification, honestly labelled

- Email/phone from OpenStreetMap tags are labelled **verified source**, with a link to the source record.
- No email listed? Pattern guesses (`info@…`, `hello@…`) are shown dashed and labelled **unverified — check before sending**.
- **Check website** button: browser reachability test (no-cors timing + favicon) reporting *verified reachable* vs *status unknown* (CORS can hide a live site, so it never claims "dead"), plus best-effort contact-email extraction where the site allows CORS.

## Map, preview, pitch, pipeline

- **Working contact actions everywhere**: tap-to-call (`tel:`), WhatsApp pitch/booking (`wa.me` with prefilled polite message), Google Maps, send-email (`mailto:` with pitch filled), copy phone/email, and one-click download of the generated homepage as a standalone HTML file. No phone listed = buttons honestly disabled with a tooltip, never dead clicks.

- **Leaflet + OpenStreetMap map** (code-split, lazy-loaded), pins coloured by score, click a pin to open the lead. Full OSM attribution.
- **Generated homepage preview** per lead from its real name, category, address, phone and hours — the artefact you send before price.
- **Campaign pack**: email + WhatsApp pitch in three tones, day 0/3/7 follow-ups, copy buttons everywhere. Strategy: real-fact compliment → specific gap → free preview first → price last.
- **Pipeline CRM**: drag-and-drop New → Pitched → Replied → Preview Sent → Won, stage values, ROI estimator, CSV export with real contact fields — persisted in localStorage.
- **Offline sample toggle**: 24 fictional businesses, clearly labelled, for evaluating without network. Sample ratings exist only there.

## Bring-your-own-key AI polish (optional)

Everything works with no key. To AI-polish a pitch, open Settings and add your own key for **Groq, OpenRouter, Google Gemini, or any OpenAI-compatible endpoint**. The key is stored only in your browser's localStorage, sent only to your chosen provider, can be cleared in one click, and **no key exists anywhere in this codebase**.

## Tech

React 19 + TypeScript + Vite. Leaflet for the map (lazy chunk). Vitest unit tests (30) covering OSM parsing, Overpass query building, real-signal scoring, email patterns/extraction and pitch honesty. No backend, no paid APIs, no tracking.

```bash
npm install
npm run dev     # local dev
npm test        # 30 unit tests
npm run build   # production build (map code-split)
```

## Limitations (honest)

- OpenStreetMap coverage varies by city; contact fields are often sparse (in the Patna cafe search only 2 of 22 listed a phone or email). The score reflects that instead of hiding it.
- "No website listed" means none is listed on OpenStreetMap — a business may have one that isn't recorded. Verify before pitching; the pitch wording ("I couldn't find a website for you") reflects this.
- Public Nominatim/Overpass endpoints are rate-limited; the 24-hour cache and mirror fallback keep usage polite, but heavy use should self-host or use a commercial provider.
- Website reachability from the browser is CORS-limited: reachable can be verified, "down" cannot.
- Nothing sends automatically: the agent prepares, the human approves every send.

## Data attribution

Real business data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database License (ODbL), via Nominatim and Overpass.
