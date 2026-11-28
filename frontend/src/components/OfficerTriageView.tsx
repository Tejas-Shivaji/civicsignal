import { useState, type ChangeEvent } from 'react';
import { Camera, CheckCircle2, KeyRound, Loader2, Shield, Sparkles } from 'lucide-react';
import { getPhotoUrl, updateComplaintStatus, verifyResolution } from '../api';
import { CATEGORY_LABELS, type Ticket, type TicketStatus } from '../types';
import { SampleBadge, SeverityBadge, StatusBadge, VerificationBadge } from './Badges';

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
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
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

  const runAfterPhotoVerification = async (ticket: Ticket, file: File) => {
    if (!demoToken.trim()) {
      setFeedback({ type: 'err', msg: 'Enter X-Demo-Token first.' });
      return;
    }
    setFeedback(null);
    setVerifyingId(ticket.ticket_id);
    try {
      const updated = await verifyResolution(ticket.ticket_id, file, demoToken.trim());
      onUpdated(updated);
      setFeedback({
        type: 'ok',
        msg: `${updated.ticket_id} Gemini-assisted verification: ${updated.verification_verdict?.replace('_', ' ')}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Verification failed.',
      });
    } finally {
      setVerifyingId(null);
    }
  };

  const handleAfterPhotoVerify = async (ticket: Ticket, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await runAfterPhotoVerification(ticket, file);
  };

  const handleLoadSampleRepairedRoad = async (ticket: Ticket) => {
    try {
      const res = await fetch('/samples/pothole-after-fixed.jpg');
      if (!res.ok) throw new Error('Failed to load sample repaired road photo.');
      const blob = await res.blob();
      const file = new File([blob], 'pothole-after-fixed.jpg', {
        type: blob.type || 'image/jpeg',
      });
      await runAfterPhotoVerification(ticket, file);
    } catch (err) {
      setFeedback({
        type: 'err',
        msg: err instanceof Error ? err.message : 'Could not load sample repaired road.',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#bccac0]/60 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#233144] text-[#68dba9] dark:bg-slate-800 dark:text-emerald-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0d1c2e] dark:text-white">
                Officer Triage (Prototype Officer Simulation)
              </h2>
              <p className="text-xs text-[#545f73] dark:text-slate-400">
                Updates reflect immediately in Public Feed and Accountability Dashboard.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#545f73] dark:text-slate-400">
            X-Demo-Token (stored in sessionStorage)
          </label>
          <div className="relative mt-1 max-w-md">
            <KeyRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6d7a72] dark:text-slate-500" />
            <input
              type="password"
              value={demoToken}
              onChange={(e) => handleTokenChange(e.target.value)}
              placeholder="Paste DEMO_TOKEN (>= 16 chars)"
              className="w-full rounded-xl border border-[#bccac0] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#006948] focus:outline-none focus:ring-2 focus:ring-[#006948]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>

        {feedback && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
              feedback.type === 'ok'
                ? 'border-[#68dba9] bg-[#85f8c4]/55 text-[#002114] dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
                : 'border-[#ba1a1a]/30 bg-[#ffdad6] text-[#93000a] dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-300'
            }`}
          >
            {feedback.type === 'ok' && <CheckCircle2 className="h-4 w-4 text-[#006948] dark:text-emerald-400" />}
            {feedback.msg}
          </div>
        )}
      </div>

      <div className="space-y-3">
        {tickets.map((t) => {
          const selected = pendingStatus[t.ticket_id] || t.status;
          const isSaving = savingId === t.ticket_id;
          const isVerifying = verifyingId === t.ticket_id;
          const beforeUrl = getPhotoUrl(t.photo_url);
          const afterUrl = getPhotoUrl(t.after_image_url ?? null);
          return (
            <div
              key={t.ticket_id}
              className="space-y-3 rounded-2xl border border-[#bccac0]/60 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900/80"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0d1c2e] dark:text-white">
                      {t.ticket_id}
                    </span>
                    <SampleBadge isSample={t.is_sample} />
                    <SeverityBadge severity={t.severity} />
                    <StatusBadge status={t.status} />
                    {t.verification_verdict && (
                      <VerificationBadge
                        verdict={t.verification_verdict}
                        confidence={t.verification_confidence}
                      />
                    )}
                  </div>
                  <div className="text-xs text-[#545f73] dark:text-slate-400">
                    {CATEGORY_LABELS[t.category]} &bull; {t.readable_address} &bull; Ward:{' '}
                    <strong className="text-[#0d1c2e] dark:text-slate-200">{t.ward}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {t.status !== 'RESOLVED' && (
                    <>
                      <label
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#006948]/30 bg-[#eff4ff] px-3 py-1.5 text-xs font-semibold text-[#005137] transition hover:bg-[#dce9ff] dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60 ${
                          isVerifying ? 'pointer-events-none opacity-60' : ''
                        }`}
                      >
                        {isVerifying ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Camera className="h-3.5 w-3.5" />
                        )}
                        {isVerifying ? 'Verifying…' : 'Upload After Photo & AI Verify'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          disabled={isVerifying}
                          onChange={(e) => handleAfterPhotoVerify(t, e)}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={isVerifying}
                        onClick={() => void handleLoadSampleRepairedRoad(t)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#bccac0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3c475a] transition hover:border-[#006948]/40 hover:bg-[#eff4ff] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Load Field Verification Photo
                      </button>
                    </>
                  )}
                  <select
                    value={selected}
                    disabled={t.status === 'RESOLVED'}
                    onChange={(e) =>
                      setPendingStatus((prev) => ({
                        ...prev,
                        [t.ticket_id]: e.target.value as TicketStatus,
                      }))
                    }
                    className="rounded-xl border border-[#bccac0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0d1c2e] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                  >
                    {t.status === 'SUBMITTED' && <option value="SUBMITTED">SUBMITTED</option>}
                    {t.status !== 'RESOLVED' && (
                      <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                    )}
                    <option value="RESOLVED">RESOLVED</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleUpdate(t)}
                    disabled={isSaving || selected === t.status || t.status === 'RESOLVED'}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#006948] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#005137] disabled:cursor-not-allowed disabled:bg-[#d5e0f8] disabled:text-[#586377] dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                  >
                    {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Update
                  </button>
                </div>
              </div>

              {(afterUrl || t.verification_verdict) && (
                <div className="rounded-xl border border-[#d5e3fc] bg-[#f8f9ff] p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d1c2e] dark:text-white">
                      <Sparkles className="h-3.5 w-3.5 text-[#006948] dark:text-emerald-400" />
                      Before vs. After Multimodal Verification
                    </span>
                    {t.verification_verdict && (
                      <VerificationBadge
                        verdict={t.verification_verdict}
                        confidence={t.verification_confidence}
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="overflow-hidden rounded-lg border border-[#bccac0]/60 bg-white dark:border-slate-800 dark:bg-slate-900">
                      <div className="border-b border-[#eff4ff] bg-[#eff4ff] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#545f73] dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300">
                        Before (Reported)
                      </div>
                      {beforeUrl ? (
                        <img
                          src={beforeUrl}
                          alt="Before repair"
                          className="h-36 w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-36 items-center justify-center text-xs text-[#545f73] dark:text-slate-500">
                          No before photo
                        </div>
                      )}
                    </div>
                    <div className="overflow-hidden rounded-lg border border-[#bccac0]/60 bg-white dark:border-slate-800 dark:bg-slate-900">
                      <div className="border-b border-[#eff4ff] bg-[#eff4ff] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#005137] dark:border-slate-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        After (Repair Proof)
                      </div>
                      {afterUrl ? (
                        <img
                          src={afterUrl}
                          alt="After repair"
                          className="h-36 w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-36 items-center justify-center text-xs text-[#545f73] dark:text-slate-500">
                          Pending after photo
                        </div>
                      )}
                    </div>
                  </div>
                  {t.verification_summary && (
                    <p className="mt-2.5 text-xs leading-relaxed text-[#3d4a42] dark:text-slate-300">
                      <strong className="text-[#0d1c2e] dark:text-white">
                        Gemini-Assisted Visual Diff:
                      </strong>{' '}
                      {t.verification_summary}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
