import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Severity, Ticket } from '../types';
import { CATEGORY_LABELS } from '../types';

const BENGALURU_CENTER: [number, number] = [12.9716, 77.5946];

const SEVERITY_COLOR: Record<Severity, string> = {
  HIGH: '#dc2626',
  MEDIUM: '#d97706',
  LOW: '#0284c7',
};

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface LeafletMapProps {
  mode: 'picker' | 'tickets';
  pickedLat?: number | null;
  pickedLng?: number | null;
  onPickLocation?: (lat: number, lng: number) => void;
  tickets?: Ticket[];
  heightClass?: string;
}

export function LeafletMap({
  mode,
  pickedLat = null,
  pickedLng = null,
  onPickLocation,
  tickets = [],
  heightClass = 'h-72',
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const hasInitialPin = pickedLat !== null && pickedLng !== null;
    const map = L.map(containerRef.current, {
      center: mode === 'picker' && hasInitialPin ? [pickedLat, pickedLng] : BENGALURU_CENTER,
      zoom: mode === 'picker' && hasInitialPin ? 14 : 12,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layerGroup;

    if (mode === 'picker') {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onPickRef.current?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      });
    }

    const invalidateTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 60);

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize();
          })
        : null;
    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      window.clearTimeout(invalidateTimer);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (mode === 'picker') {
      if (pickedLat !== null && pickedLng !== null) {
        L.circleMarker([pickedLat, pickedLng], {
          radius: 10,
          color: '#0f172a',
          weight: 2,
          fillColor: '#2563eb',
          fillOpacity: 0.85,
        })
          .bindPopup(`Selected Pin<br/>${pickedLat.toFixed(5)}, ${pickedLng.toFixed(5)}`)
          .addTo(layer);
        map.panTo([pickedLat, pickedLng]);
      }
    } else {
      for (const t of tickets) {
        const color = SEVERITY_COLOR[t.severity] || '#475569';
        const sampleTag = t.is_sample ? 'SAMPLE DATA — DEMONSTRATION ONLY' : 'Citizen Submission';
        const duplicateOf =
          t.possible_duplicate_of ||
          (t.duplicate_flag && t.possible_duplicate_ids?.length
            ? t.possible_duplicate_ids[0]
            : null);
        const dupHtml = duplicateOf
          ? `<div style="margin-top:3px;font-size:11px;color:#b45309;font-weight:700;">Possible Duplicate of ${escapeHtml(duplicateOf)}</div>`
          : '';
        const marker = L.circleMarker([t.lat, t.lng], {
          radius: 9,
          color: '#ffffff',
          weight: 2,
          fillColor: color,
          fillOpacity: 0.9,
        });
        marker.bindPopup(
          `<div style="min-width:190px;font-size:12px;">
            <div class="cs-popup-title">${escapeHtml(t.ticket_id)}</div>
            <div class="cs-popup-meta">${escapeHtml(CATEGORY_LABELS[t.category] || t.category)} &bull; <strong>${escapeHtml(t.severity)}</strong></div>
            <div class="cs-popup-addr">${escapeHtml(t.readable_address)}</div>
            <div style="margin-top:4px;font-size:11px;color:${t.is_sample ? '#d97706' : '#10b981'};font-weight:600;">${escapeHtml(sampleTag)}</div>
            ${dupHtml}
            <div class="cs-popup-status">Status: ${escapeHtml(t.status)}</div>
          </div>`,
        );
        marker.addTo(layer);
      }
    }
  }, [mode, pickedLat, pickedLng, tickets]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 ${heightClass}`}
    />
  );
}
