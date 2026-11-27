import { useMemo, useState } from 'react';
import { Copy, FlaskConical, List, Map as MapIcon, MapPin, RefreshCw } from 'lucide-react';
import { getPhotoUrl } from '../api';
import {
  CATEGORY_LABELS,
  type Category,
  type Severity,
  type Ticket,
  type TicketStatus,
} from '../types';
import { SampleBadge, SeverityBadge, StatusBadge, VerificationBadge } from './Badges';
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

  const liveCount = useMemo(() => tickets.filter((t) => !t.is_sample).length, [tickets]);
  const sampleCount = useMemo(() => tickets.filter((t) => t.is_sample).length, [tickets]);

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
      {/* Source Filter Pills + Controls */}
      <div className="space-y-3 rounded-2xl border border-[#bccac0]/60 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSourceFilter('all')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                sourceFilter === 'all'
                  ? 'bg-[#006948] text-white shadow-xs dark:bg-emerald-600'
                  : 'bg-[#eff4ff] text-[#3d4a42] hover:bg-[#dce9ff] dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <span>All Records</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[10px] font-bold">
                {tickets.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter('live')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                sourceFilter === 'live'
                  ? 'bg-[#006948] text-white shadow-xs'
                  : 'bg-[#eff4ff] text-[#3d4a42] hover:bg-[#dce9ff]'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#68dba9] animate-pulse" />
              <span>Verified Live</span>
              <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#005137]">
                {liveCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSourceFilter('sample')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                sourceFilter === 'sample'
                  ? 'bg-[#8d4b00] text-white shadow-xs'
                  : 'bg-[#eff4ff] text-[#3d4a42] hover:bg-[#dce9ff]'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>Sample Demo</span>
              <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[10px] font-bold text-[#6e3900]">
                {sampleCount}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#bccac0] bg-white px-3 py-1.5 text-xs font-semibold text-[#3c475a] hover:bg-[#eff4ff]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <div className="inline-flex rounded-xl border border-[#d5e3fc] bg-[#eff4ff] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  viewMode === 'list' ? 'bg-white text-[#0d1c2e] shadow-xs' : 'text-[#545f73]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  viewMode === 'map' ? 'bg-white text-[#0d1c2e] shadow-xs' : 'text-[#545f73]'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map
              </button>
            </div>
          </div>
        </div>

        {/* Attribute Filters */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#eff4ff] pt-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as Category | '')}
            className="rounded-xl border border-[#bccac0] bg-white px-3 py-1.5 text-xs font-medium text-[#3c475a]"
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
            className="rounded-xl border border-[#bccac0] bg-white px-3 py-1.5 text-xs font-medium text-[#3c475a]"
          >
            <option value="">All Severities</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TicketStatus | '')}
            className="rounded-xl border border-[#bccac0] bg-white px-3 py-1.5 text-xs font-medium text-[#3c475a]"
          >
            <option value="">All Statuses</option>
            <option value="SUBMITTED">SUBMITTED</option>
            <option value="UNDER_REVIEW">UNDER REVIEW</option>
            <option value="RESOLVED">RESOLVED</option>
          </select>
        </div>
      </div>

      {viewMode === 'map' ? (
        <div className="rounded-2xl border border-[#bccac0]/60 bg-white p-4 shadow-xs">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#545f73]">
            <span className="font-medium">Showing {filtered.length} tickets on Bengaluru map</span>
            <div className="flex items-center gap-3 font-semibold">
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
            <div className="col-span-full rounded-2xl border border-dashed border-[#bccac0] bg-white p-8 text-center text-sm text-[#545f73]">
              No tickets match the selected filters.
            </div>
          ) : (
            filtered.map((t) => {
              const photoSrc = getPhotoUrl(t.photo_url);
              const afterPhotoSrc = getPhotoUrl(t.after_image_url ?? null);
              const activeStep = TIMELINE_STEPS.indexOf(t.status);
              return (
                <article
                  key={t.ticket_id}
                  className="flex flex-col justify-between rounded-2xl border border-[#bccac0]/60 bg-white p-4 shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-[#0d1c2e] dark:text-white">
                        {t.ticket_id}
                      </span>
                      <SampleBadge isSample={t.is_sample} />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-[#eff4ff] px-2.5 py-0.5 text-xs font-semibold text-[#0d1c2e] dark:bg-slate-800 dark:text-slate-200">
                        {CATEGORY_LABELS[t.category]}
                      </span>
                      <SeverityBadge severity={t.severity} />
                      <StatusBadge status={t.status} />
                      {t.verification_verdict && (
                        <VerificationBadge
                          verdict={t.verification_verdict}
                          confidence={t.verification_confidence}
                        />
                      )}
                      {t.duplicate_flag && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#8d4b00]/30 bg-[#ffdcc3] px-2 py-0.5 text-[11px] font-semibold text-[#6e3900]">
                          <Copy className="h-3 w-3" />
                          Possible Duplicate ({t.possible_duplicate_ids.length})
                        </span>
                      )}
                    </div>

                    {photoSrc && afterPhotoSrc ? (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="overflow-hidden rounded-xl border border-[#d5e3fc] bg-[#eff4ff]">
                          <div className="bg-[#eff4ff] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#545f73]">
                            Before
                          </div>
                          <img
                            src={photoSrc}
                            alt={t.summary_en}
                            className="h-36 w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                        <div className="overflow-hidden rounded-xl border border-[#68dba9]/60 bg-[#eff4ff]">
                          <div className="bg-[#85f8c4]/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#002114]">
                            After
                          </div>
                          <img
                            src={afterPhotoSrc}
                            alt="Verified repair"
                            className="h-36 w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      </div>
                    ) : (
                      photoSrc && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-[#d5e3fc] bg-[#eff4ff]">
                          <img
                            src={photoSrc}
                            alt={t.summary_en}
                            className="h-44 w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      )
                    )}

                    {t.verification_summary && (
                      <div className="mt-2.5 rounded-xl border border-[#d5e3fc] bg-[#f8f9ff] px-3 py-2 text-xs text-[#3d4a42]">
                        <strong className="text-[#0d1c2e]">AI Repair Check:</strong>{' '}
                        {t.verification_summary}
                      </div>
                    )}

                    <p className="mt-3 text-sm leading-relaxed text-[#3d4a42] dark:text-slate-300">
                      {t.summary_en}
                    </p>

                    <div className="mt-3 space-y-1 text-xs text-[#545f73] dark:text-slate-400">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006948]" />
                        <span>
                          {t.readable_address} &bull; Ward:{' '}
                          <strong className="text-[#0d1c2e]">{t.ward}</strong>
                        </span>
                      </div>
                      <div className="font-medium">Department: {t.department}</div>
                    </div>
                  </div>

                  {/* Status Timeline */}
                  <div className="mt-4 border-t border-[#eff4ff] pt-3">
                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      {TIMELINE_STEPS.map((step, idx) => {
                        const done = idx <= activeStep;
                        return (
                          <div key={step} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                done
                                  ? step === 'RESOLVED'
                                    ? 'bg-[#006948]'
                                    : 'bg-[#233144]'
                                  : 'bg-[#d5e3fc]'
                              }`}
                            />
                            <div
                              className={`font-semibold ${
                                done ? 'text-[#0d1c2e]' : 'text-[#6d7a72]'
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
