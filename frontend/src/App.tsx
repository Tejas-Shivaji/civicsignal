import { useCallback, useEffect, useState } from 'react';
import { BarChart3, FilePlus2, Globe2, Shield, ShieldCheck } from 'lucide-react';
import { getDashboardSummary, listComplaints } from './api';
import { DashboardView } from './components/DashboardView';
import { OfficerTriageView } from './components/OfficerTriageView';
import { PublicFeedView } from './components/PublicFeedView';
import { ReportIssueView } from './components/ReportIssueView';
import type { DashboardSummary, Ticket } from './types';

type Tab = 'report' | 'feed' | 'dashboard' | 'triage';

const TRUST_BANNER =
  'Gemini proposes. The citizen confirms. CivicSignal records. Independent civic transparency prototype — not affiliated with BBMP/GBA.';

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('report');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const [listRes, summaryRes] = await Promise.all([
        listComplaints({ limit: 100 }),
        getDashboardSummary(),
      ]);
      setTickets(listRes.items);
      setSummary(summaryRes);
    } catch {
      // Errors handled in individual views if needed
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleTicketSubmitted = (ticket: Ticket) => {
    setTickets((prev) => [ticket, ...prev]);
    void loadAll();
  };

  const handleTicketUpdated = (updated: Ticket) => {
    setTickets((prev) => prev.map((t) => (t.ticket_id === updated.ticket_id ? updated : t)));
    void loadAll();
  };

  const tabs: { id: Tab; label: string; icon: typeof FilePlus2 }[] = [
    { id: 'report', label: 'Report Issue', icon: FilePlus2 },
    { id: 'feed', label: 'Public Feed & Map', icon: Globe2 },
    { id: 'dashboard', label: 'Accountability', icon: BarChart3 },
    { id: 'triage', label: 'Officer Triage', icon: Shield },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#f8f9ff] text-[#0d1c2e]">
      {/* Top Honesty / Protocol Banner */}
      <div className="border-b border-[#006948]/15 bg-[#233144] px-4 py-2 text-center text-xs font-medium text-[#eaf1ff]">
        <span className="inline-flex items-center justify-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#68dba9] animate-pulse" />
          {TRUST_BANNER}
        </span>
      </div>

      {/* Hero Strip - Command Center */}
      <div className="bg-gradient-to-r from-[#0f172a] to-[#064e3b] text-white px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium animate-pulse">
            Bengaluru Civic Intelligence • Powered by Gemini 4 + Decisions API
          </span>
          <h2 className="text-center text-lg font-semibold tracking-wide">
            Turn street photos into verified, deduplicated civic records in seconds
          </h2>
          <div className="flex gap-3">
            {summary ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Live Verified Reports: {summary.real.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Sample Bengaluru Cases: {summary.sample.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  AI Guardrails Active
                </span>
              </>
            ) : (
              <span className="text-sm opacity-70">Loading dashboard summary…</span>
            )}
          </div>
        </div>
      </div>

      {/* Frosted Glass Header & Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#bccac0]/40 bg-[#f8f9ff]/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(13,28,46,0.04)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#006948] text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>

      {/* Hero Strip - Command Center */}
      <div className="bg-gradient-to-r from-[#0f172a] to-[#064e3b] text-white px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium animate-pulse">
            Bengaluru Civic Intelligence • Powered by Gemini 4 + Decisions API
          </span>
          <h2 className="text-center text-lg font-semibold tracking-wide">
            Turn street photos into verified, deduplicated civic records in seconds
          </h2>
          <div className="flex gap-3">
            {summary ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Live Verified Reports: {summary.real.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Sample Bengaluru Cases: {summary.sample.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  AI Guardrails Active
                </span>
              </>
            ) : (
              <span className="text-sm opacity-70">Loading dashboard summary…</span>
            )}
          </div>
        </div>
      </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-extrabold tracking-tight text-[#0d1c2e]">
                  CivicSignal
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#d5e3fc] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#006948]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#006948] animate-pulse" />
                  Bengaluru
                </span>
              </div>

      {/* Hero Strip - Command Center */}
      <div className="bg-gradient-to-r from-[#0f172a] to-[#064e3b] text-white px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium animate-pulse">
            Bengaluru Civic Intelligence • Powered by Gemini 4 + Decisions API
          </span>
          <h2 className="text-center text-lg font-semibold tracking-wide">
            Turn street photos into verified, deduplicated civic records in seconds
          </h2>
          <div className="flex gap-3">
            {summary ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Live Verified Reports: {summary.real.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Sample Bengaluru Cases: {summary.sample.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  AI Guardrails Active
                </span>
              </>
            ) : (
              <span className="text-sm opacity-70">Loading dashboard summary…</span>
            )}
          </div>
        </div>
      </div>
              <p className="text-xs font-medium text-[#545f73]">
                Civic Triage &amp; Ward Accountability
              </p>
            </div>

      {/* Hero Strip - Command Center */}
      <div className="bg-gradient-to-r from-[#0f172a] to-[#064e3b] text-white px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium animate-pulse">
            Bengaluru Civic Intelligence • Powered by Gemini 4 + Decisions API
          </span>
          <h2 className="text-center text-lg font-semibold tracking-wide">
            Turn street photos into verified, deduplicated civic records in seconds
          </h2>
          <div className="flex gap-3">
            {summary ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Live Verified Reports: {summary.real.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Sample Bengaluru Cases: {summary.sample.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  AI Guardrails Active
                </span>
              </>
            ) : (
              <span className="text-sm opacity-70">Loading dashboard summary…</span>
            )}
          </div>
        </div>
      </div>
          </div>

      {/* Hero Strip - Command Center */}
      <div className="bg-gradient-to-r from-[#0f172a] to-[#064e3b] text-white px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium animate-pulse">
            Bengaluru Civic Intelligence • Powered by Gemini 4 + Decisions API
          </span>
          <h2 className="text-center text-lg font-semibold tracking-wide">
            Turn street photos into verified, deduplicated civic records in seconds
          </h2>
          <div className="flex gap-3">
            {summary ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Live Verified Reports: {summary.real.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Sample Bengaluru Cases: {summary.sample.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  AI Guardrails Active
                </span>
              </>
            ) : (
              <span className="text-sm opacity-70">Loading dashboard summary…</span>
            )}
          </div>
        </div>
      </div>

          <nav className="flex flex-wrap gap-1.5 rounded-2xl bg-[#eff4ff] p-1 border border-[#d5e3fc]">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#006948] text-white shadow-sm'
                      : 'text-[#545f73] hover:bg-white/70 hover:text-[#0d1c2e]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

      {/* Hero Strip - Command Center */}
      <div className="bg-gradient-to-r from-[#0f172a] to-[#064e3b] text-white px-4 py-6">
        <div className="mx-auto max-w-6xl flex flex-col items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium animate-pulse">
            Bengaluru Civic Intelligence • Powered by Gemini 4 + Decisions API
          </span>
          <h2 className="text-center text-lg font-semibold tracking-wide">
            Turn street photos into verified, deduplicated civic records in seconds
          </h2>
          <div className="flex gap-3">
            {summary ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Live Verified Reports: {summary.real.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  Sample Bengaluru Cases: {summary.sample.total}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-medium">
                  AI Guardrails Active
                </span>
              </>
            ) : (
              <span className="text-sm opacity-70">Loading dashboard summary…</span>
            )}
          </div>
        </div>
      </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {activeTab === 'report' && (
          <ReportIssueView
            onSubmitted={handleTicketSubmitted}
            onNavigateFeed={() => setActiveTab('feed')}
          />
        )}
        {activeTab === 'feed' && (
          <PublicFeedView tickets={tickets} loading={loadingData} onRefresh={loadAll} />
        )}
        {activeTab === 'dashboard' && (
          <DashboardView summary={summary} tickets={tickets} loading={loadingData} />
        )}
        {activeTab === 'triage' && (
          <OfficerTriageView tickets={tickets} onUpdated={handleTicketUpdated} />
        )}
      </main>

      {/* Footer Honesty Banner */}
      <footer className="border-t border-[#bccac0]/40 bg-[#eff4ff] px-4 py-4 text-center text-xs font-medium text-[#3c475a]">
        {TRUST_BANNER}
      </footer>
    </div>
  );
}

export default App;
