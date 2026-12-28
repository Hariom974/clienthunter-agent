import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { ScoredBusiness } from '../lib/types';
import { HOT_THRESHOLD, WARM_THRESHOLD } from '../lib/types';

/**
 * Leaflet + OpenStreetMap tiles. Loaded lazily (React.lazy in App)
 * so the map code never blocks first paint.
 */
export default function LeadMap({
  leads,
  center,
  selectedId,
  onSelect,
}: {
  leads: ScoredBusiness[];
  center: { lat: number; lon: number } | null;
  selectedId: string | null;
  onSelect: (lead: ScoredBusiness) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    if (!hostRef.current || mapRef.current) return;
    const map = L.map(hostRef.current, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    map.setView([25.609, 85.124], 13);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    const pinned = leads.filter((l) => l.lat != null && l.lon != null);
    for (const lead of pinned) {
      const color = lead.score >= HOT_THRESHOLD ? '#c2410c' : lead.score >= WARM_THRESHOLD ? '#a16207' : '#6b7078';
      const marker = L.circleMarker([lead.lat!, lead.lon!], {
        radius: lead.id === selectedId ? 10 : 7,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.95,
      });
      marker.bindTooltip(`${lead.name} · ${lead.score}`, { direction: 'top', offset: [0, -6] });
      marker.on('click', () => selectRef.current(lead));
      marker.addTo(layer);
    }
    if (pinned.length) {
      const bounds = L.latLngBounds(pinned.map((l) => [l.lat!, l.lon!] as [number, number]));
      map.fitBounds(bounds.pad(0.12));
    } else if (center) {
      map.setView([center.lat, center.lon], 13);
    }
  }, [leads, center, selectedId]);

  return <div ref={hostRef} className="lead-map" role="application" aria-label="Map of leads from OpenStreetMap" />;
}
