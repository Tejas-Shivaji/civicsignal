import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FlaskConical,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Severity, TicketStatus, VerificationVerdict } from '../types';

export function SampleBadge({ isSample }: { isSample: boolean }) {
  if (isSample) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb77d]/60 bg-[#ffdcc3]/80 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#6e3900]">
        <FlaskConical className="h-3 w-3" />
        Sample Demo Record
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#68dba9]/60 bg-[#85f8c4]/70 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#002114]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#006948] animate-pulse" />
      <ShieldCheck className="h-3 w-3 text-[#005137]" />
      Verified Live Submission
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const styles: Record<Severity, string> = {
    HIGH: 'border-[#ba1a1a]/25 bg-[#ffdad6] text-[#93000a]',
    MEDIUM: 'border-[#8d4b00]/20 bg-[#ffdcc3] text-[#6e3900]',
    LOW: 'border-[#006948]/20 bg-[#eff4ff] text-[#005137]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-wider ${styles[severity]}`}
    >
      {severity === 'HIGH' ? (
        <span className="h-1.5 w-1.5 rounded-full bg-[#ba1a1a] animate-ping" />
      ) : (
        <AlertTriangle className="h-3 w-3" />
      )}
      {severity}
    </span>
  );
}

export function StatusBadge({ status }: { status: TicketStatus }) {
  const styles: Record<TicketStatus, string> = {
    SUBMITTED: 'border-[#bccac0]/70 bg-[#eff4ff] text-[#3c475a]',
    UNDER_REVIEW: 'border-[#ffb77d]/70 bg-[#ffdcc3]/70 text-[#6e3900]',
    RESOLVED: 'border-[#68dba9]/60 bg-[#85f8c4]/55 text-[#005137]',
  };
  const Icon = status === 'RESOLVED' ? CheckCircle2 : Clock;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${styles[status]}`}
    >
      <Icon className="h-3 w-3" />
      {status.replace('_', ' ')}
    </span>
  );
}

export function VerificationBadge({
  verdict,
  confidence,
}: {
  verdict: VerificationVerdict;
  confidence?: number | null;
}) {
  const config: Record<
    VerificationVerdict,
    { label: string; style: string; icon: typeof ShieldCheck }
  > = {
    VERIFIED_FIXED: {
      label: 'VERIFIED FIXED',
      style: 'border-[#68dba9]/80 bg-[#85f8c4]/75 text-[#002114]',
      icon: ShieldCheck,
    },
    PARTIAL_FIX: {
      label: 'PARTIAL FIX',
      style: 'border-[#ffb77d]/80 bg-[#ffdcc3] text-[#6e3900]',
      icon: Sparkles,
    },
    UNRELATED_PHOTO: {
      label: 'UNRELATED PHOTO',
      style: 'border-[#ba1a1a]/30 bg-[#ffdad6] text-[#93000a]',
      icon: ShieldAlert,
    },
  };
  const { label, style, icon: Icon } = config[verdict];
  const pct =
    confidence !== undefined && confidence !== null ? ` · ${Math.round(confidence * 100)}%` : '';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${style}`}
    >
      <Icon className="h-3 w-3" />
      {label}
      {pct}
    </span>
  );
}
