import { useMemo, useState } from 'react';
import { Copy, List, Map as MapIcon, MapPin, RefreshCw } from 'lucide-react';
import { getPhotoUrl } from '../api';
import {
  CATEGORY_LABELS,
  type Category,
  type Severity,
  type Ticket,
  type TicketStatus,
} from '../types';
import { SampleBadge, SeverityBadge, StatusBadge } from './Badges';
import { LeafletMap } from './LeafletMap';

interface PublicFeedViewProps {
  tickets: Ticket[];
  loading: boolean;
  onRefresh: () => void;
}

const TIMELINE_STEPS: TicketStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'RESOLVED'];

export function PublicFeedView({ tickets, loading, onRefresh }: PublicFeedViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [categoryFilter, setCategoryFilter] = useState<Category | ''>('');
  const [severityFilter, setSeverityFilter] = useState<Severity | ''>('');
  const [statusFilter, setStatusFilter] = useState<TicketStatus | ''>('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'live' | 'sample'>('all');

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (categoryFilter && t.category !== categoryFilter) return false;
      if (severityFilter && t.severity !== severityFilter) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (sourceFilter === 'live' && t.is_sample) return false;
      if (sourceFilter === 'sample' && !t.is_sample) return false;
      return true;
    });
  }, [tickets, categoryFilter, severityFilter, statusFilter, sourceFilter]);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | 'live' | 'sample')}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Sources ({tickets.length})</option>
            <option value="live">
              Live Submissions ({tickets.filter((t) => !t.is_sample).length})
            </option>
            <option value="sample">
              Sample Demo Data ({tickets.filter((t) => t.is_sample).length})
            </option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as Category | '')}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="">All Categories</option>
            {(Object.keys(CATEGORY_LABELS) as Category[])
              .filter((c) => c !== 'NOT_CIVIC')
              .map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
          </select>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as Severity | '')}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="">All Severities</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TicketStatus | '')}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">SUBMITTED</option>
            <option value="UNDER_REVIEW">UNDER REVIEW</option>
            <option value="RESOLVED">RESOLVED</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <div className="inline-flex rounded-xl border border-slate-300 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                viewMode === 'map' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'map' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>Showing {filtered.length} tickets on Bengaluru map</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> HIGH
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> MEDIUM
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-600" /> LOW
              </span>
            </div>
          </div>
          <LeafletMap mode="tickets" tickets={filtered} heightClass="h-[480px]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No tickets match the selected filters.
            </div>
          ) : (
            filtered.map((t) => {
              const photoSrc = getPhotoUrl(t.photo_url);
              const activeStep = TIMELINE_STEPS.indexOf(t.status);
              return (
                <article
                  key={t.ticket_id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {t.ticket_id}
                      </span>
                      <SampleBadge isSample={t.is_sample} />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                        {CATEGORY_LABELS[t.category]}
                      </span>
                      <SeverityBadge severity={t.severity} />
                      <StatusBadge status={t.status} />
                      {t.duplicate_flag && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-800">
                          <Copy className="h-3 w-3" />
                          Possible Duplicate ({t.possible_duplicate_ids.length})
                        </span>
                      )}
                    </div>

                    {photoSrc && (
                      <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                        <img
                          src={photoSrc}
                          alt={t.summary_en}
                          className="h-44 w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                    )}

                    <p className="mt-3 text-sm text-slate-700">{t.summary_en}</p>

                    <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          {t.readable_address} &bull; Ward:{' '}
                          <strong className="text-slate-800">{t.ward}</strong>
                        </span>
                      </div>
                      <div>Department: {t.department}</div>
                    </div>
                  </div>

                  {/* Status Timeline */}
                  <div className="mt-4 border-t border-slate-100 pt-3">
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      {TIMELINE_STEPS.map((step, idx) => {
                        const done = idx <= activeStep;
                        return (
                          <div key={step} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                done
                                  ? step === 'RESOLVED'
                                    ? 'bg-emerald-500'
                                    : 'bg-blue-600'
                                  : 'bg-slate-200'
                              }`}
                            />
                            <div
                              className={`font-medium ${
                                done ? 'text-slate-800' : 'text-slate-400'
                              }`}
                            >
                              {step.replace('_', ' ')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
