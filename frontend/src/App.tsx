import { useCallback, useEffect, useState } from 'react';
import { BarChart3, FilePlus2, Globe2, Info, Shield, ShieldCheck } from 'lucide-react';
import { getDashboardSummary, listComplaints } from './api';
import { ArchitectureModal } from './components/ArchitectureModal';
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
  const [showArchitecture, setShowArchitecture] = useState(false);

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
      {/* Slim Top Compliance Bar */}
      <div className="border-b border-[#006948]/15 bg-[#233144] px-4 py-1.5 text-center text-xs font-medium text-[#eaf1ff]">
        <span className="inline-flex items-center justify-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#68dba9] animate-pulse" />
          {TRUST_BANNER}
        </span>
      </div>

      {/* Single-Row Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#bccac0]/40 bg-[#f8f9ff]/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(13,28,46,0.04)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#006948] text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="font-display text-lg font-extrabold tracking-tight text-[#0d1c2e] whitespace-nowrap">
                CivicSignal
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#d5e3fc] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#006948] whitespace-nowrap">
                <span className="h-1.5 w-1.5 rounded-full bg-[#006948] animate-pulse" />
                BENGALURU
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#bccac0]/60 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#3c475a] whitespace-nowrap">
                {summary ? `Live: ${summary.real.total} · Sample: ${summary.sample.total}` : 'Live: — · Sample: —'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="flex items-center gap-1 rounded-2xl border border-[#d5e3fc] bg-[#eff4ff] p-1 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                      active
                        ? 'bg-[#006948] text-white shadow-sm'
                        : 'text-[#545f73] hover:bg-white/70 hover:text-[#0d1c2e]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => setShowArchitecture(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#bccac0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0d1c2e] whitespace-nowrap shadow-xs transition hover:border-[#006948] hover:bg-[#eff4ff]"
            >
              <Info className="h-3.5 w-3.5 text-[#006948]" />
              Architecture
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-6">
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

      <ArchitectureModal open={showArchitecture} onClose={() => setShowArchitecture(false)} />
    </div>
  );
}

export default App;
