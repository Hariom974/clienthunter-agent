import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import type { Campaign, Category, RealCategory, ScoredBusiness, ServiceId, Stage } from './lib/types';
import { HOT_THRESHOLD, SERVICES, STAGES, WARM_THRESHOLD, WEBSITE_LABEL } from './lib/types';
import { CATEGORIES, CITIES, DEMO_BUSINESSES } from './lib/data';
import { runDiscovery, scoreBusiness } from './lib/scoring';
import {
  REAL_CATEGORIES, SearchError, checkWebsite, emailPatternGuesses,
  extractContactEmails, searchRealBusinesses, type WebsiteCheck,
} from './lib/osm';
import { formatInr, generatePitch, type Pitch, type PitchTone } from './lib/pitch';
import { AI_PROVIDERS, DEFAULT_AI_SETTINGS, polishPitchWithAI, type AiSettings } from './lib/ai';
import { estimateRoi, generateFollowUps } from './lib/campaign';
import { downloadCsv, leadsToCsv } from './lib/csv';
import DemoPreview from './components/DemoPreview';
import { downloadHomepage, mailtoHref, mapsHref, telHref, whatsappHref } from './lib/contact';
import Pipeline from './components/Pipeline';
import {
  ArrowRightIcon, BedIcon, ChartIcon, CheckIcon, CoffeeIcon, CopyIcon, DownloadIcon,
  DumbbellIcon, ExternalIcon, GlobeIcon, KanbanIcon, LayoutIcon, MailIcon, MessageIcon,
  PhoneIcon, PinIcon, PlayIcon, RadarIcon, RefreshIcon, ScissorsIcon, SearchIcon,
  SettingsIcon, ShieldIcon, ShirtIcon, SparkIcon, StarIcon, StoreIcon, TargetIcon,
  UtensilsIcon,
} from './components/icons';

const LeadMap = lazy(() => import('./components/LeadMap'));

interface AgentStep { title: string; detail: string; at: string }
type Mode = 'real' | 'sample';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}

