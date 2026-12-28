# Devpost Submission — ClientHunter Agent
### Zyrelyx Global AI Hackathon (AI agents / autonomous SaaS) · Solo entry · Hariom Kushwaha

---

## Project name
**ClientHunter Agent**

## Tagline (one line)
Autonomous agent that finds local businesses with great reviews and no website, builds their demo homepage, writes the pitch, and runs your client pipeline.

## Built with (tags)
react, typescript, vite, javascript, css, canvas, ai-agent, autonomous-agent, saas, crm, localstorage, vitest, openai-compatible-api, 21st-dev

## Try it
- Live demo: https://clienthunter-agent.vercel.app
- Code: _<parent agent: insert GitHub repo URL — github.com/Hariom974>_
- Run locally: `npm install && npm run dev` → http://localhost:5173 (works fully offline, no API keys)
- Video: https://youtu.be/r4zY8viEJOE (2:55 voiceover technical walkthrough, unlisted)
- Pitch deck: `submission/ClientHunter-Agent-Pitch-Deck.pdf` · Thumbnail: `submission/thumbnail.png` (1500x1000)

**60-second judging path:** open the demo (the agent runs automatically) → watch the activity timeline and KPI band → open the #1 hot lead → read its score breakdown → see the generated demo homepage → open the campaign pack (email, WhatsApp, day 0/3/7 follow-ups) → approve it into the pipeline → drag cards between stages → Export CSV.

---

## Inspiration

I'm a frontend developer hunting my first clients. For weeks I did prospecting by hand: scrolling maps, checking whether a cafe or salon had a website, writing cold pitches that mostly went unanswered. The painful insight: **the clients already exist and are ready to buy** — thousands of local businesses have 4.5★ ratings and hundreds of reviews but no website, or only an Instagram page. Customers searching on Google can't find their services or timings, so they pick a competitor. The bottleneck isn't demand; it's that a solo freelancer can't find, audit, and pitch these businesses fast enough. So I built an autonomous agent to do the entire hunt — and I use it for my own client search. This is not a toy problem; it's my daily problem, productised.

## What it does

ClientHunter Agent is an autonomous SaaS agent for freelancers and small agencies. You give it four inputs — city, business type, the service you sell (website / AI ad / Google+WhatsApp setup), and your price — and the agent takes over, narrating each step in a live reasoning timeline:

1. **Plans the hunt** — target segment, offer, and a demo-first strategy.
2. **Discovers businesses** matching the target.
3. **Audits web presence** — classifies each business: no website, Instagram-only, outdated, or good.
4. **Scores opportunity 0–100** — transparently, with a point-by-point explanation for every lead (web gap, rating, review volume, Instagram audience, years in business). Judges and users can verify exactly why a lead ranked #1. No black box.
5. **Generates a demo homepage** for any lead, rendered live from that business's own name, tagline, rating, services, highlights and hours, with per-business branding. This is the core innovation: instead of asking a busy owner to imagine value, you send them *their own business* as a polished website before mentioning money.
6. **Writes the pitch** — personalised email and WhatsApp versions in three tones, following a proven structure: compliment with real numbers → name their specific gap → free demo first → price only at the end. An optional OpenAI-compatible endpoint can AI-polish the copy; the built-in writer works fully offline.
7. **Builds the campaign pack** — email, WhatsApp opener and a day 0 / 3 / 7 follow-up sequence generated together per lead.
8. **Runs the pipeline** — a drag-and-drop CRM (New → Pitched → Replied → Demo Sent → Won) with pipeline value, an ROI projector (expected clients and revenue at a chosen close rate), territory ranking by city, an interactive 3D globe of scanned markets, dashboard analytics, and CSV export, persisted across sessions.
9. **Asks before it acts** — approval mode is on by default: the agent prepares everything, a human approves every send. Responsible autonomy, not a spam cannon.

The result: a freelancer goes from "I need clients" to a ranked, pitch-ready pipeline with demo artefacts in under a minute.

## How we built it

Solo build with React 19, TypeScript and Vite, plus a hand-written CSS design system (no UI framework) for a restrained, product-first SaaS workspace. Core code was built on 28 December 2026, inside the hackathon window (1-31 December). The agent's brain is deliberately modular and testable:

- `scoring.ts` — the transparent opportunity-scoring engine; every point carries a human-readable reason.
- `pitch.ts` — the offline pitch generator plus optional AI enhancement against any OpenAI-compatible API (bring-your-own key, stored only in the browser, graceful fallback).
- `DemoPreview.tsx` — the demo-homepage generator that themes itself from each business's data.
- `Pipeline.tsx` — drag-and-drop CRM with localStorage persistence.
- `campaign.ts` — campaign-pack follow-up sequences, ROI estimation and territory ranking.
- `Globe.tsx` — interactive 3D territory globe (pure canvas, drag to rotate, pauses off-screen, respects reduced motion), adapted from the "Interactive Globe" component by dev.yadhakim on 21st.dev. The KPI/analytics band adapts the "Advanced Stats" pattern by uilayout.contact on 21st.dev. Both credited here and in the README per hackathon rules.
- `data.ts` — the discovery layer, isolated behind one module.

**Honesty note on data:** this build ships with a seeded dataset of 24 fictional-but-realistic businesses across 3 cities and 4 categories, clearly labelled "DEMO DATA" in the UI, so the complete agent flow can be evaluated offline with zero API keys. No live scraping is claimed. The discovery module is designed to swap in a Google Places API connector for production without touching scoring, demo generation, pitching, or the pipeline.

Quality bar: 17 Vitest unit tests cover scoring behaviour, discovery filtering, pitch structure (including the demo-before-price rule), and CSV export. The production build passes cleanly and the app needs no backend and no paid APIs.

## Challenges we ran into

- **Making the agent feel autonomous without faking it.** A spinner and a results table wouldn't sell "agent". The solution was a real reasoning timeline: each step reports actual computed facts (how many businesses have no website, how many scored 80+, who the top target is), so the narration is grounded in the run's own data.
- **Scoring that a freelancer can trust.** Early versions were a single magic number. Rebuilding it as transparent, per-point reasons — including service-fit adjustments, e.g. an Instagram audience matters more when selling AI ads — made rankings explainable and debuggable.
- **The demo homepage had to look genuinely good for *any* business.** Generic templates look fake. The generator derives accent colour, hero copy, services, highlights, review proof and CTAs from each business's own data, so every demo feels bespoke.
- **Pitch copy that doesn't sound like spam.** The generator enforces structure (proof → gap → demo → price last) across three tones and three services, and unit tests assert the price never appears before the demo offer.

## Accomplishments that we're proud of

- A complete autonomous loop — plan → discover → audit → score → generate artefact → write pitch → manage pipeline — in one polished, working product, built solo.
- The demo-first insight turned into a working generator: a bespoke homepage per lead in one click.
- Fully offline-capable with zero API keys, yet AI-enhanceable via any OpenAI-compatible endpoint.
- Transparent, tested agent logic: 17 passing unit tests, clean production build, responsive UI, every control functional.
- It solves the builder's real, current problem — I'm actively hunting my first frontend clients, and this is the tool I wanted to exist.

## What we learned

- **Artefacts beat arguments.** The demo homepage is worth more than any pitch paragraph; the agent's job is to manufacture proof at scale.
- **Explainability is a feature, not a nicety.** Showing *why* a lead scored 94 makes users trust and act on the ranking.
- **Constraints sharpen products.** "No backend, no keys, works offline" forced clean modular design — and made the demo judge-proof.
- Autonomous SaaS doesn't need to be a chatbot. A goal-driven agent with a visible plan, tools, and artefacts is the stronger pattern for business workflows.

## What's next for ClientHunter Agent

- **Live discovery** via Google Places API (rate-limit-safe, opt-in), replacing the seeded demo dataset.
- **One-click demo deployment** — a unique shareable URL per lead to send owners directly.
- **Follow-up sequences** with reply detection, so the agent keeps nurturing while the freelancer builds.
- **WhatsApp Business API sending** with approved templates and opt-in compliance.
- **Team pipelines and multi-service campaigns** as it grows from solo tool to agency SaaS, with subscription pricing per seat.

---

## Screenshots (in submission/screenshots/)
All 1500x1000 (3:2) in `submission/screenshots/`:
1. `01-home.png` — workspace: campaign rail, 3D territory globe, KPI band, ranked leads, lead detail
2. `02-agent-run.png` — agent running: activity timeline, progress, leads streaming in
3. `03-leads-and-demo.png` — ranked leads, transparent score breakdown, generated demo homepage
4. `04-pitch.png` — campaign pack with day 0/3/7 follow-up sequence
5. `05-pipeline.png` — drag-and-drop client pipeline with stage values

## Video
https://youtu.be/r4zY8viEJOE — 2:55 voiceover technical walkthrough (problem → demo → architecture → impact), unlisted on YouTube. Timed narration script in `submission/video-script-v2.md`.
