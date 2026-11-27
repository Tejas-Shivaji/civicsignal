import { useMemo } from 'react';
import { BarChart3, CheckCircle2, Clock, FlaskConical, ShieldCheck } from 'lucide-react';
import {
  CATEGORY_LABELS,
  type Category,
  type DashboardMetrics,
  type DashboardSummary,
  type Ticket,
} from '../types';

interface DashboardViewProps {
  summary: DashboardSummary | null;
  tickets: Ticket[];
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
}

function medianResolutionHours(tickets: Ticket[]): number | null {
  const durations = tickets
    .filter((t) => t.status === 'RESOLVED' && t.resolved_at)
    .map((t) => {
      const start = new Date(t.created_at).getTime();
      const end = new Date(t.resolved_at as string).getTime();
      return Math.max(0, (end - start) / 3_600_000);
    })
    .sort((a, b) => a - b);

  if (durations.length === 0) return null;
  const mid = Math.floor(durations.length / 2);
  const val =
    durations.length % 2 === 0 ? (durations[mid - 1] + durations[mid]) / 2 : durations[mid];
  return Number(val.toFixed(1));
}

function MetricsSection({
  title,
  subtitle,
  badge,
  metrics,
  sectionTickets,
  showWards,
  accentClass,
  barColorClass,
}: {
  title: string;
  subtitle: string;
  badge: React.ReactNode;
  metrics: DashboardMetrics;
  sectionTickets: Ticket[];
  showWards: boolean;
  accentClass: string;
  barColorClass: string;
}) {
  const openCount = metrics.total - metrics.resolved_count;
  const medianHours = useMemo(() => medianResolutionHours(sectionTickets), [sectionTickets]);

  const wardCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const t of sectionTickets) {
      counts[t.ward] = (counts[t.ward] || 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [sectionTickets]);

  const categories = Object.entries(metrics.by_category).sort((a, b) => b[1] - a[1]);
  const maxCat = Math.max(1, ...categories.map(([, v]) => v));

  return (
    <section
      className={`rounded-2xl border bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/80 ${accentClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eff4ff] pb-4 dark:border-slate-800">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0d1c2e] dark:text-white">{title}</h2>
          <p className="text-xs text-[#545f73] dark:text-slate-400">{subtitle}</p>
        </div>
        {badge}
      </div>

      {/* KPI cards */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#d5e3fc] bg-[#eff4ff] p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#545f73] dark:text-slate-400">
            Total Reports
          </div>
          <div className="font-display mt-1 text-2xl font-extrabold text-[#0d1c2e] dark:text-white">
            {metrics.total}
          </div>
        </div>
        <div className="rounded-xl border border-[#ffb77d]/60 bg-[#ffdcc3]/60 p-3.5">
          <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6e3900]">
            <Clock className="h-3.5 w-3.5" /> Open
          </div>
          <div className="font-display mt-1 text-2xl font-extrabold text-[#2f1500]">
            {openCount}
          </div>
        </div>
        <div className="rounded-xl border border-[#68dba9]/60 bg-[#85f8c4]/55 p-3.5">
          <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#005137]">
            <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
          </div>
          <div className="font-display mt-1 text-2xl font-extrabold text-[#002114]">
            {metrics.resolved_count}
          </div>
        </div>
        <div className="rounded-xl border border-[#233144]/15 bg-[#233144] p-3.5 text-[#eaf1ff]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#68dba9]">
            Median Resolution
          </div>
          <div className="font-display mt-1 text-2xl font-extrabold">
            {medianHours !== null ? `${medianHours}h` : '—'}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Category Breakdown */}
        <div>
          <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#545f73]">
            <BarChart3 className="h-3.5 w-3.5 text-[#006948]" /> Category Breakdown
          </h3>
          {categories.length === 0 ? (
            <p className="mt-2 text-xs text-[#6d7a72]">No records yet.</p>
          ) : (
            <div className="mt-2.5 space-y-2.5">
              {categories.map(([cat, count]) => (
                <div key={cat}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-[#3d4a42]">
                      {CATEGORY_LABELS[cat as Category] || cat}
                    </span>
                    <span className="font-bold text-[#0d1c2e]">{count}</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#eff4ff]">
                    <div
                      className={`h-full rounded-full ${barColorClass}`}
                      style={{ width: `${Math.round((count / maxCat) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Severity Distribution & Ward Breakdown */}
        <div className="space-y-4">
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#545f73]">
              Severity Distribution
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['HIGH', 'MEDIUM', 'LOW'] as const).map((sev) => (
                <div
                  key={sev}
                  className="rounded-xl border border-[#d5e3fc] bg-[#eff4ff]/80 p-2.5 text-center"
                >
                  <div className="text-[11px] font-bold text-[#545f73]">{sev}</div>
                  <div className="font-display mt-0.5 text-lg font-extrabold text-[#0d1c2e]">
                    {metrics.by_severity[sev] || 0}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {showWards && (
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#545f73]">
                Ward Breakdown (Sample Dataset)
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {wardCounts.map(([ward, count]) => (
                  <span
                    key={ward}
                    className="rounded-lg border border-[#d5e3fc] bg-[#eff4ff] px-2.5 py-1 text-xs font-medium text-[#3c475a]"
                  >
                    {ward}: <strong className="text-[#0d1c2e]">{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function DashboardView({ summary, tickets, loading, error, onRetry }: DashboardViewProps) {
  if (loading && !summary) {
    return (
      <div className="rounded-2xl border border-[#bccac0]/60 bg-white p-8 text-center text-sm text-[#545f73] dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
        Loading accountability metrics...
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ba1a1a]/30 bg-[#ffdad6] p-6 text-sm font-semibold text-[#93000a] dark:border-red-800/60 dark:bg-red-950/60 dark:text-red-300">
        <span>{error || 'Unable to load dashboard summary. Backend may be unavailable.'}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl bg-[#93000a] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#ba1a1a]"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  const realTickets = tickets.filter((t) => !t.is_sample);
  const sampleTickets = tickets.filter((t) => t.is_sample);

  return (
    <div className="space-y-6">
      <MetricsSection
        title="Citizen Submissions"
        subtitle="Reports submitted via CivicSignal (strictly separated from sample data)"
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#68dba9]/60 bg-[#85f8c4]/70 px-3 py-1 text-xs font-bold text-[#002114]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#005137]" />
            Citizen Submission
          </span>
        }
        metrics={summary.real}
        sectionTickets={realTickets}
        showWards={false}
        accentClass="border-[#68dba9]/60"
        barColorClass="bg-[#006948]"
      />

      <MetricsSection
        title="Bengaluru Sample Dataset (18 Records)"
        subtitle="Pre-seeded demonstration records across 6 Bengaluru wards (never merged with live metrics)"
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb77d]/70 bg-[#ffdcc3]/80 px-3 py-1 text-xs font-bold text-[#6e3900] dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-300">
            <FlaskConical className="h-3.5 w-3.5" />
            SAMPLE DATA &mdash; DEMONSTRATION ONLY
          </span>
        }
        metrics={summary.sample}
        sectionTickets={sampleTickets}
        showWards={true}
        accentClass="border-[#ffb77d]/60"
        barColorClass="bg-[#8d4b00]"
      />
    </div>
  );
}
