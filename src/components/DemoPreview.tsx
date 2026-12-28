import type { Business } from '../lib/types';
import { ClockIcon, LockIcon, MessageIcon, PhoneIcon, PinIcon, StarIcon } from './icons';

/**
 * Generated demo homepage for the selected business — the artefact the
 * freelancer sends before talking money. Real leads render only real
 * OSM facts (name, address, phone, hours); no invented ratings.
 */
export default function DemoPreview({ business }: { business: Business }) {
  const b = business;
  const isReal = b.source === 'osm';
  const accent = `hsl(${b.hue} 58% 36%)`;
  const accentDeep = `hsl(${b.hue} 52% 24%)`;
  const tint = `hsl(${b.hue} 62% 95%)`;
  const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'yourbusiness';
  const initials = b.name.split(/\s+/).filter((w) => /[A-Za-z]/.test(w[0] ?? '')).slice(0, 2).map((w) => w[0]).join('') || 'CH';

  return (
    <div className="demo-browser">
      <div className="demo-chrome">
        <span className="chrome-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="demo-url"><LockIcon size={11} /> {slug}.in</span>
        <span className="demo-badge">Generated demo</span>
      </div>
      <div className="demo-site">
        <header className="demo-nav">
          <span className="demo-brand">
            <span className="demo-monogram" style={{ background: accent }}>{initials}</span>
            <strong>{b.name}</strong>
          </span>
          <nav aria-hidden="true"><span>Home</span><span>Services</span><span>Visit</span></nav>
          <button type="button" className="demo-nav-cta" style={{ background: accentDeep }}>Book a visit</button>
        </header>

        <section className="demo-hero">
          <div className="demo-hero-copy">
            <p className="demo-kicker" style={{ color: accent }}>{b.category} — {b.area === b.city ? b.city : `${b.area}, ${b.city}`}</p>
            <h3>{b.tagline}</h3>
            {b.rating != null && b.reviews != null ? (
              <p className="demo-rating">
                <span className="stars" style={{ color: accent }}>
                  {[0, 1, 2, 3, 4].map((i) => <StarIcon key={i} size={13} filled={i < Math.round(b.rating!)} />)}
                </span>
                <strong>{b.rating}</strong>
                <span>{b.reviews.toLocaleString('en-IN')} reviews (sample data)</span>
              </p>
            ) : (
              <p className="demo-rating">
                <PinIcon size={13} />
                <span>{b.address || `${b.area}, ${b.city}`}</span>
              </p>
            )}
            <div className="demo-ctas">
              <button type="button" className="demo-cta-solid" style={{ background: accent }}>
                <PhoneIcon size={14} /> {b.phone ? `Call ${b.phone}` : 'Call to book'}
              </button>
              <button type="button" className="demo-cta-line">
                <MessageIcon size={14} /> WhatsApp
              </button>
            </div>
            <p className="demo-hours"><ClockIcon size={13} /> {b.openingHours || b.hours}</p>
          </div>
          <div className="demo-hero-art" style={{ background: tint }} aria-hidden="true">
            <span className="demo-art-ring" style={{ borderColor: accent }} />
            <span className="demo-art-ring ring-2" style={{ borderColor: accent }} />
            <span className="demo-art-initial" style={{ color: accent }}>{initials}</span>
            <span className="demo-art-card">
              <strong>{b.category}</strong>
              <span>{b.cuisine || b.area}</span>
            </span>
            <span className="demo-art-card card-b">
              <strong>{b.distanceKm != null ? `${b.distanceKm} km` : `${b.yearsOpen ?? ''} yrs`}</strong>
              <span>{b.distanceKm != null ? `from ${b.city} centre` : `in ${b.area}`}</span>
            </span>
          </div>
        </section>

        <section className="demo-services">
          <div className="demo-services-head">
            <h4>Services</h4>
            <span style={{ color: accent }}>View all</span>
          </div>
          <ul>
            {b.services.map((s, i) => (
              <li key={s}>
                <span className="demo-service-num" style={{ color: accent }}>{String(i + 1).padStart(2, '0')}</span>
                <span>{s}</span>
                <span className="demo-service-arrow">→</span>
              </li>
            ))}
          </ul>
          <div className="demo-highlights">
            {b.highlights.map((h) => <span key={h}>{h}</span>)}
          </div>
        </section>

        {!isReal && (
          <figure className="demo-review">
            <blockquote>
              “Best {b.category.toLowerCase()} in {b.area}. The quality and service keep us coming back every week.”
            </blockquote>
            <figcaption>
              <span className="stars" style={{ color: accent }}>
                {[0, 1, 2, 3, 4].map((i) => <StarIcon key={i} size={11} />)}
              </span>
              Sample review (offline sample data)
            </figcaption>
          </figure>
        )}

        <footer className="demo-footer">
          <span><PinIcon size={13} /> {b.address || `${b.area}, ${b.city}`}</span>
          <span><ClockIcon size={13} /> {b.openingHours || b.hours}</span>
          {b.osmUrl ? (
            <a className="demo-directions" style={{ color: accent }} href={b.osmUrl} target="_blank" rel="noreferrer">View on OpenStreetMap</a>
          ) : (
            <span className="demo-directions" style={{ color: accent }}>Get directions</span>
          )}
        </footer>
      </div>
    </div>
  );
}
