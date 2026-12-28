import type { ScoredBusiness, Stage } from './types';
import { WEBSITE_LABEL } from './types';

function esc(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function leadsToCsv(leads: ScoredBusiness[], stages: Record<string, Stage>): string {
  const header = [
    'Name', 'Source', 'City', 'Area', 'Category', 'Address', 'Phone', 'Email',
    'Email source', 'Website', 'Website status', 'Opening hours', 'Distance km',
    'Latitude', 'Longitude', 'Rating (sample only)', 'Reviews (sample only)',
    'Opportunity score', 'Verdict', 'Pipeline stage', 'Top reason', 'OSM link',
  ];
  const rows = leads.map((b) =>
    [
      b.name,
      b.source === 'osm' ? 'OpenStreetMap (real)' : 'Offline sample',
      b.city,
      b.area,
      b.category,
      b.address ?? '',
      b.phone ?? '',
      b.email ?? '',
      b.email ? 'Listed on OpenStreetMap' : '',
      b.website ?? '',
      WEBSITE_LABEL[b.websiteStatus],
      b.openingHours ?? b.hours,
      b.distanceKm ?? '',
      b.lat ?? '',
      b.lon ?? '',
      b.rating ?? '',
      b.reviews ?? '',
      b.score,
      b.verdict,
      stages[b.id] ?? 'new',
      b.reasons[0]?.label ?? '',
      b.osmUrl ?? '',
    ]
      .map(esc)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
