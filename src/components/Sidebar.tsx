import {
  BarChart3,
  Dumbbell,
  LayoutDashboard,
  MessageSquare,
  ScrollText,
  Settings,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import type { TabId } from '../types/system';
import { getRankFromLevel, getXpForNextLevel } from '../utils/format';

interface SidebarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'quests', label: 'Quests', icon: ScrollText },
  { id: 'training', label: 'Training', icon: Dumbbell },
  { id: 'skills', label: 'Skills', icon: Sparkles },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'pomodoro', label: 'Pomodoro', icon: Timer },
  { id: 'chat', label: 'System Chat', icon: MessageSquare },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { state } = useSystem();
  const rankInfo = getRankFromLevel(state.level);
  const nextXp = getXpForNextLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.xp / nextXp) * 100));

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#080d18] border-r border-[#16223a]">
      <div>
        <div className="flex items-center justify-between px-6 h-16 border-b border-[#16223a]">
          <a
            href="#/dashboard"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('dashboard');
              onCloseMobile();
            }}
            className="font-display text-lg font-bold tracking-wider text-sky-400 whitespace-nowrap shrink-0"
          >
            SYSTEM 9904
          </a>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="px-3 py-5 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            const showPointCount = id === 'skills' && state.availablePoints > 0;

            return (
              <a
                key={id}
                href={`#/${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onSelectTab(id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sky-500/12 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:bg-[#0e172a] hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-sky-400' : 'text-slate-500'}`} />
                  {label}
                </span>
                {showPointCount && (
                  <span className="font-mono text-xs tabular-nums text-sky-400">
                    +{state.availablePoints}
                  </span>
                )}
              </a>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-[#16223a]">
        <div className="rounded-lg border border-[#1a2944] bg-[#0b1324] p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-slate-100 truncate">
              {state.profile.name}
            </span>
            <span className="font-mono text-xs text-sky-400 shrink-0 tabular-nums">
              {rankInfo.rank}-Rank
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
            <span>Lv. {state.level}</span>
            <span>
              {state.xp} / {nextXp} XP
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#131f38] overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-300"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-30">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
}
