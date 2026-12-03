import { useCallback, useEffect, useState } from 'react';
import { LogIn, LogOut, Menu, User } from 'lucide-react';
import { ProfileModal } from './components/ProfileModal';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { CoachChatView } from './components/views/CoachChatView';
import { DashboardView } from './components/views/DashboardView';
import { PomodoroView } from './components/views/PomodoroView';
import { QuestsView } from './components/views/QuestsView';
import { SettingsView } from './components/views/SettingsView';
import { SkillsView } from './components/views/SkillsView';
import { StatsView } from './components/views/StatsView';
import { TrainingView } from './components/views/TrainingView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SystemProvider, useSystem } from './context/SystemContext';
import type { TabId, TrainingSubTab } from './types/system';
import { getRankFromLevel } from './utils/format';

const VALID_TABS: TabId[] = [
  'dashboard',
  'quests',
  'training',
  'skills',
  'stats',
  'pomodoro',
  'chat',
  'settings',
];

const TAB_TITLES: Record<TabId, string> = {
  dashboard: 'Dashboard',
  quests: 'Quests',
  training: 'Training',
  skills: 'Skills',
  stats: 'Stats',
  pomodoro: 'Pomodoro',
  chat: 'System Chat',
  settings: 'Settings',
};

function parseHashToTab(hash: string): TabId {
  const cleaned = hash.replace(/^#\/?/, '').split('/')[0].split('?')[0].toLowerCase();
  if (VALID_TABS.includes(cleaned as TabId)) {
    return cleaned as TabId;
  }
  return 'dashboard';
}

function SystemShell() {
  const { user, signInWithGoogle, signOutUser } = useAuth();
  const { state } = useSystem();
  const [activeTab, setActiveTab] = useState<TabId>(() =>
    parseHashToTab(window.location.hash)
  );
  const [trainingSubTab, setTrainingSubTab] = useState<TrainingSubTab>('fitness');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const navigateTo = useCallback((tab: TabId, sub?: TrainingSubTab) => {
    setActiveTab(tab);
    if (sub) {
      setTrainingSubTab(sub);
    }
    const targetHash = `#/${tab}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, []);

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/dashboard');
    }
    const onHashChange = () => {
      setActiveTab(parseHashToTab(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Listen for Google Maps Platform quota exceeded events
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const rankInfo = getRankFromLevel(state.level);

  return (
    <div className="min-h-screen bg-[#060911] system-grid-bg text-slate-100 flex flex-col">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => navigateTo(tab)}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
          <header className="sticky top-0 z-20 h-16 border-b border-[#16223a] bg-[#060911]/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="text-slate-500 hidden sm:inline">SYSTEM</span>
                <span className="text-slate-600 hidden sm:inline">/</span>
                <h1 className="font-display text-base font-semibold text-slate-100 truncate">
                  {TAB_TITLES[activeTab]}
                </h1>
                {activeTab === 'training' && (
                  <>
                    <span className="text-slate-600">/</span>
                    <span className="text-xs text-sky-400 font-medium whitespace-nowrap">
                      {trainingSubTab === 'fitness' ? 'Fitness' : 'Outdoor sports'}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <div className="hidden md:flex items-center gap-2 text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap">
                <span className="text-sky-400">{rankInfo.rank}-Rank</span>
                <span aria-hidden="true">·</span>
                <span>Lv. {state.level}</span>
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  title={`Signed in as ${user.email || 'Google Account'}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#223456] bg-[#0b1324] px-3 py-2 text-xs font-medium text-slate-300 hover:border-sky-500/40 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {user.displayName || 'Sign out'}
                  </span>
                  <span className="sm:hidden">Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign in
                </button>
              )}

              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#223456] bg-[#0b1324] px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5 text-sky-400" />
                Profile
              </button>
            </div>
          </header>

          <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-7">
            {activeTab === 'dashboard' && (
              <DashboardView
                onNavigate={navigateTo}
                onOpenProfile={() => setProfileOpen(true)}
              />
            )}
            {activeTab === 'quests' && <QuestsView />}
            {activeTab === 'training' && (
              <TrainingView
                activeSubTab={trainingSubTab}
                onChangeSubTab={setTrainingSubTab}
              />
            )}
            {activeTab === 'skills' && <SkillsView />}
            {activeTab === 'stats' && <StatsView />}
            {activeTab === 'pomodoro' && <PomodoroView />}
            {activeTab === 'chat' && <CoachChatView />}
            {activeTab === 'settings' && (
              <SettingsView onOpenProfile={() => setProfileOpen(true)} />
            )}
          </main>
        </div>
      </div>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SystemProvider>
        <SystemShell />
      </SystemProvider>
    </AuthProvider>
  );
}
