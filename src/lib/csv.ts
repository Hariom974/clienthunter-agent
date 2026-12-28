import type { ScoredBusiness, Stage } from './types';
import { WEBSITE_LABEL } from './types';

function esc(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function leadsToCsv(leads: ScoredBusiness[], stages: Record<string, Stage>): string {
  const header = ['Name', 'City', 'Area', 'Category', 'Rating', 'Reviews', 'Website status', 'Instagram followers', 'Opportunity score', 'Verdict', 'Pipeline stage', 'Top reason'];
  const rows = leads.map((b) =>
    [
      b.name,
      b.city,
      b.area,
      b.category,
      b.rating,
      b.reviews,
      WEBSITE_LABEL[b.websiteStatus],
      b.instagramFollowers ?? '',
      b.score,
      b.verdict,
      stages[b.id] ?? 'new',
      b.reasons[0]?.label ?? '',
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
