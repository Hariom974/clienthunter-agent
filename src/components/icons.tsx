type P = { size?: number; className?: string };
const base = (size = 16) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const, 'aria-hidden': true,
});
export const TargetIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>
);
export const SearchIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>
);
export const RadarIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 12 19 5" /><path d="M20.2 15.5A9 9 0 1 1 15.5 3.8" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="16" cy="16" r="1" fill="currentColor" /></svg>
);
export const ChartIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
);
export const LayoutIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 9v11" /></svg>
);
export const MailIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
);
export const MessageIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12Z" /><path d="M8.5 11h7M8.5 14h4" /></svg>
);
export const KanbanIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="3" y="4" width="5" height="16" rx="1" /><rect x="10" y="4" width="5" height="10" rx="1" /><rect x="17" y="4" width="5" height="13" rx="1" /></svg>
);
export const DownloadIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 4v11m0 0 4-4m-4 4-4-4" /><path d="M4 19h16" /></svg>
);
export const CopyIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
);
export const CheckIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="m4.5 12.5 5 5 10-11" /></svg>
);
export const SettingsIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></svg>
);
export const PlayIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M7 5.5v13l11-6.5Z" fill="currentColor" stroke="none" /></svg>
);
export const StarIcon = ({ size = 12, filled = true }: P & { filled?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
    fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6">
    <path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z" />
  </svg>
);
export const PhoneIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M5 4h4l1.5 4.5L8 10a12 12 0 0 0 6 6l1.5-2.5L20 15v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 6.2 2 2 0 0 1 5 4Z" /></svg>
);
export const PinIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11Z" /><circle cx="12" cy="10" r="2.6" /></svg>
);
export const ClockIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></svg>
);
export const LockIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 1 1 8 0v3" /></svg>
);
export const GlobeIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" /></svg>
);
export const SparkIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" /></svg>
);
export const ArrowRightIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 12h15m0 0-6-6m6 6-6 6" /></svg>
);
export const ShieldIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M12 3 5 5.8v5.4c0 4.6 3 7.7 7 9.3 4-1.6 7-4.7 7-9.3V5.8Z" /><path d="m9 11.8 2.2 2.2L15.5 9.5" /></svg>
);
export const CoffeeIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5Z" /><path d="M16 10h2a2.5 2.5 0 0 1 0 5h-2M8 3.5c0 1.2-1 1.6-1 2.8M12 3.5c0 1.2-1 1.6-1 2.8" /></svg>
);
export const ScissorsIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="6" cy="7" r="2.6" /><circle cx="6" cy="17" r="2.6" /><path d="M8.2 8.8 20 19M8.2 15.2 20 5" /></svg>
);
export const DumbbellIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M7 8v8M4 10v4M17 8v8M20 10v4M7 12h10" /></svg>
);
export const ShirtIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M9 4 4 7l2 3 2-1v11h8V9l2 1 2-3-5-3a3 3 0 0 1-6 0Z" /></svg>
);
export const UtensilsIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M7 3v7a2 2 0 0 0 2 2v9M7 3v4M11 3v4a2 2 0 0 1-2 2M17 3c-1.5 1.5-2 4-2 6 0 2 1 3 2 3v9" /></svg>
);
export const BedIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M3 18v-8M3 14h18v4M3 14a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3M6 11V8h5v3" /></svg>
);
export const StoreIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M4 10v10h16V10M3 6l1.5-3h15L21 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM9 20v-6h6v6" /></svg>
);
export const RefreshIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v4h-4" /></svg>
);
export const ExternalIcon = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M14 4h6v6M20 4 11 13M9 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3" /></svg>
);
