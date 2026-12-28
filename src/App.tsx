import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import type { Campaign, Category, ScoredBusiness, ServiceId, Stage } from './lib/types';
import { SERVICES, STAGES, WEBSITE_LABEL } from './lib/types';
import { CATEGORIES, CITIES, DEMO_BUSINESSES } from './lib/data';
import { runDiscovery } from './lib/scoring';
import { enhancePitchWithAI, formatInr, generatePitch, type Pitch, type PitchTone } from './lib/pitch';
import { estimateRoi, generateFollowUps, territoryRanking } from './lib/campaign';
import { downloadCsv, leadsToCsv } from './lib/csv';
import DemoPreview from './components/DemoPreview';
import Pipeline from './components/Pipeline';
import Globe from './components/Globe';
import {
  ArrowRightIcon, ChartIcon, CheckIcon, CoffeeIcon, CopyIcon, DownloadIcon, DumbbellIcon,
  KanbanIcon, LayoutIcon, MailIcon, MessageIcon, PlayIcon, RadarIcon, ScissorsIcon,
  SearchIcon, SettingsIcon, ShieldIcon, ShirtIcon, SparkIcon, StarIcon, TargetIcon,
} from './components/icons';

interface AgentStep { title: string; detail: string; at: string }
interface AiSettings { endpoint: string; apiKey: string; model: string }

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

const CATEGORY_ICON: Record<Category, (p: { size?: number }) => JSX.Element> = {
  Cafe: CoffeeIcon, Salon: ScissorsIcon, Gym: DumbbellIcon, Boutique: ShirtIcon,
};

