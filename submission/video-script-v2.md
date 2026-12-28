# ClientHunter Agent — Video Script v2 (voiceover technical walkthrough)

**Format required by Zyrelyx:** 2–4 minutes, YouTube/Vimeo public or unlisted, technical
walkthrough with voiceover. Content: problem, how it works, technical architecture,
potential impact, project in action.
**Target runtime:** 2:45 (narration ≈ 410 words at a natural ~150 wpm).
**Recording:** screen-record the live app at 1920×1080, real clicks, cursor visible.
Do not use the old captioned montage. Screenshots listed per segment are the fallback
frames if any live segment needs a cutaway.

---

## 0:00–0:25 — Problem / who it is for

| Time | Narration (exact) | On-screen action | Fallback frame |
|---|---|---|---|
| 0:00 | "I'm Hariom, a frontend developer hunting my first clients. And I kept finding the same thing:" | Workspace already open, agent mid-run; slow push-in on the KPI band | `01-home.png` |
| 0:07 | "local businesses with four-point-six-star ratings and over a thousand reviews — and no website. On Google, they are invisible." | Cursor traces the top lead row: Filter Kaapi Co., 92, "Instagram only" | `01-home.png` |
| 0:16 | "Cold pitches to these owners get ignored. So I built an agent that does the whole hunt — and shows proof before it ever mentions price. This is ClientHunter." | Click **Run agent**; activity timeline starts | `02-agent-run.png` |

## 0:25–1:50 — Live demo (real clicks, real output)

| Time | Narration (exact) | On-screen action | Fallback frame |
|---|---|---|---|
| 0:25 | "I set the territory — all cities, all business types — the service I sell, and my price. Then the agent takes over." | Point at campaign rail fields (already set); agent running state visible | `02-agent-run.png` |
| 0:36 | "It plans, discovers twenty-four businesses, audits their web presence — eight have no website at all, eight are Instagram-only — and scores every one." | Activity timeline steps appear one by one; leads stream into the list | `02-agent-run.png` |
| 0:52 | "Fifteen hot leads. And the scoring is transparent: this cafe ranks ninety-two because Instagram-only is plus thirty-four, the rating plus twenty, review volume plus twenty. No black box." | Click lead #1; cursor traces the "Why this score" bars | `03-leads-and-demo.png` |
| 1:08 | "Now the part that wins clients. The agent has already generated a demo homepage from this business's own data — its name, its rating, its services, tap-to-call and WhatsApp." | Scroll the demo homepage slowly: hero, services, review, footer | `03-leads-and-demo.png` |
| 1:24 | "And the full campaign pack: a personalised email, a WhatsApp opener, and a day-zero, day-three, day-seven follow-up sequence. Price appears only at the very end. Demo first, trust first." | Click Email tab → WhatsApp tab → Follow-up sequence tab | `04-pitch.png` |
| 1:40 | "I approve the pack, and the lead moves into my pipeline. Nothing sends without my approval — that is deliberate." | Click **Approve campaign pack**; pack-ready confirmation; scroll to pipeline | `05-pipeline.png` |

## 1:50–2:30 — Technical architecture / how the agent works

| Time | Narration (exact) | On-screen action | Fallback frame |
|---|---|---|---|
| 1:50 | "Under the hood, this is React and TypeScript with a modular agent core. A discovery layer feeds an audit and a weighted scoring engine — every point carries a human-readable reason, and the logic is unit-tested." | Drag a pipeline card to another stage; KPI band and territory ranking visible | `05-pipeline.png` |
| 2:04 | "The demo generator themes itself from each business's data. The pitch writer works fully offline, with optional AI polish through any OpenAI-compatible endpoint — the key never leaves the browser." | Back to lead detail; switch pitch tone Friendly → Professional | `04-pitch.png` |
| 2:18 | "One honesty note: this build runs on a seeded demo dataset, labelled right here in the product, so it works with zero API keys. The discovery module swaps to a Places API in production — the agent logic does not change." | Cursor points at the "Demo data" badge in the top bar; drag the 3D globe | `01-home.png` |

## 2:30–3:00 — Impact + close

| Time | Narration (exact) | On-screen action | Fallback frame |
|---|---|---|---|
| 2:30 | "For a solo freelancer, hours of manual hunting become a four-second run — with a demo artefact that converts better than a cold pitch. At a twenty percent close rate, this one hunt projects three clients." | ROI slider: move close rate, projected revenue updates | `01-home.png` |
| 2:44 | "And the businesses that most need a web presence get shown one, built from their own reviews, before being asked to pay." | Scroll back to the generated demo homepage hero | `03-leads-and-demo.png` |
| 2:53 | "ClientHunter: find clients before your competitors do. Try it live — link below. Thank you." | End card: logo, name, live URL (clienthunter-agent.vercel.app), 3 seconds | `thumbnail.png` |

---

## Production notes

- **Voice:** natural English, confident, not salesy. Pause briefly at each segment break.
- **Music:** low, instrumental, ducked under voice; no stock "corporate uplift" clichés.
- **Captions:** burn in or upload SRT — judges may watch muted first.
- **Cursor:** visible, smooth movements; pre-position before each click. Record at 1080p, export H.264.
- **Before recording:** fresh browser profile (clean localStorage) so the auto-run and
  counters play from zero; set price ₹3,999 and name "Hariom" in the campaign rail.
- **Timing check:** if narration runs long, trim segment 1:50–2:30 first; hard cap 4:00,
  target 2:45. Never speed up the voice to fit.
- **Upload:** YouTube or Vimeo, public or unlisted, title
  "ClientHunter Agent — Autonomous Client-Hunting AI Agent | Zyrelyx Global AI Hackathon".

---

## Production record (actual, 2026-12-28)

- **Final video:** `submission/clienthunter-demo-v2.mp4` — **2:55.4** (175.38s), 1920×1080, 30fps, H.264 + AAC 48kHz stereo, 36.9 MB, faststart. Within Zyrelyx 2–4 min rule.
- **Voice:** synthesized natural English, warm professional male voice ("Chip"), exact script narration, synthesized per segment (problem 27.0s / demo 69.0s / architecture 43.0s / impact 29.3s) with 0.7s pauses between segments; loudness-normalized to −16 LUFS, peak −1.5 dB. Narration audio saved as `submission/clienthunter-narration-v2.mp3`.
- **Visuals:** title card (2.5s) → screenshot segments per script mapping with slow Ken Burns zoom/pan and 0.6s crossfades → end card with live URL (holds 2.5s after narration). Warm-paper/green design matching the product.
- **Captions:** burned in, white bold on black box, bottom centre, timed per narration line.
- **Music:** none (deliberate — voice only, no stock clichés).
- **Known limitation:** polished screenshot motion, not a live screen recording with real clicks/cursor. A live recording per the shot list above would be stronger if time permits before the deadline.
