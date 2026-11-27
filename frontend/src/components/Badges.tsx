import { AlertTriangle, CheckCircle2, Clock, FlaskConical, ShieldCheck } from 'lucide-react';
import type { Severity, TicketStatus } from '../types';

export function SampleBadge({ isSample }: { isSample: boolean }) {
  if (isSample) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
        <FlaskConical className="h-3 w-3" />
        Sample Demo Record
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
      <ShieldCheck className="h-3 w-3" />
      Verified Live Submission
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    HIGH: 'border-red-200 bg-red-50 text-red-700',
    MEDIUM: 'border-amber-200 bg-amber-50 text-amber-700',
    LOW: 'border-sky-200 bg-sky-50 text-sky-700',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[severity]}`}
    >
      <AlertTriangle className="h-3 w-3" />
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const styles: Record<TicketStatus, string> = {
    SUBMITTED: 'border-slate-200 bg-slate-100 text-slate-700',
    UNDER_REVIEW: 'border-amber-200 bg-amber-50 text-amber-800',
    RESOLVED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  };
  const Icon = status === 'RESOLVED' ? CheckCircle2 : Clock;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      <Icon className="h-3 w-3" />
      {status.replace('_', ' ')}
    </span>
  );
}
