# ClientHunter Agent

**An autonomous client-hunting agent for freelancers and small agencies.**

Your next client is a local business with great reviews and no website. ClientHunter Agent finds them, audits their web presence, generates a demo homepage from their own data, writes a personalised pitch, and runs your sales pipeline — so you pitch with proof, not promises.

Built solo for the **Zyrelyx Global AI Hackathon** (AI agents / autonomous SaaS) by Hariom Kushwaha, a frontend developer who is hunting his own first clients. This tool solves the builder's real problem.

![ClientHunter Agent dashboard](submission/screenshots/01-home.png)

**Live demo:** https://clienthunter-agent.vercel.app

## The problem

Freelancers lose weeks to manual prospecting: scrolling Google Maps, guessing who needs a website, writing cold pitches that get ignored. Meanwhile thousands of cafes, salons, gyms and boutiques have 4.5★ ratings and hundreds of reviews — but no website, or only an Instagram page. Customers searching on Google can't find their services, prices or timings, so they choose a competitor who is easier to find.

The businesses are ready to buy. Freelancers just can't find and pitch them fast enough.

## The solution — an agent, not a spreadsheet

Give the agent a city, a business type, the service you sell and your price. It then works autonomously, showing its reasoning step by step:

1. **Plans the hunt** — target, offer and demo-first strategy.
2. **Discovers businesses** matching the target.
3. **Audits web presence** — no website / Instagram-only / outdated / good.
4. **Scores opportunity 0–100** with transparent, per-point reasons (web gap, rating, review volume, Instagram audience, years in business). No black box.
5. **Generates a demo homepage** for any lead, rendered live from that business's own name, rating, services, highlights and hours — the "wow" artefact you send before asking for money.
6. **Writes the pitch** — personalised email + WhatsApp versions in three tones. Strategy baked in: compliment with real numbers → name the specific gap → free demo first → price only at the end.
7. **Runs the pipeline** — drag-and-drop board (New → Pitched → Replied → Demo Sent → Won), pipeline value tracking, CSV export, everything persisted in localStorage.

![Ranked leads with transparent scoring](submission/screenshots/03-leads-and-demo.png)

## Why demo-first wins clients

Cold pitches ask a busy owner to imagine value. ClientHunter flips it: the owner sees *their own business* as a polished website before any price is mentioned. The pitch writes itself around that artefact.

## Features

- Autonomous agent run with a live reasoning timeline and progress
- Transparent opportunity scoring with full point-by-point explanations
- Live demo-homepage generator (per-business branding, services, reviews, CTAs)
- Personalised email + WhatsApp pitch generator (friendly / professional / short)
- Optional AI pitch polishing via any OpenAI-compatible endpoint (bring your own key; stored only in your browser; graceful fallback to the built-in writer)
- Drag-and-drop client pipeline with per-stage potential value
- Dashboard stats: scanned, hot leads, demos generated, pipeline value, clients won
- CSV lead export
- Fully offline-capable: no API keys, no backend, no paid services
- Interactive 3D territory globe (pure canvas, drag to rotate) with ranked city markets
- KPI analytics band with opportunity-distribution chart and ROI projector (close-rate slider)
- One-click campaign pack per lead: demo homepage + email + WhatsApp + day 0/3/7 follow-up sequence
- Approval mode: the agent prepares, a human approves every send (responsible autonomy)
- Responsive, accessible SaaS workspace (keyboard-navigable leads, focus states, reduced-motion support)

## Honest demo-data note

This build runs on a **seeded dataset of 24 fictional-but-realistic businesses** (3 cities × 4 categories) so judges can evaluate the complete agent flow offline with zero API keys. The UI labels this "DEMO DATA" at all times — **no live scraping is claimed or performed**. The discovery layer (`src/lib/data.ts`) is deliberately isolated so a production build can swap in a Google Places / Maps API connector without touching scoring, demo generation, pitching or the pipeline.

## Tech stack

- React 19 + TypeScript + Vite
- Hand-written CSS design system (no UI framework)
- Vitest unit tests for scoring, discovery, pitch generation and CSV export
- localStorage persistence (pipeline, campaign, settings)
- Optional OpenAI-compatible API for pitch polishing

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests
npm run build    # production build -> dist/
npm run preview  # preview the production build
```

## Project structure

```
src/
  App.tsx                 # agent orchestration + UI
  components/
    DemoPreview.tsx       # generated demo homepage
    Pipeline.tsx          # drag-and-drop CRM board
    Globe.tsx             # interactive 3D territory globe (canvas)
    icons.tsx             # inline SVG icon set
  lib/
    types.ts              # domain types, services, stages
    data.ts               # seeded demo dataset (swap for Places API)
    scoring.ts            # transparent opportunity scoring
    pitch.ts              # pitch generator + optional AI enhancement
    campaign.ts           # campaign pack, ROI estimator, territory ranking
    csv.ts                # lead export
    agent.test.ts         # unit tests (17 total with campaign.test.ts)
submission/               # Devpost text, screenshots, thumbnail, pitch deck, video script
```

## Roadmap

- Google Places API connector for live discovery (with rate-limit-safe pacing)
- One-click demo deployment per lead (unique shareable URL)
- Reply detection that moves pipeline stages automatically
- Multi-service campaigns and team pipelines
- WhatsApp Business API sending (opt-in, template-approved)

## Credits

- Interactive 3D globe adapted from the "Interactive Globe" component by
  [dev.yadhakim on 21st.dev](https://21st.dev/@dev.yadhakim/components/interactive-globe),
  re-coloured to this design system with market markers for the scanned cities.
- KPI/analytics band adapts the "Advanced Stats" pattern by
  [uilayout.contact on 21st.dev](https://21st.dev/@uilayout.contact/components/advanced-stats),
  rebuilt dependency-free with SVG.
- Core code built solo on 28 December 2026, inside the Zyrelyx hackathon window (1–31 December).

## License

MIT — see [LICENSE](LICENSE).