const CATEGORY_ICON: Record<Category, (p: { size?: number }) => JSX.Element> = {
  Cafe: CoffeeIcon, Restaurant: UtensilsIcon, Hotel: BedIcon, Store: StoreIcon,
  Salon: ScissorsIcon, Gym: DumbbellIcon, Boutique: ShirtIcon,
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
  const tone = score >= HOT_THRESHOLD ? 'var(--hot)' : score >= WARM_THRESHOLD ? 'var(--warm)' : 'var(--faint)';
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
  const [mode, setMode] = useState<Mode>('real');
  const [city, setCity] = useState(() => load('ch-city', 'Patna'));
  const [category, setCategory] = useState<RealCategory>(() => load('ch-category', 'Cafe'));
  const [radiusKm, setRadiusKm] = useState(() => load('ch-radius', 5));
  const [sampleCity, setSampleCity] = useState('All cities');
  const [sampleCategory, setSampleCategory] = useState('All categories');
  const [campaign, setCampaign] = useState<Campaign>(() =>
    load('ch-campaign-v2', { city: 'Patna', category: 'Cafe', radiusKm: 5, service: 'website' as ServiceId, priceInr: 3999, senderName: 'Hariom' }));
  const [leads, setLeads] = useState<ScoredBusiness[]>(() => load('ch-last-leads', []));
  const [center, setCenter] = useState<{ lat: number; lon: number } | null>(() => load('ch-last-center', null));
  const [searchMeta, setSearchMeta] = useState<{ cached: boolean; mirror: string; displayName: string } | null>(null);
  const [running, setRunning] = useState(false);
  const [stepsDone, setStepsDone] = useState<AgentStep[]>([]);
  const [progress, setProgress] = useState(0);
  const [searchError, setSearchError] = useState('');
  const [selected, setSelected] = useState<ScoredBusiness | null>(null);
  const [stages, setStages] = useState<Record<string, Stage>>(() => load('ch-stages', {}));
  const [demosMade, setDemosMade] = useState<string[]>(() => load('ch-demos', []));
  const [tone, setTone] = useState<PitchTone>('friendly');
  const [pitch, setPitch] = useState<Pitch | null>(null);
  const [pitchTab, setPitchTab] = useState<'email' | 'whatsapp' | 'followups'>('email');
  const [pitchSource, setPitchSource] = useState<'builtin' | 'ai'>('builtin');
  const [enhancing, setEnhancing] = useState(false);
  const [aiError, setAiError] = useState('');
  const [copied, setCopied] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => load('ch-ai-settings-v2', DEFAULT_AI_SETTINGS));
  const [filter, setFilter] = useState<'all' | 'hot' | 'warm' | 'nosite' | 'contactable'>('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [closeRate, setCloseRate] = useState(20);
  const [approvalMode, setApprovalMode] = useState<'manual' | 'auto'>(() => load('ch-approval', 'manual'));
  const [packReady, setPackReady] = useState<string | null>(null);
  const [webChecks, setWebChecks] = useState<Record<string, WebsiteCheck | 'checking'>>({});
  const [foundEmails, setFoundEmails] = useState<Record<string, string[]>>({});
  const ranOnce = useRef(false);
  const lastSearchKey = useRef('');
  const searchSeq = useRef(0);

  useEffect(() => localStorage.setItem('ch-campaign-v2', JSON.stringify(campaign)), [campaign]);
  useEffect(() => localStorage.setItem('ch-city', JSON.stringify(city)), [city]);
  useEffect(() => localStorage.setItem('ch-category', JSON.stringify(category)), [category]);
  useEffect(() => localStorage.setItem('ch-radius', JSON.stringify(radiusKm)), [radiusKm]);
  useEffect(() => localStorage.setItem('ch-stages', JSON.stringify(stages)), [stages]);
  useEffect(() => localStorage.setItem('ch-demos', JSON.stringify(demosMade)), [demosMade]);
  useEffect(() => localStorage.setItem('ch-ai-settings-v2', JSON.stringify(aiSettings)), [aiSettings]);
  useEffect(() => localStorage.setItem('ch-approval', JSON.stringify(approvalMode)), [approvalMode]);
  useEffect(() => { try { localStorage.setItem('ch-last-leads', JSON.stringify(leads.slice(0, 60))); } catch { /* full */ } }, [leads]);
  useEffect(() => localStorage.setItem('ch-last-center', JSON.stringify(center)), [center]);

  // Debounce the lead filter box.
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(t);
  }, [query]);

  // Scroll-reveal for panels.
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('in'); }),
      { threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [leads.length, mode]);

  useEffect(() => {
    if (selected) {
      setPitch(generatePitch(selected, campaign, tone));
      setPitchSource('builtin');
      setAiError('');
      setPackReady(null);
      setDemosMade((prev) => (prev.includes(selected.id) ? prev : [...prev, selected.id]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, tone, campaign.service, campaign.priceInr, campaign.senderName]);

  const stats = useMemo(() => {
    const hot = leads.filter((l) => l.score >= HOT_THRESHOLD).length;
    const won = leads.filter((l) => stages[l.id] === 'won').length;
    const noSite = leads.filter((l) => !l.website && l.websiteStatus !== 'good').length;
    const contactable = leads.filter((l) => l.phone || l.email).length;
    const roi = estimateRoi(leads, stages, campaign.priceInr, closeRate);
    return { scanned: leads.length, hot, won, noSite, contactable, demos: demosMade.length, ...roi };
  }, [leads, stages, demosMade, campaign.priceInr, closeRate]);

  const scoreBuckets = useMemo(() => {
    const buckets = [0, 0, 0, 0, 0];
    for (const l of leads) buckets[Math.min(4, Math.floor(l.score / 20))]++;
    return buckets;
  }, [leads]);

  const visibleLeads = leads.filter((l) => {
    const byFilter =
      filter === 'all' ? true
      : filter === 'hot' ? l.score >= HOT_THRESHOLD
      : filter === 'warm' ? l.score >= WARM_THRESHOLD
      : filter === 'nosite' ? !l.website
      : Boolean(l.phone || l.email);
    const q = debouncedQuery.trim().toLowerCase();
    const byQuery = !q || `${l.name} ${l.area} ${l.city} ${l.category} ${l.cuisine ?? ''}`.toLowerCase().includes(q);
    return byFilter && byQuery;
  });

  const runRealSearch = useCallback(async (forceRefresh = false) => {
    const cleanCity = city.trim();
    if (cleanCity.length < 2) { setSearchError('Type a city name first — for example Patna, Pune or Jaipur.'); return; }
    const key = `${cleanCity.toLowerCase()}|${category}|${radiusKm}|${campaign.service}`;
    if (!forceRefresh && key === lastSearchKey.current && leads.length > 0) return;
    lastSearchKey.current = key;
    const seq = ++searchSeq.current;
    const started = performance.now();
    const stamp = () => `${((performance.now() - started) / 1000).toFixed(1)}s`;
    setRunning(true);
    setSearchError('');
    setStepsDone([]);
    setProgress(12);
    try {
      const result = await searchRealBusinesses(
        { city: cleanCity, category, radiusKm, service: campaign.service },
        (step) => {
          if (searchSeq.current !== seq) return;
          setStepsDone((prev) => [...prev, { ...step, at: stamp() }]);
          setProgress((p) => Math.min(92, p + 22));
        },
        forceRefresh,
      );
      if (searchSeq.current !== seq) return;
      setLeads(result.leads);
      setCenter(result.center);
      setSearchMeta({ cached: result.cached, mirror: result.mirrorUsed, displayName: result.displayName });
      setSelected(result.leads[0] ?? null);
      setStepsDone((prev) => [...prev, {
        title: 'Complete',
        detail: result.leads.length
          ? `${result.leads.length} real leads in the pipeline. ${approvalMode === 'manual' ? 'Nothing sends without your approval.' : 'Auto follow-up armed for approved leads.'}`
          : 'No named businesses found here. Try a bigger radius or another category.',
        at: stamp(),
      }]);
      setProgress(100);
      if (result.leads.length === 0) {
        setSearchError(`No named ${category.toLowerCase()}s found within ${radiusKm} km of ${cleanCity} on OpenStreetMap. Increase the radius or try another category.`);
      }
    } catch (err) {
      if (searchSeq.current !== seq) return;
      lastSearchKey.current = '';
      setSearchError(err instanceof SearchError ? err.message : 'Search failed unexpectedly. Retry in a moment.');
      setStepsDone((prev) => [...prev, { title: 'Error', detail: err instanceof Error ? err.message : 'Unknown error', at: stamp() }]);
      setProgress(0);
    } finally {
      if (searchSeq.current === seq) setRunning(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, category, radiusKm, campaign.service, approvalMode]);

  function runSample() {
    const results = runDiscovery(
      { ...campaign, city: sampleCity, category: sampleCategory },
      DEMO_BUSINESSES,
    );
    setLeads(results);
    setCenter(null);
    setSearchMeta(null);
    setSearchError('');
    setSelected(results[0] ?? null);
    setStepsDone([
      { title: 'Sample', detail: 'Offline sample loaded — 24 fictional businesses, clearly labelled. Switch to Real search for live OpenStreetMap data.', at: '0.0s' },
      { title: 'Score', detail: `${results.length} sample leads ranked. Sample ratings exist only in this mode.`, at: '0.1s' },
    ]);
    setProgress(100);
  }

  // First paint: run the real search (24h cache makes repeats instant).
  useEffect(() => {
    if (ranOnce.current) return;
    ranOnce.current = true;
    const t = window.setTimeout(() => { void runRealSearch(); }, 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-search when the territory changes (cache-guarded).
  const debounceArmed = useRef(false);
  useEffect(() => {
    if (!debounceArmed.current) { debounceArmed.current = true; return; }
    if (!ranOnce.current || mode !== 'real') return;
    const t = window.setTimeout(() => { void runRealSearch(); }, 900);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, category, radiusKm, mode]);

  // Re-score instantly when the service changes, no network needed.
  useEffect(() => {
    setLeads((prev) => prev.map((l) => scoreBusiness(l, campaign.service)).sort((a, b) => b.score - a.score));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.service]);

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
    setAiError('');
    try {
      const improved = await polishPitchWithAI(selected, campaign, pitch, aiSettings);
      setPitch(improved);
      setPitchSource('ai');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI polish failed. Built-in pitch kept.');
    } finally {
      setEnhancing(false);
    }
  }

  async function runWebsiteCheck(lead: ScoredBusiness) {
    if (!lead.website) return;
    setWebChecks((prev) => ({ ...prev, [lead.id]: 'checking' }));
    const [check, emails] = await Promise.all([
      checkWebsite(lead.website),
      extractContactEmails(lead.website),
    ]);
    setWebChecks((prev) => ({ ...prev, [lead.id]: check }));
    if (emails.length) setFoundEmails((prev) => ({ ...prev, [lead.id]: emails }));
  }

  const followUps = selected ? generateFollowUps(selected, campaign) : [];
  const scannedShown = useCountUp(stats.scanned);
  const hotShown = useCountUp(stats.hot);
  const noSiteShown = useCountUp(stats.noSite);
  const contactableShown = useCountUp(stats.contactable);
  const isReal = mode === 'real';
  const selectedCheck = selected ? webChecks[selected.id] : undefined;
  const emailGuesses = selected && !selected.email ? emailPatternGuesses(selected.name, selected.website) : [];

  return (
    <div className="app">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="ClientHunter home">
          <span className="brand-mark"><TargetIcon size={17} /></span>
          <span className="brand-name">ClientHunter</span>
          <span className="brand-tag">Real leads. No paid APIs.</span>
        </button>
        <nav className="topnav" aria-label="Workspace">
          <a href="#leads">Leads</a>
          <a href="#map">Map</a>
          <a href="#pipeline">Pipeline</a>
        </nav>
        <div className="topbar-actions">
          <span className="demo-badge" title={isReal ? 'Live data from OpenStreetMap (Nominatim + Overpass), cached 24 hours' : 'Offline fictional sample, clearly labelled'}>
            <span className="live-dot" aria-hidden="true" /> {isReal ? 'Live · OpenStreetMap' : 'Offline sample'}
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
            <strong>Bring your own key — AI pitch polish (optional)</strong>
            <span>Everything works without it. Your key is stored only in this browser (localStorage), sent only to your chosen provider, and never in code.</span>
          </div>
          <label>Provider
            <select
              value={aiSettings.provider}
              onChange={(e) => {
                const p = AI_PROVIDERS.find((x) => x.id === e.target.value) ?? AI_PROVIDERS[0];
                setAiSettings({ ...aiSettings, provider: p.id, baseUrl: p.baseUrl, model: p.modelHint });
              }}
            >
              {AI_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <label>Base URL
            <input value={aiSettings.baseUrl} onChange={(e) => setAiSettings({ ...aiSettings, baseUrl: e.target.value })} placeholder="https://api.groq.com/openai/v1" />
          </label>
          <label>Model
            <input value={aiSettings.model} onChange={(e) => setAiSettings({ ...aiSettings, model: e.target.value })} placeholder="llama-3.3-70b-versatile" />
          </label>
          <label>API key
            <input type="password" value={aiSettings.apiKey} onChange={(e) => setAiSettings({ ...aiSettings, apiKey: e.target.value })} placeholder="Stored only in this browser" autoComplete="off" />
          </label>
          <button type="button" className="btn btn-quiet" onClick={() => setAiSettings({ ...aiSettings, apiKey: '' })} disabled={!aiSettings.apiKey}>
            Clear key
          </button>
        </section>
      )}

      <div className="shell">
        <aside className="rail">
          <section className="panel campaign-panel" aria-label="Search setup">
            <div className="panel-head">
              <h2><RadarIcon size={15} /> Hunt</h2>
              <span className={`run-state ${running ? 'running' : ''}`}>{running ? 'Searching live' : 'Ready'}</span>
            </div>

            <div className="segmented mode-toggle" role="group" aria-label="Data mode">
              <button type="button" className={isReal ? 'active' : ''} onClick={() => setMode('real')}>Real search</button>
              <button type="button" className={!isReal ? 'active' : ''} onClick={() => { setMode('sample'); runSample(); }}>Offline sample</button>
            </div>

            {isReal ? (
              <div className="field-grid">
                <label className="field field-wide">City
                  <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Patna, Pune, Jaipur…" aria-label="City to search" />
                </label>
                <label className="field">Business type
                  <select value={category} onChange={(e) => setCategory(e.target.value as RealCategory)}>
                    {REAL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="field">Radius · {radiusKm} km
                  <input type="range" min={1} max={15} step={1} value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))} aria-label="Search radius in kilometres" />
                </label>
              </div>
            ) : (
              <div className="field-grid">
                <label className="field">Sample city
                  <select value={sampleCity} onChange={(e) => setSampleCity(e.target.value)}>
                    {CITIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className="field">Sample type
                  <select value={sampleCategory} onChange={(e) => setSampleCategory(e.target.value)}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c === 'All categories' ? 'All types' : c}</option>)}
                  </select>
                </label>
              </div>
            )}

            <div className="field-grid">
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

            <button type="button" className="btn btn-primary btn-run" disabled={running}
              onClick={() => { if (isReal) { lastSearchKey.current = ''; void runRealSearch(); } else runSample(); }}>
              {running ? <><span className="spinner" aria-hidden="true" /> Hunting… {progress}%</> : <><PlayIcon size={14} /> {isReal ? `Search ${category.toLowerCase()}s in ${city.trim() || '…'}` : 'Load sample'}</>}
            </button>
            {isReal && (
              <button type="button" className="btn btn-quiet btn-run btn-refresh" disabled={running} onClick={() => void runRealSearch(true)}>
                <RefreshIcon size={14} /> Refresh live data (skip 24h cache)
              </button>
            )}
            <div className="progress" aria-hidden="true">
              <div className="progress-bar" style={{ width: `${running || stepsDone.length ? progress : 0}%` }} />
            </div>
            {searchMeta && isReal && (
              <p className="search-meta">
                {searchMeta.cached ? 'From 24-hour local cache' : `Live via ${searchMeta.mirror}`} · {searchMeta.displayName.split(',').slice(0, 3).join(',')}
              </p>
            )}
          </section>

          <section className="panel activity-panel" aria-label="Agent activity">
            <div className="panel-head">
              <h2>Agent activity</h2>
              <span className="panel-note">{running ? 'Live' : stepsDone.length ? 'Last run' : 'Idle'}</span>
            </div>
            {stepsDone.length === 0 && !running && (
              <p className="activity-empty">Real search runs automatically. Nominatim locates the city, Overpass returns named businesses.</p>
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
                  <div><p><strong>Working</strong></p><span>Talking to OpenStreetMap — free public endpoints, cached for 24 hours.</span></div>
                </li>
              )}
            </ol>
          </section>

          <section className="panel coverage-panel" aria-label="Coverage">
            <div className="panel-head"><h2>Coverage</h2><span className="panel-note">Real signals only</span></div>
            <ul className="coverage-list">
              <li><span>No website listed</span><strong>{stats.noSite}</strong></li>
              <li><span>Phone or email listed</span><strong>{stats.contactable}</strong></li>
              <li><span>Hot leads ({HOT_THRESHOLD}+)</span><strong>{stats.hot}</strong></li>
              <li><span>Homepages generated</span><strong>{stats.demos}</strong></li>
            </ul>
            <p className="coverage-note">No ratings are invented for real leads — OpenStreetMap has none, so scoring uses web gap, contactability, completeness, distance and franchise signals.</p>
          </section>
        </aside>

        <main className="main">
          <div className="page-head">
            <div>
              <h1>Real local businesses. Ranked by opportunity.</h1>
              <p>Live OpenStreetMap discovery, transparent scoring, a generated homepage and a preview-first pitch for every lead — free, no paid APIs.</p>
            </div>
            <button type="button" className="btn btn-quiet" disabled={leads.length === 0}
              onClick={() => downloadCsv('clienthunter-leads.csv', leadsToCsv(leads, stages))}>
              <DownloadIcon size={15} /> Export CSV
            </button>
          </div>

          {searchError && (
            <div className="error-banner" role="alert">
              <span>{searchError}</span>
              <button type="button" className="btn btn-small" onClick={() => { lastSearchKey.current = ''; void runRealSearch(true); }} disabled={running}>
                <RefreshIcon size={13} /> Retry
              </button>
            </div>
          )}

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
              <span className="kpi-label">{isReal ? 'Real businesses found' : 'Sample businesses'}</span>
              <strong className="kpi-value">{scannedShown}</strong>
              <span className="kpi-sub">{isReal ? `${category}s · ${city} · ${radiusKm} km` : `${sampleCity} · ${sampleCategory}`}</span>
            </article>
            <article className="kpi">
              <span className="kpi-label">Hot leads</span>
              <strong className="kpi-value">{hotShown}<small> / {stats.scanned || '—'}</small></strong>
              <span className="kpi-sub">Score {HOT_THRESHOLD} and above</span>
            </article>
            <article className="kpi">
              <span className="kpi-label">No website</span>
              <strong className="kpi-value">{noSiteShown}</strong>
              <span className="kpi-sub">{contactableShown} contactable by phone/email</span>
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

          <section className="panel map-panel reveal" id="map" aria-label="Lead map">
            <div className="panel-head">
              <h2><PinIcon size={15} /> Lead map</h2>
              <span className="panel-note">
                <i className="pin-key hot" /> Hot {HOT_THRESHOLD}+ · <i className="pin-key warm" /> Warm {WARM_THRESHOLD}+ · <i className="pin-key low" /> Low · click a pin
              </span>
            </div>
            {isReal ? (
              <Suspense fallback={<div className="map-skeleton" aria-hidden="true" />}>
                <LeadMap leads={leads} center={center} selectedId={selected?.id ?? null} onSelect={setSelected} />
              </Suspense>
            ) : (
              <p className="leads-empty">Map is available in Real search mode — sample businesses have no coordinates.</p>
            )}
          </section>

          <div className="workspace" id="leads">
            <section className="panel leads-panel" aria-label="Ranked leads">
              <div className="panel-head leads-head">
                <h2>Ranked leads <span className="count-chip">{visibleLeads.length}</span></h2>
                <div className="segmented" role="group" aria-label="Lead filter">
                  {([['all', 'All'], ['hot', `Hot ${HOT_THRESHOLD}+`], ['warm', `Warm ${WARM_THRESHOLD}+`], ['nosite', 'No website'], ['contactable', 'Contactable']] as const).map(([f, label]) => (
                    <button key={f} type="button" className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{label}</button>
                  ))}
                </div>
              </div>
              <label className="search-box">
                <SearchIcon size={15} />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by name, area or cuisine" aria-label="Filter leads" />
              </label>
              <div className="lead-list" role="listbox" aria-label="Leads">
                {running && [0, 1, 2, 3].map((i) => <div key={i} className="lead-skeleton" aria-hidden="true" />)}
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
                          <span className={`verdict ${b.score >= HOT_THRESHOLD ? 'hot' : b.score >= WARM_THRESHOLD ? 'warm' : 'low'}`}>{b.verdict}</span>
                        </div>
                        <span className="lead-meta">
                          {b.category} · {b.area === b.city ? b.city : `${b.area}, ${b.city}`}{b.distanceKm != null ? ` · ${b.distanceKm} km` : ''}
                        </span>
                        <span className="lead-meta">
                          {b.rating != null && b.reviews != null
                            ? <><StarIcon size={11} /> {b.rating} ({b.reviews.toLocaleString('en-IN')}) sample · </>
                            : null}
                          <span className={`web-status ${b.websiteStatus}`}>{WEBSITE_LABEL[b.websiteStatus]}</span>
                          {b.phone ? <> · <PhoneIcon size={11} /> {b.phone}</> : null}
                          {b.email ? <> · <MailIcon size={11} /> {b.email}</> : null}
                        </span>
                      </div>
                      <div className="lead-side">
                        <ScoreRing score={b.score} />
                        <span className="stage-tag">{STAGES.find((s) => s.id === (stages[b.id] ?? 'new'))?.label}</span>
                        <span className="lead-actions" onClick={(e) => e.stopPropagation()}>
                          {telHref(b.phone) && <a href={telHref(b.phone)!} title={`Call ${b.name}`} aria-label={`Call ${b.name}`}><PhoneIcon size={13} /></a>}
                          {whatsappHref(b.phone, `Hello ${b.name}, I have a quick question about your business.`) && (
                            <a href={whatsappHref(b.phone, `Hello ${b.name}, I have a quick question about your business.`)!} target="_blank" rel="noreferrer" title={`WhatsApp ${b.name}`} aria-label={`WhatsApp ${b.name}`}><MessageIcon size={13} /></a>
                          )}
                          <a href={mapsHref(b)} target="_blank" rel="noreferrer" title={`Open ${b.name} in Google Maps`} aria-label={`Open ${b.name} in Google Maps`}><PinIcon size={13} /></a>
                        </span>
                      </div>
                    </article>
                  );
                })}
                {!running && visibleLeads.length === 0 && (
                  <p className="leads-empty">{leads.length ? 'No leads match. Clear the filter or search wider.' : 'Search a city to populate ranked real leads.'}</p>
                )}
              </div>
            </section>

            <section className="panel detail-panel" aria-label="Lead detail">
              {selected && pitch ? (
                <>
                  <div className="detail-head">
                    <div>
                      <p className="detail-eyebrow">
                        {selected.category} · {selected.area === selected.city ? selected.city : `${selected.area}, ${selected.city}`}
                        {selected.source === 'osm' ? ' · Real · OpenStreetMap' : ' · Offline sample'}
                      </p>
                      <h2>{selected.name}</h2>
                      <p className="detail-meta">
                        {selected.rating != null && selected.reviews != null
                          ? <><StarIcon size={12} /> {selected.rating} · {selected.reviews.toLocaleString('en-IN')} reviews (sample)</>
                          : <>{selected.cuisine ? `${selected.cuisine} · ` : ''}{selected.distanceKm != null ? `${selected.distanceKm} km from centre · ` : ''}{WEBSITE_LABEL[selected.websiteStatus]}</>}
                      </p>
                    </div>
                    <div className="detail-score">
                      <ScoreRing score={selected.score} />
                      <span>{selected.verdict}</span>
                    </div>
                  </div>

                  <div className="contact-card" aria-label="Contact details">
                    {selected.address && (
                      <p><PinIcon size={13} /> {selected.address}
                        <button type="button" className="btn btn-small" onClick={() => copyText('addr', selected.address!)}>{copied === 'addr' ? 'Copied' : 'Copy'}</button>
                      </p>
                    )}
                    {selected.phone && (
                      <p><PhoneIcon size={13} /> <a href={`tel:${selected.phone.replace(/\s/g, '')}`}>{selected.phone}</a>
                        <span className="source-tag">Listed on OpenStreetMap</span>
                        <button type="button" className="btn btn-small" onClick={() => copyText('phone', selected.phone!)}>{copied === 'phone' ? 'Copied' : 'Copy'}</button>
                      </p>
                    )}
                    {selected.email ? (
                      <p><MailIcon size={13} /> <a href={`mailto:${selected.email}`}>{selected.email}</a>
                        <span className="source-tag verified">Verified source · OpenStreetMap</span>
                        <button type="button" className="btn btn-small" onClick={() => copyText('email', selected.email!)}>{copied === 'email' ? 'Copied' : 'Copy'}</button>
                      </p>
                    ) : selected.source === 'osm' ? (
                      <div className="email-guesses">
                        <p><MailIcon size={13} /> No email listed. Pattern guesses <span className="source-tag unverified">Unverified — check before sending</span></p>
                        <ul>
                          {emailGuesses.map((g) => (
                            <li key={g}><code>{g}</code>
                              <button type="button" className="btn btn-small" onClick={() => copyText(`guess-${g}`, g)}>{copied === `guess-${g}` ? 'Copied' : 'Copy'}</button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {foundEmails[selected.id]?.length ? (
                      <p><MailIcon size={13} /> Found on website: {foundEmails[selected.id].join(', ')}
                        <span className="source-tag verified">Extracted live</span>
                      </p>
                    ) : null}
                    {selected.website ? (
                      <div className="website-row">
                        <p><GlobeIcon size={13} /> <a href={selected.website.startsWith('http') ? selected.website : `https://${selected.website}`} target="_blank" rel="noreferrer">{selected.website}</a>
                          <ExternalIcon size={12} />
                        </p>
                        <button type="button" className="btn btn-small" disabled={selectedCheck === 'checking'} onClick={() => void runWebsiteCheck(selected)}>
                          {selectedCheck === 'checking' ? 'Checking…' : 'Check website'}
                        </button>
                        {selectedCheck && selectedCheck !== 'checking' && (
                          <p className={`web-check ${selectedCheck.status}`} role="status">
                            <strong>{selectedCheck.status === 'reachable' ? 'Verified reachable' : 'Status unknown'}</strong> — {selectedCheck.note}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p><GlobeIcon size={13} /> No website listed on OpenStreetMap — that is the opportunity.</p>
                    )}
                    {selected.openingHours && <p>Hours: {selected.openingHours}</p>}
                    {selected.osmUrl && (
                      <p><a href={selected.osmUrl} target="_blank" rel="noreferrer">View source record on OpenStreetMap <ExternalIcon size={12} /></a></p>
                    )}
                    <div className="quick-actions" aria-label="Quick actions">
                      {telHref(selected.phone) && (
                        <a className="btn btn-small" href={telHref(selected.phone)!}><PhoneIcon size={13} /> Call now</a>
                      )}
                      {whatsappHref(selected.phone, pitch.whatsapp) && (
                        <a className="btn btn-small" href={whatsappHref(selected.phone, pitch.whatsapp)!} target="_blank" rel="noreferrer"><MessageIcon size={13} /> WhatsApp pitch</a>
                      )}
                      <a className="btn btn-small" href={mapsHref(selected)} target="_blank" rel="noreferrer"><PinIcon size={13} /> Google Maps</a>
                      {selected.email && (
                        <a className="btn btn-small" href={mailtoHref(selected.email, pitch.emailSubject, pitch.emailBody)}><MailIcon size={13} /> Send email</a>
                      )}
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
                      <h3><LayoutIcon size={14} /> Generated homepage preview</h3>
                      <span>Send this before talking price</span>
                      <button type="button" className="btn btn-small" onClick={() => downloadHomepage(selected)}>
                        <DownloadIcon size={13} /> Download homepage HTML
                      </button>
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
                          {selected.email && (
                            <a className="btn btn-small" href={mailtoHref(selected.email, pitch.emailSubject, pitch.emailBody)}><MailIcon size={13} /> Send email</a>
                          )}
                          <button type="button" className="btn btn-small" onClick={() => copyText('email-pitch', `Subject: ${pitch.emailSubject}\n\n${pitch.emailBody}`)}>
                            {copied === 'email-pitch' ? <><CheckIcon size={13} /> Copied</> : <><CopyIcon size={13} /> Copy</>}
                          </button>
                        </div>
                        <pre>{pitch.emailBody}</pre>
                      </div>
                    )}
                    {pitchTab === 'whatsapp' && (
                      <div className="pitch-box">
                        <div className="pitch-box-head">
                          <span className="pitch-subject">WhatsApp opener</span>
                          {whatsappHref(selected.phone, pitch.whatsapp) ? (
                            <a className="btn btn-small" href={whatsappHref(selected.phone, pitch.whatsapp)!} target="_blank" rel="noreferrer"><MessageIcon size={13} /> Open in WhatsApp</a>
                          ) : (
                            <span className="source-tag unverified" title="No phone number listed for this business">No phone listed</span>
                          )}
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

                    {aiError && <p className="warn" role="alert">{aiError}</p>}
                    {packReady === selected.id && (
                      <p className="pack-ready" role="status">
                        <CheckIcon size={14} /> Campaign pack ready for {selected.name}: homepage preview, email, WhatsApp opener and day 0/3/7 follow-ups.
                        {approvalMode === 'manual' ? ' Waiting for your approval before anything sends.' : ' Follow-ups will run automatically.'}
                      </p>
                    )}

                    <div className="detail-actions">
                      <button type="button" className="btn btn-primary" onClick={() => { setPackReady(selected.id); moveStage(selected.id, stages[selected.id] && stages[selected.id] !== 'new' ? stages[selected.id] : 'demo-sent'); }}>
                        Approve campaign pack <ArrowRightIcon size={14} />
                      </button>
                      <button type="button" className="btn btn-quiet" onClick={enhance} disabled={enhancing}>
                        <SparkIcon size={14} /> {enhancing ? 'Polishing…' : aiSettings.apiKey ? 'AI-polish pitch' : 'AI-polish (add your key)'}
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
                  <strong>{running ? 'Searching OpenStreetMap live' : 'Select a lead'}</strong>
                  <span>{running ? 'Real businesses, homepage previews and campaign packs appear here as results land.' : 'Search a city, then open any lead to see its homepage preview and campaign pack.'}</span>
                </div>
              )}
            </section>
          </div>

          <section className="panel pipeline-panel reveal" id="pipeline" aria-label="Client pipeline">
            <div className="panel-head">
              <h2><KanbanIcon size={15} /> Client pipeline</h2>
              <span className="panel-note">
                {formatInr(stats.pipelineValue)} in flight · {stats.won} won · drag cards or use the stage menu · saved in this browser
              </span>
            </div>
            {leads.length > 0 ? (
              <Pipeline leads={leads} stages={stages} priceInr={campaign.priceInr} selectedId={selected?.id ?? null} onMove={moveStage} onSelect={setSelected} />
            ) : (
              <p className="leads-empty">Pipeline populates after the first search.</p>
            )}
          </section>

          <footer className="footer">
            <span>ClientHunter — built by Hariom Kushwaha</span>
            <span>
              Real data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> (ODbL),
              via Nominatim + Overpass, cached 24h. Offline sample is fictional and labelled. AI polish is bring-your-own-key.
            </span>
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
