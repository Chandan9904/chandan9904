import { useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
} from 'lucide-react';
import { useSystem, type PomodoroMode } from '../../context/SystemContext';
import { formatClock } from '../../utils/format';

export function PomodoroView() {
  const {
    state,
    addTask,
    toggleTask,
    deleteTask,
    setActiveFocusTask,
    pomodoroMode,
    pomodoroSecondsLeft,
    pomodoroRunning,
    setPomodoroMode,
    togglePomodoroRunning,
    resetPomodoro,
    completePomodoroNow,
  } = useSystem();

  const [newTask, setNewTask] = useState('');

  const totalSecondsForMode =
    pomodoroMode === 'focus'
      ? state.settings.focusMinutes * 60
      : pomodoroMode === 'shortBreak'
        ? state.settings.shortBreakMinutes * 60
        : state.settings.longBreakMinutes * 60;

  const progressPct = Math.min(
    100,
    Math.max(
      0,
      Math.round(((totalSecondsForMode - pomodoroSecondsLeft) / Math.max(1, totalSecondsForMode)) * 100)
    )
  );

  const activeTask =
    state.tasks.find((t) => t.id === state.activeFocusTaskId) ||
    state.tasks.find((t) => !t.completed) ||
    null;

  const handleAddFocusTask = (e: FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    addTask(newTask);
    setNewTask('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Timer Card */}
      <section className="xl:col-span-6 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-100">Pomodoro Focus</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Each completed focus block awards +30 XP and builds Intelligence &amp; Willpower.
            </p>
          </div>
          <span className="font-mono text-xs text-sky-400 tabular-nums whitespace-nowrap">
            {state.focusSessionsCompleted} blocks · {state.totalFocusMinutes} min
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-[#1a2742] bg-[#080d18] p-1 w-full">
          {(
            [
              { id: 'focus', label: `Focus (${state.settings.focusMinutes}m)` },
              { id: 'shortBreak', label: `Short Break (${state.settings.shortBreakMinutes}m)` },
              { id: 'longBreak', label: `Long Break (${state.settings.longBreakMinutes}m)` },
            ] as { id: PomodoroMode; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setPomodoroMode(m.id)}
              className={`flex-1 rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                pomodoroMode === m.id
                  ? 'bg-sky-500/15 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-[#16223a] bg-[#070c17] px-6 py-10 text-center space-y-4">
          <div className="font-mono text-6xl sm:text-7xl font-semibold tracking-tight text-slate-100 tabular-nums">
            {formatClock(pomodoroSecondsLeft)}
          </div>

          <div className="max-w-xs mx-auto h-1.5 rounded-full bg-[#131f38] overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <p className="text-xs text-slate-400">
            {activeTask ? (
              <>
                Current focus target:{' '}
                <span className="text-slate-200 font-medium">{activeTask.title}</span>
              </>
            ) : (
              'Select a task from Focus tasks to lock in your objective.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={togglePomodoroRunning}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap"
          >
            {pomodoroRunning ? (
              <>
                <Pause className="w-4 h-4" />
                Pause Timer
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Start Timer
              </>
            )}
          </button>

          <button
            type="button"
            onClick={resetPomodoro}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#223456] px-4 py-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800/70 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>

          <button
            type="button"
            onClick={completePomodoroNow}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4" />
            {pomodoroMode === 'focus' ? 'Finish Block · +30 XP' : 'Skip Break'}
          </button>
        </div>
      </section>

      {/* Unified Focus Tasks (directly synced with Dashboard To-Do list) */}
      <section className="xl:col-span-6 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
        <div>
          <h3 className="text-base font-semibold text-slate-100">Focus tasks</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Unified with Dashboard -&gt; To-Do List. Updates stay synced automatically across both views.
          </p>
        </div>

        <form onSubmit={handleAddFocusTask} className="mt-4 flex gap-2">
          <input
            type="text"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Add a focus task..."
            className="min-w-0 flex-1 rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </form>

        <ul className="mt-4 divide-y divide-[#152138]">
          {state.tasks.length === 0 ? (
            <li className="py-10 text-center text-sm text-slate-500">
              No focus tasks yet. Add one above or from your Dashboard.
            </li>
          ) : (
            state.tasks.map((task) => {
              const isFocused = state.activeFocusTaskId === task.id;
              return (
                <li
                  key={task.id}
                  className="py-3 flex items-start justify-between gap-3"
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
                        {isFocused && <span className="text-sky-400 font-medium">Pinned for timer</span>}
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
                        title={isFocused ? 'Unpin active focus task' : 'Pin as active focus task'}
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
                      aria-label="Delete focus task"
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
  );
}
