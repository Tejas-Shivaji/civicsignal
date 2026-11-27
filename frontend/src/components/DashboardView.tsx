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
}: {
  title: string;
  subtitle: string;
  badge: React.ReactNode;
  metrics: DashboardMetrics;
  sectionTickets: Ticket[];
  showWards: boolean;
  accentClass: string;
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
    <section className={`rounded-2xl border bg-white p-5 shadow-sm ${accentClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        {badge}
      </div>

      {/* KPI cards */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl bg-slate-50 p-3">
          <div className="text-xs text-slate-500">Total Reports</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{metrics.total}</div>
        </div>
        <div className="rounded-xl bg-amber-50 p-3">
          <div className="flex items-center gap-1 text-xs text-amber-700">
            <Clock className="h-3.5 w-3.5" /> Open
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-900">{openCount}</div>
        </div>
        <div className="rounded-xl bg-emerald-50 p-3">
          <div className="flex items-center gap-1 text-xs text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-900">{metrics.resolved_count}</div>
        </div>
        <div className="rounded-xl bg-blue-50 p-3">
          <div className="text-xs text-blue-700">Median Resolution</div>
          <div className="mt-1 text-2xl font-bold text-blue-900">
            {medianHours !== null ? `${medianHours}h` : '—'}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Category Breakdown */}
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            <BarChart3 className="h-3.5 w-3.5" /> Category Breakdown
          </h3>
          {categories.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">No records yet.</p>
          ) : (
            <div className="mt-2.5 space-y-2">
              {categories.map(([cat, count]) => (
                <div key={cat}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {CATEGORY_LABELS[cat as Category] || cat}
                    </span>
                    <span className="font-semibold text-slate-900">{count}</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-800"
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
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Severity Distribution
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['HIGH', 'MEDIUM', 'LOW'] as const).map((sev) => (
                <div key={sev} className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
                  <div className="text-[11px] font-semibold text-slate-500">{sev}</div>
                  <div className="mt-0.5 text-lg font-bold text-slate-900">
                    {metrics.by_severity[sev] || 0}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {showWards && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Ward Breakdown (Sample Dataset)
              </h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {wardCounts.map(([ward, count]) => (
                  <span
                    key={ward}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {ward}: <strong>{count}</strong>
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

export function DashboardView({ summary, tickets, loading }: DashboardViewProps) {
  if (loading && !summary) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading accountability metrics...
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        Unable to load dashboard summary.
      </div>
    );
  }

  const realTickets = tickets.filter((t) => !t.is_sample);
  const sampleTickets = tickets.filter((t) => t.is_sample);

  return (
    <div className="space-y-6">
      <MetricsSection
        title="Live Citizen Submissions"
        subtitle="Verified real-time reports submitted via CivicSignal (strictly separated from sample data)"
        badge={
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            Live Production Metrics
          </span>
        }
        metrics={summary.real}
        sectionTickets={realTickets}
        showWards={false}
        accentClass="border-emerald-200"
      />

      <MetricsSection
        title="Bengaluru Sample Dataset (18 Records)"
        subtitle="Pre-seeded demonstration records across 6 Bengaluru wards (never merged with live metrics)"
        badge={
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            <FlaskConical className="h-3.5 w-3.5" />
            Sample Demo Dataset
          </span>
        }
        metrics={summary.sample}
        sectionTickets={sampleTickets}
        showWards={true}
        accentClass="border-amber-200"
      />
    </div>
  );
}