function useCountUp(value: number, ms = 700) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value); return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      setShown(Math.round(from + (value - from) * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

function ScoreRing({ score }: { score: number }) {
  const r = 15, c = 2 * Math.PI * r;
  const tone = score >= 80 ? 'var(--hot)' : score >= 60 ? 'var(--warm)' : 'var(--faint)';
  return (
    <span className="score-ring" role="img" aria-label={`Opportunity score ${score} of 100`}>
      <svg width="38" height="38" viewBox="0 0 38 38">
        <circle cx="19" cy="19" r={r} className="ring-track" />
        <circle cx="19" cy="19" r={r} className="ring-value" stroke={tone}
          strokeDasharray={c} strokeDashoffset={c - (score / 100) * c} />
      </svg>
      <strong>{score}</strong>
    </span>
  );
}

export default function App() {
  const [campaign, setCampaign] = useState<Campaign>(() =>
    load('ch-campaign', { city: 'All cities', category: 'All categories', service: 'website' as ServiceId, priceInr: 3999, senderName: 'Hariom' }));
  const [leads, setLeads] = useState<ScoredBusiness[]>([]);
  const [running, setRunning] = useState(false);
  const [stepsDone, setStepsDone] = useState<AgentStep[]>([]);
  const [progress, setProgress] = useState(0);
  const [selected, setSelected] = useState<ScoredBusiness | null>(null);
  const [stages, setStages] = useState<Record<string, Stage>>(() => load('ch-stages', {}));
  const [demosMade, setDemosMade] = useState<string[]>(() => load('ch-demos', []));
  const [tone, setTone] = useState<PitchTone>('friendly');
  const [pitch, setPitch] = useState<Pitch | null>(null);
  const [pitchTab, setPitchTab] = useState<'email' | 'whatsapp' | 'followups'>('email');
  const [pitchSource, setPitchSource] = useState<'builtin' | 'ai'>('builtin');
  const [enhancing, setEnhancing] = useState(false);
  const [copied, setCopied] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() =>
    load('ch-ai-settings', { endpoint: 'https://api.openai.com/v1', apiKey: '', model: 'gpt-4o-mini' }));
  const [filter, setFilter] = useState<'all' | 'hot' | 'warm'>('all');
  const [query, setQuery] = useState('');
  const [closeRate, setCloseRate] = useState(20);
  const [approvalMode, setApprovalMode] = useState<'manual' | 'auto'>(() => load('ch-approval', 'manual'));
  const [packReady, setPackReady] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const ranOnce = useRef(false);

  useEffect(() => localStorage.setItem('ch-campaign', JSON.stringify(campaign)), [campaign]);
  useEffect(() => localStorage.setItem('ch-stages', JSON.stringify(stages)), [stages]);
  useEffect(() => localStorage.setItem('ch-demos', JSON.stringify(demosMade)), [demosMade]);
  useEffect(() => localStorage.setItem('ch-ai-settings', JSON.stringify(aiSettings)), [aiSettings]);
  useEffect(() => localStorage.setItem('ch-approval', JSON.stringify(approvalMode)), [approvalMode]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    if (selected) {
      setPitch(generatePitch(selected, campaign, tone));
      setPitchSource('builtin');
      setPackReady(null);
      setDemosMade((prev) => (prev.includes(selected.id) ? prev : [...prev, selected.id]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, tone, campaign.service, campaign.priceInr, campaign.senderName]);

  const stats = useMemo(() => {
    const hot = leads.filter((l) => l.score >= 80).length;
    const won = leads.filter((l) => stages[l.id] === 'won').length;
    const roi = estimateRoi(leads, stages, campaign.priceInr, closeRate);
    return { scanned: leads.length, hot, demos: demosMade.length, won, ...roi };
  }, [leads, stages, demosMade, campaign.priceInr, closeRate]);

  const territories = useMemo(() => territoryRanking(leads), [leads]);
  const scoreBuckets = useMemo(() => {
    const buckets = [0, 0, 0, 0, 0];
    for (const l of leads) buckets[Math.min(4, Math.floor(l.score / 20))]++;
    return buckets;
  }, [leads]);

  const visibleLeads = leads.filter((l) => {
    const byFilter = filter === 'all' ? true : filter === 'hot' ? l.score >= 80 : l.score >= 60;
    const q = query.trim().toLowerCase();
    const byQuery = !q || `${l.name} ${l.area} ${l.city} ${l.category}`.toLowerCase().includes(q);
    return byFilter && byQuery;
  });

  function runAgent() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const results = runDiscovery(campaign, DEMO_BUSINESSES);
    const hot = results.filter((r) => r.score >= 80);
    const noSite = results.filter((r) => r.websiteStatus === 'none').length;
    const igOnly = results.filter((r) => r.websiteStatus === 'instagram-only').length;
    const started = Date.now();
    const stamp = (i: number) => `${((i + 1) * 0.65).toFixed(1)}s`;
    void started;
    const steps: AgentStep[] = [
      { title: 'Plan', at: stamp(0), detail: `${campaign.category === 'All categories' ? 'Cafes, salons, gyms, boutiques' : campaign.category + 's'} in ${campaign.city} · ${SERVICES[campaign.service].label} at ${formatInr(campaign.priceInr)}` },
      { title: 'Discover', at: stamp(1), detail: `${results.length} businesses matched the territory.` },
      { title: 'Audit', at: stamp(2), detail: `${noSite} have no website, ${igOnly} are Instagram-only.` },
      { title: 'Score', at: stamp(3), detail: `${hot.length} hot leads at 80+. Ranked on web gap, rating, reviews and audience.` },
      { title: 'Prepare', at: stamp(4), detail: hot.length ? `Top target ${hot[0].name}, ${hot[0].area} — score ${hot[0].score}. Demo homepage and campaign pack generated.` : 'No hot leads in this slice. Widen the territory.' },
      { title: 'Complete', at: stamp(5), detail: `${results.length} leads in pipeline. ${approvalMode === 'manual' ? 'Nothing sends without your approval.' : 'Auto follow-up armed for approved leads.'}` },
    ];
    setRunning(true);
    setStepsDone([]);
    setProgress(0);
    setLeads([]);
    setSelected(null);
    steps.forEach((step, i) => {
      const t = window.setTimeout(() => {
        setStepsDone((prev) => [...prev, step]);
        setProgress(Math.round(((i + 1) / steps.length) * 100));
        if (i === 2) setLeads(results);
        if (i === steps.length - 1) {
          setRunning(false);
          if (results.length > 0) setSelected(results[0]);
        }
      }, 620 * (i + 1));
      timers.current.push(t);
    });
  }

  // First paint should show the product working, not a landing page.
  useEffect(() => {
    if (ranOnce.current) return;
    ranOnce.current = true;
    const t = window.setTimeout(runAgent, 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function moveStage(id: string, stage: Stage) {
    setStages((prev) => ({ ...prev, [id]: stage }));
  }

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(''), 1800);
    } catch { setCopied('failed'); }
  }

  async function enhance() {
    if (!selected || !pitch) return;
    setEnhancing(true);
    const improved = await enhancePitchWithAI(selected, campaign, pitch, aiSettings);
    setEnhancing(false);
    if (improved) { setPitch(improved); setPitchSource('ai'); }
    else { setCopied('ai-failed'); window.setTimeout(() => setCopied(''), 3000); }
  }

  const followUps = selected ? generateFollowUps(selected, campaign) : [];
  const scannedShown = useCountUp(stats.scanned);
  const hotShown = useCountUp(stats.hot);
  const demosShown = useCountUp(stats.demos);

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="ClientHunter home">
          <span className="brand-mark"><TargetIcon size={17} /></span>
          <span className="brand-name">ClientHunter</span>
          <span className="brand-tag">Agent workspace</span>
        </button>
        <nav className="topnav" aria-label="Workspace">
          <a href="#leads">Leads</a>
          <a href="#pipeline">Pipeline</a>
          <a href="#territory">Territory</a>
        </nav>
        <div className="topbar-actions">
          <span className="demo-badge" title="Seeded sample dataset — works offline, no API keys. Production plugs into a Places API.">
            <span className="live-dot" aria-hidden="true" /> Demo data
          </span>
          <button type="button" className="btn btn-quiet" onClick={() => setShowSettings((s) => !s)} aria-expanded={showSettings}>
            <SettingsIcon size={15} /> Settings
          </button>
          <span className="avatar" title={campaign.senderName || 'Hariom'}>{(campaign.senderName || 'H')[0].toUpperCase()}</span>
        </div>
      </header>

      {showSettings && (
        <section className="settings-bar" aria-label="AI settings">
          <div className="settings-copy">
            <strong>Optional AI pitch polish</strong>
            <span>Works fully offline without it. A key you add stays in this browser only.</span>
          </div>
          <label>Endpoint
            <input value={aiSettings.endpoint} onChange={(e) => setAiSettings({ ...aiSettings, endpoint: e.target.value })} placeholder="https://api.openai.com/v1" />
          </label>
          <label>API key
            <input type="password" value={aiSettings.apiKey} onChange={(e) => setAiSettings({ ...aiSettings, apiKey: e.target.value })} placeholder="Optional" autoComplete="off" />
          </label>
          <label>Model
            <input value={aiSettings.model} onChange={(e) => setAiSettings({ ...aiSettings, model: e.target.value })} placeholder="gpt-4o-mini" />
          </label>
        </section>
      )}

      <div className="shell">
        <aside className="rail">
          <section className="panel campaign-panel" aria-label="Campaign setup">
            <div className="panel-head">
              <h2><RadarIcon size={15} /> Campaign</h2>
              <span className={`run-state ${running ? 'running' : ''}`}>{running ? 'Agent running' : 'Ready'}</span>
            </div>
            <div className="field-grid">
              <label className="field">City
                <select value={campaign.city} onChange={(e) => setCampaign({ ...campaign, city: e.target.value })}>
                  {CITIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label className="field">Business type
                <select value={campaign.category} onChange={(e) => setCampaign({ ...campaign, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'All categories' ? 'All types' : c}</option>)}
                </select>
              </label>
              <label className="field field-wide">Service you sell
                <select value={campaign.service} onChange={(e) => setCampaign({ ...campaign, service: e.target.value as ServiceId })}>
                  {Object.entries(SERVICES).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
                </select>
              </label>
              <label className="field">Price (₹)
                <input type="number" min={0} step={100} value={campaign.priceInr}
                  onChange={(e) => setCampaign({ ...campaign, priceInr: Number(e.target.value) || 0 })} />
              </label>
              <label className="field">Your name
                <input value={campaign.senderName} onChange={(e) => setCampaign({ ...campaign, senderName: e.target.value })} placeholder="Hariom" />
              </label>
            </div>

            <div className="autonomy">
              <div className="autonomy-copy">
                <strong><ShieldIcon size={14} /> Approval mode</strong>
                <span>{approvalMode === 'manual' ? 'Agent prepares. You approve every send.' : 'Approved leads get follow-ups automatically.'}</span>
              </div>
              <div className="segmented small" role="group" aria-label="Approval mode">
                <button type="button" className={approvalMode === 'manual' ? 'active' : ''} onClick={() => setApprovalMode('manual')}>Manual</button>
                <button type="button" className={approvalMode === 'auto' ? 'active' : ''} onClick={() => setApprovalMode('auto')}>Auto</button>
              </div>
            </div>

            <button type="button" className="btn btn-primary btn-run" onClick={runAgent} disabled={running}>
              {running ? <><span className="spinner" aria-hidden="true" /> Hunting… {progress}%</> : <><PlayIcon size={14} /> Run agent</>}
            </button>
            <div className="progress" aria-hidden="true">
              <div className="progress-bar" style={{ width: `${running || stepsDone.length ? progress : 0}%` }} />
            </div>
          </section>

          <section className="panel globe-panel" aria-label="Territory globe">
            <div className="panel-head">
              <h2>Territory</h2>
              <span className="panel-note">Drag to rotate</span>
            </div>
            <Globe scanning={running} />
            <ul className="territory-list" id="territory">
              {territories.map((t) => (
                <li key={t.city}>
                  <button type="button" onClick={() => setCampaign({ ...campaign, city: t.city })}>
                    <span className="territory-city">{t.city}</span>
                    <span className="territory-bar" aria-hidden="true">
                      <i style={{ width: `${Math.min(100, t.avgScore)}%` }} />
                    </span>
                    <span className="territory-meta">{t.hot} hot · avg {t.avgScore}</span>
                  </button>
                </li>
              ))}
              {territories.length === 0 && <li className="territory-empty">Markets appear after the first run.</li>}
            </ul>
          </section>

          <section className="panel activity-panel" aria-label="Agent activity">
            <div className="panel-head">
              <h2>Agent activity</h2>
              <span className="panel-note">{running ? 'Live' : stepsDone.length ? 'Last run' : 'Idle'}</span>
            </div>
            {stepsDone.length === 0 && !running && (
              <p className="activity-empty">No run yet. Set a territory and run the agent.</p>
            )}
            <ol className="activity">
              {stepsDone.map((s, i) => (
                <li key={i} className="activity-step">
                  <span className="activity-check"><CheckIcon size={11} /></span>
                  <div>
                    <p><strong>{s.title}</strong><time>{s.at}</time></p>
                    <span>{s.detail}</span>
                  </div>
                </li>
              ))}
              {running && (
                <li className="activity-step pending">
                  <span className="activity-check pulse" aria-hidden="true" />
                  <div><p><strong>Working</strong></p><span>Scanning businesses and scoring opportunity…</span></div>
                </li>
              )}
            </ol>
          </section>
        </aside>

        <main className="main">
          <div className="page-head">
            <div>
              <h1>Find clients before your competitors do.</h1>
              <p>An autonomous agent that discovers local businesses with weak web presence, builds their demo, and prepares the pitch.</p>
            </div>
            <button type="button" className="btn btn-quiet" disabled={leads.length === 0}
              onClick={() => downloadCsv('clienthunter-leads.csv', leadsToCsv(leads, stages))}>
              <DownloadIcon size={15} /> Export CSV
            </button>
          </div>

          <section className="kpi-band" aria-label="Campaign performance">
            <article className="kpi kpi-chart">
              <div className="kpi-top">
                <span className="kpi-label">Opportunity distribution</span>
                <span className="kpi-sub">{stats.scanned} businesses scored</span>
              </div>
              <div className="area-chart" role="img" aria-label={`Score distribution buckets: ${scoreBuckets.join(', ')}`}>
                <svg viewBox="0 0 320 92" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14614a" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#14614a" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {[22, 46, 70].map((y) => <line key={y} x1="0" x2="320" y1={y} y2={y} className="chart-grid" />)}
                  <path className="area-path" d={areaPath(scoreBuckets)} fill="url(#areaFill)" />
                  <path className="area-line" d={linePath(scoreBuckets)} />
                </svg>
                <div className="chart-axis"><span>0</span><span>20</span><span>40</span><span>60</span><span>80</span><span>100</span></div>
              </div>
            </article>
            <article className="kpi">
              <span className="kpi-label">Businesses scanned</span>
              <strong className="kpi-value">{scannedShown}</strong>
              <span className="kpi-sub">{campaign.city} · {campaign.category}</span>
            </article>
            <article className="kpi">
              <span className="kpi-label">Hot leads</span>
              <strong className="kpi-value">{hotShown}<small> / {stats.scanned || '—'}</small></strong>
              <span className="kpi-sub">Score 80 and above</span>
            </article>
            <article className="kpi">
              <span className="kpi-label">Demos generated</span>
              <strong className="kpi-value">{demosShown}</strong>
              <span className="kpi-sub">Homepage per selected lead</span>
            </article>
            <article className="kpi kpi-roi">
              <span className="kpi-label">Projected revenue</span>
              <strong className="kpi-value">{formatInr(stats.projectedRevenue)}</strong>
              <label className="roi-slider">
                <span>{stats.expectedClients} clients at {closeRate}% close rate</span>
                <input type="range" min={5} max={60} step={5} value={closeRate}
                  onChange={(e) => setCloseRate(Number(e.target.value))}
                  aria-label="Expected close rate percent" />
              </label>
            </article>
          </section>

          <div className="workspace" id="leads">
            <section className="panel leads-panel" aria-label="Ranked leads">
              <div className="panel-head leads-head">
                <h2>Ranked leads <span className="count-chip">{visibleLeads.length}</span></h2>
                <div className="segmented" role="group" aria-label="Lead filter">
                  {(['all', 'hot', 'warm'] as const).map((f) => (
                    <button key={f} type="button" className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
                      {f === 'all' ? 'All' : f === 'hot' ? 'Hot 80+' : 'Warm 60+'}
                    </button>
                  ))}
                </div>
              </div>
              <label className="search-box">
                <SearchIcon size={15} />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, area or category" aria-label="Search leads" />
              </label>
              <div className="lead-list" role="listbox" aria-label="Leads">
                {running && leads.length === 0 && [0, 1, 2, 3].map((i) => <div key={i} className="lead-skeleton" aria-hidden="true" />)}
                {visibleLeads.map((b, idx) => {
                  const Icon = CATEGORY_ICON[b.category];
                  return (
                    <article
                      key={b.id}
                      role="option"
                      aria-selected={selected?.id === b.id}
                      tabIndex={0}
                      className={`lead ${selected?.id === b.id ? 'selected' : ''}`}
                      style={{ animationDelay: `${Math.min(idx, 10) * 35}ms` }}
                      onClick={() => setSelected(b)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(b); } }}
                    >
                      <span className="lead-rank">{idx + 1}</span>
                      <span className="lead-thumb" style={{ background: `hsl(${b.hue} 55% 92%)`, color: `hsl(${b.hue} 55% 32%)` }}>
                        <Icon size={19} />
                      </span>
                      <div className="lead-main">
                        <div className="lead-title">
                          <strong>{b.name}</strong>
                          <span className={`verdict ${b.score >= 80 ? 'hot' : b.score >= 60 ? 'warm' : 'low'}`}>{b.verdict}</span>
                        </div>
                        <span className="lead-meta">
                          {b.category} · {b.area}, {b.city}
                        </span>
                        <span className="lead-meta rating">
                          <StarIcon size={11} /> {b.rating} ({b.reviews.toLocaleString('en-IN')})
                          <i aria-hidden="true">·</i>
                          <span className={`web-status ${b.websiteStatus}`}>{WEBSITE_LABEL[b.websiteStatus]}</span>
                        </span>
                      </div>
                      <div className="lead-side">
                        <ScoreRing score={b.score} />
                        <span className="stage-tag">{STAGES.find((s) => s.id === (stages[b.id] ?? 'new'))?.label}</span>
                      </div>
                    </article>
                  );
                })}
                {!running && visibleLeads.length === 0 && (
                  <p className="leads-empty">{leads.length ? 'No leads match. Clear the search or widen the filter.' : 'Run the agent to populate ranked leads.'}</p>
                )}
              </div>
            </section>

            <section className="panel detail-panel" aria-label="Lead detail">
              {selected && pitch ? (
                <>
                  <div className="detail-head">
                    <div>
                      <p className="detail-eyebrow">{selected.category} · {selected.area}, {selected.city}</p>
                      <h2>{selected.name}</h2>
                      <p className="detail-meta">
                        <StarIcon size={12} /> {selected.rating} · {selected.reviews.toLocaleString('en-IN')} reviews · {selected.yearsOpen} years open
                        {selected.instagramFollowers ? ` · ${(selected.instagramFollowers / 1000).toFixed(1)}k Instagram followers` : ''}
                      </p>
                    </div>
                    <div className="detail-score">
                      <ScoreRing score={selected.score} />
                      <span>{selected.verdict}</span>
                    </div>
                  </div>

                  <div className="score-breakdown">
                    <h3><ChartIcon size={14} /> Why this score</h3>
                    <ul>
                      {selected.reasons.map((r, i) => (
                        <li key={i}>
                          <span className="reason-label">{r.label}</span>
                          <span className="reason-bar" aria-hidden="true">
                            <i className={r.points >= 0 ? 'pos' : 'neg'} style={{ width: `${Math.min(100, Math.abs(r.points) * 2.6)}%` }} />
                          </span>
                          <b className={r.points >= 0 ? 'pos' : 'neg'}>{r.points >= 0 ? '+' : ''}{r.points}</b>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="detail-section">
                    <div className="detail-section-head">
                      <h3><LayoutIcon size={14} /> Generated demo homepage</h3>
                      <span>Send this before talking price</span>
                    </div>
                    <DemoPreview business={selected} />
                  </div>

                  <div className="detail-section">
                    <div className="detail-section-head">
                      <h3><MailIcon size={14} /> Campaign pack{pitchSource === 'ai' ? ' · AI-polished' : ''}</h3>
                      <div className="segmented small" role="group" aria-label="Pitch tone">
                        {(['friendly', 'professional', 'short'] as PitchTone[]).map((t) => (
                          <button key={t} type="button" className={tone === t ? 'active' : ''} onClick={() => setTone(t)}>
                            {t[0].toUpperCase() + t.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pitch-tabs" role="tablist" aria-label="Campaign pack contents">
                      <button type="button" role="tab" aria-selected={pitchTab === 'email'} className={pitchTab === 'email' ? 'active' : ''} onClick={() => setPitchTab('email')}>
                        <MailIcon size={14} /> Email
                      </button>
                      <button type="button" role="tab" aria-selected={pitchTab === 'whatsapp'} className={pitchTab === 'whatsapp' ? 'active' : ''} onClick={() => setPitchTab('whatsapp')}>
                        <MessageIcon size={14} /> WhatsApp
                      </button>
                      <button type="button" role="tab" aria-selected={pitchTab === 'followups'} className={pitchTab === 'followups' ? 'active' : ''} onClick={() => setPitchTab('followups')}>
                        Follow-up sequence
                      </button>
                    </div>

                    {pitchTab === 'email' && (
                      <div className="pitch-box">
                        <div className="pitch-box-head">
                          <span className="pitch-subject">{pitch.emailSubject}</span>
                          <button type="button" className="btn btn-small" onClick={() => copyText('email', `Subject: ${pitch.emailSubject}\n\n${pitch.emailBody}`)}>
                            {copied === 'email' ? <><CheckIcon size={13} /> Copied</> : <><CopyIcon size={13} /> Copy</>}
                          </button>
                        </div>
                        <pre>{pitch.emailBody}</pre>
                      </div>
                    )}
                    {pitchTab === 'whatsapp' && (
                      <div className="pitch-box">
                        <div className="pitch-box-head">
                          <span className="pitch-subject">WhatsApp opener</span>
                          <button type="button" className="btn btn-small" onClick={() => copyText('wa', pitch.whatsapp)}>
                            {copied === 'wa' ? <><CheckIcon size={13} /> Copied</> : <><CopyIcon size={13} /> Copy</>}
                          </button>
                        </div>
                        <p className="pitch-wa">{pitch.whatsapp}</p>
                      </div>
                    )}
                    {pitchTab === 'followups' && (
                      <ol className="followups">
                        {followUps.map((f) => (
                          <li key={f.day}>
                            <div className="followup-head">
                              <span className="followup-day">Day {f.day}</span>
                              <span className="followup-channel">{f.channel}</span>
                              <button type="button" className="btn btn-small" onClick={() => copyText(`fu-${f.day}`, f.message)}>
                                {copied === `fu-${f.day}` ? <><CheckIcon size={13} /> Copied</> : <><CopyIcon size={13} /> Copy</>}
                              </button>
                            </div>
                            <p>{f.message}</p>
                          </li>
                        ))}
                      </ol>
                    )}

                    {copied === 'ai-failed' && (
                      <p className="warn" role="alert">AI polish failed — check the endpoint and key in Settings. Built-in pitch kept.</p>
                    )}
                    {packReady === selected.id && (
                      <p className="pack-ready" role="status">
                        <CheckIcon size={14} /> Campaign pack ready for {selected.name}: demo homepage, email, WhatsApp opener and day 0/3/7 follow-ups.
                        {approvalMode === 'manual' ? ' Waiting for your approval before anything sends.' : ' Follow-ups will run automatically.'}
                      </p>
                    )}

                    <div className="detail-actions">
                      <button type="button" className="btn btn-primary" onClick={() => { setPackReady(selected.id); moveStage(selected.id, stages[selected.id] && stages[selected.id] !== 'new' ? stages[selected.id] : 'demo-sent'); }}>
                        Approve campaign pack <ArrowRightIcon size={14} />
                      </button>
                      <button type="button" className="btn btn-quiet" onClick={enhance} disabled={enhancing || !aiSettings.apiKey}>
                        <SparkIcon size={14} /> {enhancing ? 'Polishing…' : aiSettings.apiKey ? 'AI-polish pitch' : 'AI-polish (add key)'}
                      </button>
                      <label className="stage-select">Stage
                        <select value={stages[selected.id] ?? 'new'} onChange={(e) => moveStage(selected.id, e.target.value as Stage)}>
                          {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                        </select>
                      </label>
                    </div>
                  </div>
                </>
              ) : (
                <div className="detail-empty">
                  <TargetIcon size={28} />
                  <strong>{running ? 'Agent is scanning the territory' : 'Select a lead'}</strong>
                  <span>{running ? 'Ranked leads, demo homepages and campaign packs appear here as the run completes.' : 'Run the agent, then open any lead to see its demo homepage and campaign pack.'}</span>
                </div>
              )}
            </section>
          </div>

          <section className="panel pipeline-panel" id="pipeline" aria-label="Client pipeline">
            <div className="panel-head">
              <h2><KanbanIcon size={15} /> Client pipeline</h2>
              <span className="panel-note">
                {formatInr(stats.pipelineValue)} in flight · {stats.won} won · drag cards or use the stage menu · saved automatically
              </span>
            </div>
            {leads.length > 0 ? (
              <Pipeline leads={leads} stages={stages} priceInr={campaign.priceInr} selectedId={selected?.id ?? null} onMove={moveStage} onSelect={setSelected} />
            ) : (
              <p className="leads-empty">Pipeline populates after the first agent run.</p>
            )}
          </section>

          <footer className="footer">
            <span>ClientHunter Agent — built by Hariom Kushwaha</span>
            <span>Seeded demo dataset of {DEMO_BUSINESSES.length} fictional businesses, labelled in-product. Discovery layer swaps to a Places API in production.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function points(buckets: number[]): [number, number][] {
  const max = Math.max(1, ...buckets);
  return buckets.map((v, i) => [8 + i * 76, 84 - (v / max) * 66]);
}
function linePath(buckets: number[]): string {
  const pts = points(buckets);
  return pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
}
function areaPath(buckets: number[]): string {
  const pts = points(buckets);
  return `${linePath(buckets)} L${pts[pts.length - 1][0]},92 L${pts[0][0]},92 Z`;
}
