import { useEffect } from 'react';
import { Copy, X } from 'lucide-react';
import { LANGUAGE_LABELS, type Ticket } from '../types';
import { SampleBadge, SeverityBadge, StatusBadge } from './Badges';

interface TicketDetailsModalProps {
  ticket: Ticket | null;
  error: string | null;
  onClose: () => void;
}

export function TicketDetailsModal({ ticket, error, onClose }: TicketDetailsModalProps) {
  useEffect(() => {
    if (!ticket) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ticket, onClose]);

  if (!ticket) return null;

  const duplicateOf =
    ticket.possible_duplicate_of ||
    (ticket.duplicate_flag && ticket.possible_duplicate_ids.length > 0
      ? ticket.possible_duplicate_ids[0]
      : null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1c2e]/60 p-4 backdrop-blur-xs dark:bg-slate-950/80"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-detail-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#bccac0]/70 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              id="ticket-detail-title"
              className="font-mono text-base font-extrabold text-[#0d1c2e] dark:text-white"
            >
              {ticket.ticket_id}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <SampleBadge isSample={ticket.is_sample} />
              <SeverityBadge severity={ticket.severity} />
              <StatusBadge status={ticket.status} />
            </div>
          </div>
          <button
            type="button"
            aria-label="Close ticket details"
            onClick={onClose}
            className="rounded-xl border border-[#bccac0]/60 p-1.5 text-[#545f73] hover:bg-[#eff4ff] dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-lg border border-[#ffb77d] bg-[#ffdcc3]/60 px-3 py-2 text-xs font-medium text-[#6e3900]">
            {error}
          </p>
        )}

        {duplicateOf && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#ffb77d] bg-[#ffdcc3]/70 p-3 text-xs text-[#6e3900] dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300">
            <Copy className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div>
              <strong className="font-bold">Possible Duplicate of {duplicateOf}</strong>
              <p className="mt-0.5 opacity-90">
                Recorded separately for public transparency (never auto-merged).
              </p>
            </div>
          </div>
        )}

        <p className="mt-3 text-sm leading-relaxed text-[#3d4a42] dark:text-slate-300">
          {ticket.summary_en}
        </p>

        <dl className="mt-4 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-[#d5e3fc] bg-[#eff4ff]/60 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <dt className="font-bold uppercase tracking-wider text-[#545f73] dark:text-slate-400">
              Suggested Department
            </dt>
            <dd className="mt-1 font-semibold text-[#0d1c2e] dark:text-slate-200">
              {ticket.department}
            </dd>
          </div>
          <div className="rounded-xl border border-[#d5e3fc] bg-[#eff4ff]/60 p-3 dark:border-slate-800 dark:bg-slate-950/60">
            <dt className="font-bold uppercase tracking-wider text-[#545f73] dark:text-slate-400">
              Language &amp; Confidence
            </dt>
            <dd className="mt-1 font-semibold text-[#0d1c2e] dark:text-slate-200">
              {LANGUAGE_LABELS[ticket.detected_language]} &bull;{' '}
              {Math.round(ticket.confidence * 100)}%
            </dd>
          </div>
          <div className="rounded-xl border border-[#d5e3fc] bg-[#eff4ff]/60 p-3 sm:col-span-2 dark:border-slate-800 dark:bg-slate-950/60">
            <dt className="font-bold uppercase tracking-wider text-[#545f73] dark:text-slate-400">
              Location ({ticket.location_source})
            </dt>
            <dd className="mt-1 font-semibold text-[#0d1c2e] dark:text-slate-200">
              {ticket.readable_address} ({ticket.lat.toFixed(5)}, {ticket.lng.toFixed(5)}) &bull;
              Ward: {ticket.ward}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
