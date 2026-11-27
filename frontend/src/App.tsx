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
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Trust Banner */}
      <div className="border-b border-blue-200 bg-blue-50 px-4 py-2 text-center text-xs font-medium text-blue-900">
        {TRUST_BANNER}
      </div>

      {/* Header & Tabs */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">CivicSignal</h1>
              <p className="text-xs text-slate-500">Bengaluru Civic Triage &amp; Accountability</p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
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

      {/* Footer Trust Banner */}
      <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500">
        {TRUST_BANNER}
      </footer>
    </div>
  );
}

export default App;
