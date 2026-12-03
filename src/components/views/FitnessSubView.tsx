import { useRef, useState, type FormEvent } from 'react';
import { Check, Dumbbell, Sparkles, Trash2 } from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import type { GymWorkoutLog } from '../../types/system';
import {
  ATTRIBUTE_META,
  formatShortDate,
  getRankFromLevel,
} from '../../utils/format';
import { requestFitnessCoach } from '../../utils/localCoach';

type CoachFocus = 'auto' | 'strength' | 'conditioning' | 'endurance' | 'mobility';

export function FitnessSubView() {
  const {
    state,
    setLatestCoachPlan,
    addGymLog,
    deleteGymLog,
    awardXp,
    addToast,
  } = useSystem();

  const [coachPrompt, setCoachPrompt] = useState('');
  const [coachFocus, setCoachFocus] = useState<CoachFocus>('auto');
  const [isGenerating, setIsGenerating] = useState(false);

  // Gym & cardio log form
  const [workoutSummary, setWorkoutSummary] = useState('');
  const [workoutCategory, setWorkoutCategory] = useState<GymWorkoutLog['category']>('Strength');
  const [workoutMinutes, setWorkoutMinutes] = useState(40);

  const sessionCardRef = useRef<HTMLElement | null>(null);

  const rankInfo = getRankFromLevel(state.level);
  const currentPlan = state.latestCoachPlan;

  const handleGenerateWorkout = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setIsGenerating(true);

    const plan = await requestFitnessCoach({
      level: state.level,
      rank: rankInfo.rank,
      attributes: state.attributes,
      profile: state.profile,
      prompt: coachPrompt,
      focusOverride: coachFocus,
    });

    setLatestCoachPlan(plan);
    setIsGenerating(false);

    addToast(
      `[SYSTEM] Personalized workout generated`,
      `${plan.title} ready (${plan.estimatedMinutes} min · +${plan.xpReward} XP).`,
      'success'
    );

    window.setTimeout(() => {
      sessionCardRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 80);
  };

  const handleCompletePersonalizedPlan = () => {
    if (!currentPlan) return;
    addGymLog(
      `${currentPlan.title}`,
      currentPlan.focusStat === 'strength'
        ? 'Strength'
        : currentPlan.focusStat === 'willpower'
          ? 'Mobility'
          : 'Cardio',
      currentPlan.estimatedMinutes
    );
    const bonusXp = Math.max(0, currentPlan.xpReward - 50);
    if (bonusXp > 0) {
      awardXp(bonusXp, `Personalized session bonus (+${bonusXp} XP)`);
    }
  };

  const handleLogGymWorkout = (e: FormEvent) => {
    e.preventDefault();
    if (!workoutSummary.trim()) return;
    addGymLog(workoutSummary, workoutCategory, workoutMinutes);
    setWorkoutSummary('');
    setWorkoutMinutes(40);
  };

  return (
    <div className="space-y-6">
      {/* Fitness Coach Section */}
      <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Fitness Coach</h2>
            <p className="text-xs text-slate-400 mt-1">
              Reads your Level ({state.level}), Rank ({rankInfo.rank}), attributes, and profile ({state.profile.equipment}) to build your next session.
            </p>
          </div>
          {currentPlan?.isOffline && (
            <span className="inline-flex items-center self-start sm:self-auto rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300 whitespace-nowrap shrink-0">
              Offline Coach Mode
            </span>
          )}
        </div>

        <form onSubmit={handleGenerateWorkout} className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'auto', label: 'Auto (Weakest Stat)' },
                { id: 'strength', label: 'Strength' },
                { id: 'conditioning', label: 'Conditioning' },
                { id: 'endurance', label: 'Endurance' },
                { id: 'mobility', label: 'Mobility' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCoachFocus(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap ${
                  coachFocus === opt.id
                    ? 'border-sky-400/60 bg-sky-500/15 text-sky-300'
                    : 'border-[#1e2d4a] bg-[#070c17] text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={coachPrompt}
              onChange={(e) => setCoachPrompt(e.target.value)}
              placeholder="Optional focus (e.g., upper body push, knee-friendly conditioning)..."
              className="min-w-0 flex-1 rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {isGenerating ? 'Generating...' : 'Generate my workout'}
            </button>
          </div>
        </form>

        {isGenerating && (
          <div className="rounded-lg border border-sky-500/25 bg-[#070e1d] px-4 py-3 font-mono text-xs text-sky-300">
            [SYSTEM] Analyzing player status...
          </div>
        )}
      </section>

      {/* Personalized Session Card (scroll target) */}
      <section
        ref={sessionCardRef}
        className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#16223a] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>Personalized Session</span>
              {currentPlan && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-sky-400">
                    {currentPlan.difficultyRank}-Rank · {currentPlan.estimatedMinutes} min · Focus:{' '}
                    {ATTRIBUTE_META[currentPlan.focusStat].label}
                  </span>
                </>
              )}
              {currentPlan?.isOffline && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-sky-300 font-medium">Offline Coach Mode</span>
                </>
              )}
            </div>
            <h3 className="mt-1.5 text-lg font-semibold text-slate-100">
              {currentPlan ? currentPlan.title : 'No Personalized Session Generated Yet'}
            </h3>
            {currentPlan && (
              <p className="mt-1 text-xs text-slate-400">{currentPlan.summary}</p>
            )}
          </div>

          {currentPlan && (
            <button
              type="button"
              onClick={handleCompletePersonalizedPlan}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 self-start"
            >
              <Check className="w-4 h-4" />
              Complete session · +{currentPlan.xpReward} XP
            </button>
          )}
        </div>

        {!currentPlan ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-slate-400">
              Click <span className="text-slate-200 font-medium">Generate my workout</span> above to create a plan tailored to your current level, stats, and equipment.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            <div className="rounded-lg border border-[#16223a] bg-[#070c17] p-4">
              <p className="text-xs font-medium text-sky-400 mb-1">System Coach Guidance</p>
              <p className="text-sm text-slate-300 leading-relaxed">{currentPlan.coachAdvice}</p>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                Warm-Up
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc list-inside">
                {currentPlan.warmup.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Main Protocol
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#16223a] text-xs text-slate-400">
                      <th className="pb-2.5 pr-4 font-medium">Exercise</th>
                      <th className="pb-2.5 px-3 font-medium whitespace-nowrap">Sets</th>
                      <th className="pb-2.5 px-3 font-medium whitespace-nowrap">Target</th>
                      <th className="pb-2.5 px-3 font-medium whitespace-nowrap">Rest</th>
                      <th className="pb-2.5 pl-3 font-medium">Form Cue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#131f35] text-sm">
                    {currentPlan.exercises.map((ex, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="py-3 pr-4 font-medium text-slate-100">{ex.name}</td>
                        <td className="py-3 px-3 font-mono tabular-nums text-sky-300 whitespace-nowrap">
                          {ex.sets}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-200 whitespace-nowrap">
                          {ex.reps}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                          {ex.rest}
                        </td>
                        <td className="py-3 pl-3 text-xs text-slate-400 leading-relaxed">
                          {ex.cue}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                Cooldown
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-300 list-disc list-inside">
                {currentPlan.cooldown.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>

      {/* Gym & Cardio Log */}
      <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-100">Gym &amp; cardio log</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Record any strength, cardio, HIIT, or mobility workout locally to claim XP immediately.
          </p>
        </div>

        <form
          onSubmit={handleLogGymWorkout}
          className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end"
        >
          <label className="block lg:col-span-5">
            <span className="block text-xs text-slate-300 mb-1.5">Workout summary</span>
            <input
              type="text"
              required
              value={workoutSummary}
              onChange={(e) => setWorkoutSummary(e.target.value)}
              placeholder="e.g., Push day, 30 min run"
              className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </label>

          <label className="block lg:col-span-2">
            <span className="block text-xs text-slate-300 mb-1.5">Category</span>
            <select
              value={workoutCategory}
              onChange={(e) =>
                setWorkoutCategory(e.target.value as GymWorkoutLog['category'])
              }
              className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2.5 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
            >
              <option value="Strength">Strength</option>
              <option value="Cardio">Cardio</option>
              <option value="HIIT">HIIT</option>
              <option value="Mobility">Mobility</option>
            </select>
          </label>

          <label className="block lg:col-span-2">
            <span className="block text-xs text-slate-300 mb-1.5">Duration (min)</span>
            <input
              type="number"
              min={5}
              max={300}
              value={workoutMinutes}
              onChange={(e) => setWorkoutMinutes(Number(e.target.value) || 30)}
              className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2.5 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </label>

          <div className="lg:col-span-3 flex lg:justify-end">
            <button
              type="submit"
              className="w-full lg:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Dumbbell className="w-4 h-4 shrink-0" />
              Complete workout · +50 XP
            </button>
          </div>
        </form>

        <div className="border-t border-[#16223a] pt-4">
          {state.gymLogs.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              No workouts logged yet. Complete your first session above.
            </p>
          ) : (
            <ul className="divide-y divide-[#142038]">
              {state.gymLogs.map((log) => (
                <li
                  key={log.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">
                      {log.summary}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                      {log.category} · {log.durationMinutes} min · {formatShortDate(log.loggedAt)} ·{' '}
                      <span className="text-sky-400">+{log.xpAwarded} XP</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteGymLog(log.id)}
                    aria-label="Delete workout log"
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
