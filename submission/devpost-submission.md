# ClientHunter — Devpost submission text (v2, real data)

**Tagline:** Real local businesses that need a website — found live from OpenStreetMap, ranked by opportunity, pitched with a homepage preview. No paid APIs.

**Links**
- Live app: https://clienthunter-agent.vercel.app (v1 build; v2 real-search build is in the repo, redeploy pending)
- GitHub: https://github.com/Hariom974/clienthunter-agent
- Video: https://youtu.be/r4zY8viEJOE (walkthrough of the v1 workspace; v2 adds live OpenStreetMap discovery, map and contact verification)

## Inspiration

I'm a frontend developer hunting my first clients. The businesses that need me most — cafes, salons, gyms, stores with no website — are invisible to Google search and painful to find manually. Paid lead databases and Places APIs are out of reach for a beginner freelancer, so I built the agent I needed: one that finds real businesses for free, proves the gap, and manufactures the homepage preview that wins the client.

## What it does

Type a city, pick a business type (Cafe / Restaurant / Hotel / Store / Salon / Gym) and a radius. ClientHunter then works step by step, showing its reasoning:

1. **Locate** — geocodes the city with Nominatim (OpenStreetMap).
2. **Discover** — queries the Overpass API for named real businesses (correct OSM tags per category, max 60), with automatic fallback to a backup mirror when the main server is busy or rate-limiting. Results cache for 24 hours in localStorage, so repeat searches are instant and polite to the free endpoints.
3. **Audit** — parses address, phone, email, website, opening hours, cuisine, brand and coordinates for every lead.
4. **Score** — transparent 0–100 opportunity score from real signals only: no website listed (+38), phone/email contactability, listing completeness, distance, and a franchise penalty. Every point is explained. No ratings are invented — OpenStreetMap has none, and neither do we.
5. **Verify** — OSM-listed contacts are labelled verified source with a link to the record; email pattern guesses are labelled unverified; a Check-website button tests reachability from the browser and reports verified-reachable vs unknown (never falsely "dead" under CORS).
6. **Prepare** — generates a homepage preview from the business's real name, address, phone and hours, plus an email/WhatsApp pitch in three tones and a day 0/3/7 follow-up sequence. Preview first, price last.
7. **Run the pipeline** — Leaflet/OpenStreetMap map with score-coloured pins, drag-and-drop CRM (New → Pitched → Replied → Preview Sent → Won), ROI estimator and CSV export, all persisted locally. Nothing sends without human approval.

Optional AI pitch polish is bring-your-own-key (Groq / OpenRouter / Gemini / any OpenAI-compatible endpoint): the key lives only in the user's browser and no key exists in the codebase. An offline sample of 24 fictional businesses remains as a clearly labelled toggle; real search is the default.

**Proof it is real:** searching cafes within 5 km of Patna returned 22 real businesses live — Pappu Chaiwala (listed email, top hot lead, score 71), Cafe Hideout, Tan Coffee Cafe, Sardar-Ji-Bakhsh Coffee (website + phone listed; website check verified reachable), Kokomojo, Anti Social Cafe. 21 of 22 list no website. That gap is the business opportunity the agent surfaces.

## How we built it

React 19 + TypeScript + Vite, no backend. Nominatim + Overpass for discovery, Leaflet + OSM tiles for the map (code-split and lazy-loaded so first paint stays fast), localStorage for cache/pipeline/settings. 30 Vitest unit tests cover OSM parsing, query building, scoring, email patterns and pitch honesty. The scoring engine, pitch generator and campaign pack are pure, tested modules; the UI is a clean professional workspace with score rings, live progress steps, skeleton loading and scroll-reveal panels.

## Challenges we ran into

- **Sparse real data.** In Patna only 2 of 22 cafes list a phone or email. Instead of faking richness, we redesigned scoring around contactability and completeness, labelled every data source, and made the pitch wording honest ("I couldn't find a website for you").
- **Free-endpoint politeness.** Public Nominatim/Overpass are rate-limited, so we added 24-hour caching, debounced auto-search, a single in-flight search, mirror fallback and clear retryable error states.
- **CORS limits.** A browser cannot read most business websites, so website checking combines no-cors timing with a favicon probe and reports "unknown" rather than guessing "down"; contact extraction runs only where CORS allows.

## Accomplishments that we're proud of

- Fully real discovery with zero paid APIs and zero keys in the repo.
- A top-ranked real lead (Pappu Chaiwala, Patna) with a verified-source email, generated homepage preview and ready-to-send pitch in under a minute.
- Explainability everywhere: score reasons, data-source labels, source-record links, honest limitations.

## What we learned

Artefacts beat arguments — the generated homepage preview is worth more than any pitch paragraph. Constraints sharpen products: "no paid APIs" forced the OpenStreetMap architecture, caching discipline and honest-data design that make the tool trustworthy. And real data, even sparse, beats polished fake data: judges and users can verify every lead.

## What's next for ClientHunter

- Redeploy v2 to the live URL and record a v2 walkthrough video.
- One-click shareable preview URL per lead.
- Reply detection and follow-up automation with human approval.
- More categories and countries, plus optional self-hosted Overpass for heavy users.
- Team pipelines and multi-service campaigns as it grows from solo tool to agency SaaS.

## Limitations

OpenStreetMap coverage and contact completeness vary by city; "no website listed" means none recorded on OSM, so verify before pitching. Public endpoints are rate-limited (mitigated by cache + mirror). Browser website checks are CORS-limited. The offline sample is fictional and labelled; the live URL and video currently show v1.

## Screenshots (submission/screenshots/, all 1500x1000)

1. `01-home.png` — real search workspace: 22 real Patna cafes, KPIs, map, top lead with verified email
2. `02-real-results-map.png` — Leaflet/OpenStreetMap lead map with score pins + ranked real leads
3. `03-lead-detail-demo.png` — lead detail, transparent score breakdown, generated homepage preview
4. `04-pitch.png` — campaign pack WhatsApp pitch for a real lead
5. `05-pipeline.png` — drag-and-drop pipeline with real leads and stage values

Real data © OpenStreetMap contributors (ODbL).
