import { useCallback, useEffect, useState } from 'react';
import { BarChart3, FilePlus2, Globe2, Info, Moon, Shield, ShieldCheck, Sun } from 'lucide-react';
import { getDashboardSummary, getHealth, listComplaints } from './api';
import { ArchitectureModal } from './components/ArchitectureModal';
import { DashboardView } from './components/DashboardView';
import { OfficerTriageView } from './components/OfficerTriageView';
import { PublicFeedView } from './components/PublicFeedView';
import { ReportIssueView } from './components/ReportIssueView';
import type { DashboardSummary, HealthInfo, Ticket } from './types';

type Tab = 'report' | 'feed' | 'dashboard' | 'triage';
type Theme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'civicsignal_theme';
const TRUST_BANNER =
  'Gemini proposes. The citizen confirms. CivicSignal records. Independent civic transparency prototype — not affiliated with BBMP/GBA.';

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('report');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [showArchitecture, setShowArchitecture] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [listRes, summaryRes, healthRes] = await Promise.all([
        listComplaints({ limit: 100 }),
        getDashboardSummary(),
        getHealth().catch(() => null),
      ]);
      setTickets(listRes.items);
      setSummary(summaryRes);
      if (healthRes) setHealth(healthRes);
    } catch (err) {
      setDataError(
        err instanceof Error
          ? `Unable to reach CivicSignal backend (${err.message}).`
          : 'Unable to reach CivicSignal backend.',
      );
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
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#f8f9ff] text-[#0d1c2e] transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Slim Top Compliance Bar */}
      <div className="border-b border-[#006948]/15 bg-[#233144] px-4 py-1.5 text-center text-xs font-medium text-[#eaf1ff] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <span className="inline-flex items-center justify-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#68dba9] animate-pulse" />
          {TRUST_BANNER}
        </span>
      </div>

      {/* Single-Row Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#bccac0]/40 bg-[#f8f9ff]/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(13,28,46,0.04)] dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:flex-nowrap">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#006948] text-white shadow-sm dark:bg-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-display text-lg font-extrabold tracking-tight text-[#0d1c2e] whitespace-nowrap dark:text-white">
                CivicSignal
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#d5e3fc] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#006948] whitespace-nowrap dark:bg-emerald-950/80 dark:text-emerald-300 dark:border dark:border-emerald-800/60">
                <span className="h-1.5 w-1.5 rounded-full bg-[#006948] animate-pulse dark:bg-emerald-400" />
                BENGALURU
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#bccac0]/60 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#3c475a] whitespace-nowrap dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                {summary ? `Live: ${summary.real.total} · Sample: ${summary.sample.total}` : 'Live: — · Sample: —'}
              </span>
            </div>
          </div>

          <div className="flex max-w-full items-center gap-2">
            <nav className="flex max-w-full items-center gap-1 rounded-2xl border border-[#d5e3fc] bg-[#eff4ff] p-1 overflow-x-auto dark:border-slate-800 dark:bg-slate-900">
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
                        ? 'bg-[#006948] text-white shadow-sm dark:bg-emerald-600'
                        : 'text-[#545f73] hover:bg-white/70 hover:text-[#0d1c2e] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#bccac0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0d1c2e] whitespace-nowrap shadow-xs transition hover:border-[#006948] hover:bg-[#eff4ff] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/60 dark:hover:bg-slate-800"
            >
              <Info className="h-3.5 w-3.5 text-[#006948] dark:text-emerald-400" />
              Architecture
            </button>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#bccac0] bg-white text-[#3c475a] shadow-xs transition hover:border-[#006948] hover:bg-[#eff4ff] dark:border-slate-800 dark:bg-slate-900 dark:text-amber-300 dark:hover:border-emerald-500/60 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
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
          <PublicFeedView
            tickets={tickets}
            loading={loadingData}
            error={dataError}
            onRefresh={loadAll}
          />
        )}
        {activeTab === 'dashboard' && (
          <DashboardView
            summary={summary}
            tickets={tickets}
            loading={loadingData}
            error={dataError}
            onRetry={loadAll}
          />
        )}
        {activeTab === 'triage' && (
          <OfficerTriageView tickets={tickets} onUpdated={handleTicketUpdated} />
        )}
      </main>

      {/* Footer Honesty Banner */}
      <footer className="border-t border-[#bccac0]/40 bg-[#eff4ff] px-4 py-4 text-center text-xs font-medium text-[#3c475a] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        {TRUST_BANNER}
      </footer>

      <ArchitectureModal
        open={showArchitecture}
        onClose={() => setShowArchitecture(false)}
        health={health}
      />
    </div>
  );
}

export default App;
