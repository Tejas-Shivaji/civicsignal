import { useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, Shield } from 'lucide-react';
import { updateComplaintStatus } from '../api';
import { CATEGORY_LABELS, type Ticket, type TicketStatus } from '../types';
import { SampleBadge, SeverityBadge, StatusBadge } from './Badges';

const TOKEN_STORAGE_KEY = 'civicsignal_demo_token';

interface OfficerTriageViewProps {
  tickets: Ticket[];
  onUpdated: (updated: Ticket) => void;
}

export function OfficerTriageView({ tickets, onUpdated }: OfficerTriageViewProps) {
  const [demoToken, setDemoToken] = useState<string>(
    () => sessionStorage.getItem(TOKEN_STORAGE_KEY) || '',
  );
  const [pendingStatus, setPendingStatus] = useState<Record<string, TicketStatus>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const handleTokenChange = (val: string) => {
    setDemoToken(val);
    sessionStorage.setItem(TOKEN_STORAGE_KEY, val);
  };

  const handleUpdate = async (ticket: Ticket) => {
    const nextStatus = pendingStatus[ticket.ticket_id] || ticket.status;
    if (!demoToken.trim()) {
      setFeedback({ type: 'err', msg: 'Enter X-Demo-Token first.' });
      return;
    }
    setFeedback(null);
    setSavingId(ticket.ticket_id);
    try {
      const updated = await updateComplaintStatus(ticket.ticket_id, nextStatus, demoToken.trim());
      onUpdated(updated);
      setFeedback({
        type: 'ok',
        msg: `${updated.ticket_id} updated to ${updated.status}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Status update failed.',
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Officer Triage (Demo Mode)</h2>
              <p className="text-xs text-slate-500">
                Updates reflect immediately in Public Feed and Accountability Dashboard.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
            X-Demo-Token (stored in sessionStorage)
          </label>
          <div className="relative mt-1 max-w-md">
            <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="password"
              value={demoToken}
              onChange={(e) => handleTokenChange(e.target.value)}
              placeholder="Paste DEMO_TOKEN (>= 16 chars)"
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4" />}
            {feedback.msg}
          </div>
        )}
      </div>

      <div className="space-y-2.5">
        {tickets.map((t) => {
          const selected = pendingStatus[t.ticket_id] || t.status;
          const isSaving = savingId === t.ticket_id;
          return (
            <div
              key={t.ticket_id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-slate-900">{t.ticket_id}</span>
                  <SampleBadge isSample={t.is_sample} />
                  <SeverityBadge severity={t.severity} />
                  <StatusBadge status={t.status} />
                </div>
                <div className="text-xs text-slate-600">
                  {CATEGORY_LABELS[t.category]} &bull; {t.readable_address} &bull; Ward: {t.ward}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selected}
                  onChange={(e) =>
                    setPendingStatus((prev) => ({
                      ...prev,
                      [t.ticket_id]: e.target.value as TicketStatus,
                    }))
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <option value="SUBMITTED">SUBMITTED</option>
                  <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                  <option value="RESOLVED">RESOLVED</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleUpdate(t)}
                  disabled={isSaving || selected === t.status}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Update
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
