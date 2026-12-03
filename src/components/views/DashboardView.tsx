import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import type { TabId, TrainingSubTab } from '../../types/system';
import {
  ATTRIBUTE_META,
  formatClock,
  formatDays,
  getRankFromLevel,
  getXpForNextLevel,
} from '../../utils/format';

interface DashboardViewProps {
  onNavigate: (tab: TabId, trainingSubTab?: TrainingSubTab) => void;
  onOpenProfile: () => void;
}

export function DashboardView({ onNavigate, onOpenProfile }: DashboardViewProps) {
  const {
    state,
    dismissProfileBanner,
    addTask,
    toggleTask,
    deleteTask,
    setActiveFocusTask,
    pomodoroMode,
    pomodoroSecondsLeft,
    pomodoroRunning,
    togglePomodoroRunning,
    resetPomodoro,
  } = useSystem();

  const [objectiveExpanded, setObjectiveExpanded] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [analyzingStatus, setAnalyzingStatus] = useState(false);
  const [analysisNote, setAnalysisNote] = useState<string | null>(null);

  const rankInfo = getRankFromLevel(state.level);
  const nextXp = getXpForNextLevel(state.level);
  const xpPercent = Math.min(100, Math.round((state.xp / nextXp) * 100));
  const completedQuests = state.quests.filter((q) => q.completed).length;
  const completedTasks = state.tasks.filter((t) => t.completed).length;
  const activeTask =
    state.tasks.find((t) => t.id === state.activeFocusTaskId) ||
    state.tasks.find((t) => !t.completed) ||
    null;

  const weakestAttr = (Object.keys(state.attributes) as (keyof typeof state.attributes)[]).reduce(
    (low, key) => (state.attributes[key] < state.attributes[low] ? key : low)
  );

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addTask(newTaskTitle);
    setNewTaskTitle('');
  };

  const runSystemAnalysis = () => {
    setAnalyzingStatus(true);
    window.setTimeout(() => {
      const remaining = state.quests.length - completedQuests;
      setAnalysisNote(
        `Player ${state.profile.name} (${rankInfo.rank}-Rank · Lv. ${state.level}) has ${remaining} active ${
          remaining === 1 ? 'quest' : 'quests'
        } remaining today. Lowest attribute is ${ATTRIBUTE_META[weakestAttr].label} (${
          state.attributes[weakestAttr]
        }). Recommended next step: generate a session in Training -> Fitness or allocate ${
          state.availablePoints
        } available attribute ${state.availablePoints === 1 ? 'point' : 'points'} in Skills.`
      );
      setAnalyzingStatus(false);
    }, 550);
  };

  return (
    <div className="space-y-6">
      {/* Non-blocking profile prompt banner */}
      {!state.profile.isConfigured && !state.profileBannerDismissed && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-sky-500/30 bg-[#0b1628] px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-100">
              Complete your Player Profile for tailored workouts
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Set your goal, equipment, and experience level anytime — or jump straight into your Dashboard.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenProfile}
              className="rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Open Profile
            </button>
            <button
              type="button"
              onClick={dismissProfileBanner}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
              aria-label="Dismiss profile banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Status Overview Strip */}
      <section
        aria-label="Player status overview"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-400">Player Level</span>
            <span className="font-mono text-xs text-sky-400">{rankInfo.rank}-Rank</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
              Lv. {state.level}
            </span>
            <span className="text-xs text-slate-400 truncate">{rankInfo.label}</span>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-xs font-mono text-slate-400 tabular-nums mb-1.5">
              <span>{state.xp} XP</span>
              <span>{nextXp} XP</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#142038] overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <span className="text-xs font-medium text-slate-400">Active Streak</span>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {formatDays(state.streakDays)}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Maintain daily quests to protect your streak.
          </p>
        </div>

        <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <span className="text-xs font-medium text-slate-400">Daily Quests</span>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {completedQuests} / {state.quests.length}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('quests')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors"
          >
            Open Quests
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <span className="text-xs font-medium text-slate-400">Attribute Points</span>
          <div className="mt-2 font-mono text-2xl font-semibold text-sky-400 tabular-nums">
            {state.availablePoints}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('skills')}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors"
          >
            Allocate in Skills
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Main 2-column Dashboard grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Active Objective (inline expandable, zero overlap!) + Focus Mode + System Analysis */}
        <div className="xl:col-span-7 space-y-6">
          {/* Active Objective Card */}
          <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>Active Objective</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-sky-400">+75 XP Potential</span>
                </div>
                <h2 className="mt-1.5 text-xl font-semibold text-slate-100">
                  Complete Today’s Conditioning &amp; Strength Protocol
                </h2>
                <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                  Review or generate your tailored routine in{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('training', 'fitness')}
                    className="text-sky-400 hover:text-sky-300 underline underline-offset-4 font-medium"
                  >
                    Training -&gt; Fitness
                  </button>{' '}
                  and log completion to build momentum.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setObjectiveExpanded((prev) => !prev)}
                aria-expanded={objectiveExpanded}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#223456] bg-[#0f1a2f] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 self-start"
              >
                {objectiveExpanded ? 'Hide Details' : 'View Details'}
                {objectiveExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Inline expandable detail section — stays in normal document flow so it NEVER overlaps cards below */}
            {objectiveExpanded && (
              <div className="mt-5 pt-5 border-t border-[#182640] space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div className="rounded-lg bg-[#080e1a] border border-[#16223a] p-3.5">
                    <span className="text-xs text-slate-400">Primary Target</span>
                    <p className="mt-1 font-medium text-slate-100">{state.profile.goal}</p>
                  </div>
                  <div className="rounded-lg bg-[#080e1a] border border-[#16223a] p-3.5">
                    <span className="text-xs text-slate-400">Priority Stat</span>
                    <p className="mt-1 font-medium text-sky-300">
                      {ATTRIBUTE_META[weakestAttr].label} ({state.attributes[weakestAttr]})
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#080e1a] border border-[#16223a] p-3.5">
                    <span className="text-xs text-slate-400">Equipment Profile</span>
                    <p className="mt-1 font-medium text-slate-100">{state.profile.equipment}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-xs text-slate-400">
                    Log either a guided workout in Training -&gt; Fitness or an outdoor run in Training -&gt; Outdoor sports.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('training', 'fitness')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
                    >
                      Go to Training -&gt; Fitness
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('training', 'outdoor')}
                      className="rounded-lg border border-[#223456] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0"
                    >
                      Outdoor Sports
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Focus Mode / Pomodoro Card */}
          <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>Focus Mode</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {pomodoroMode === 'focus'
                      ? 'Deep Work'
                      : pomodoroMode === 'shortBreak'
                        ? 'Short Break'
                        : 'Long Break'}
                  </span>
                </div>
                <div className="mt-2 font-mono text-4xl font-semibold tracking-tight text-slate-100 tabular-nums">
                  {formatClock(pomodoroSecondsLeft)}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {activeTask ? (
                    <>
                      Active task:{' '}
                      <span className="text-slate-200 font-medium">{activeTask.title}</span>
                    </>
                  ) : (
                    'Select or add a task in your To-do list to focus on.'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={togglePomodoroRunning}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
                >
                  {pomodoroRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      Start Focus
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetPomodoro}
                  className="rounded-lg border border-[#223456] p-2.5 text-slate-300 hover:bg-slate-800/80 hover:text-slate-100 transition-colors"
                  aria-label="Reset focus timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('pomodoro')}
                  className="rounded-lg border border-[#223456] px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0"
                >
                  Open Pomodoro
                </button>
              </div>
            </div>
          </section>

          {/* System Status Analysis Panel */}
          <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">System Status Brief</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Local readiness assessment from your current stats and quests.
                </p>
              </div>
              <button
                type="button"
                onClick={runSystemAnalysis}
                disabled={analyzingStatus}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#223456] bg-[#0f1a2f] px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${analyzingStatus ? 'animate-spin' : ''}`} />
                Analyze Status
              </button>
            </div>

            <div className="mt-4 rounded-lg border border-[#16223a] bg-[#070c17] px-4 py-3.5 text-sm leading-relaxed">
              {analyzingStatus ? (
                <p className="font-mono text-xs text-sky-400">
                  [SYSTEM] Analyzing player status...
                </p>
              ) : (
                <p className="text-slate-300">
                  {analysisNote ||
                    `[SYSTEM] Player ${state.profile.name} is operating at Level ${state.level} (${rankInfo.rank}-Rank) with a ${formatDays(
                      state.streakDays
                    )} streak. Check Training -> Fitness to generate a tailored workout or allocate your remaining points in Skills.`}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Unified To-Do List (synced with Pomodoro -> Focus tasks) */}
        <section className="xl:col-span-5 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">To-Do List</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Synced with Pomodoro -&gt; Focus tasks · {completedTasks}/{state.tasks.length} done
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pomodoro')}
              className="text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap shrink-0"
            >
              Focus View
            </button>
          </div>

          <form onSubmit={handleAddTask} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a task (syncs to Pomodoro)..."
              className="min-w-0 flex-1 rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>

          <ul className="mt-4 divide-y divide-[#152138]">
            {state.tasks.length === 0 ? (
              <li className="py-8 text-center text-sm text-slate-500">
                No tasks yet. Add your first mission above.
              </li>
            ) : (
              state.tasks.map((task) => {
                const isFocused = state.activeFocusTaskId === task.id;
                return (
                  <li
                    key={task.id}
                    className="flex items-start justify-between gap-3 py-3 group"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        aria-label={task.completed ? 'Mark task incomplete' : 'Complete task'}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          task.completed
                            ? 'border-sky-400 bg-sky-500/20 text-sky-300'
                            : 'border-[#293d63] bg-[#070c17] hover:border-sky-400'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm leading-snug ${
                            task.completed ? 'line-through text-slate-500' : 'text-slate-200'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          {isFocused && <span className="text-sky-400 font-medium">Active focus</span>}
                          {!task.xpAwarded && !task.completed && (
                            <span className="font-mono">+15 XP</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => setActiveFocusTask(isFocused ? null : task.id)}
                          title={isFocused ? 'Unpin active focus task' : 'Set as active focus task'}
                          className={`rounded p-1.5 transition-colors ${
                            isFocused
                              ? 'text-sky-400 bg-sky-500/10'
                              : 'text-slate-500 hover:bg-slate-800 hover:text-slate-200'
                          }`}
                        >
                          <Target className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        aria-label="Delete task"
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
