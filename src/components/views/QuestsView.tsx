import { useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import type { HunterRank, QuestItem } from '../../types/system';
import { formatDays } from '../../utils/format';

export function QuestsView() {
  const { state, incrementQuest, completeQuest, addQuest, deleteQuest } = useSystem();
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [showCreator, setShowCreator] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<QuestItem['category']>('Physical');
  const [rank, setRank] = useState<HunterRank>('E');
  const [target, setTarget] = useState(1);
  const [unit, setUnit] = useState('sessions');
  const [xpReward, setXpReward] = useState(50);

  const filteredQuests = state.quests.filter((q) => {
    if (filter === 'active') return !q.completed;
    if (filter === 'completed') return q.completed;
    return true;
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addQuest({
      title: title.trim(),
      description: description.trim() || 'Custom daily hunter objective.',
      category,
      rank,
      target: Math.max(1, target),
      unit: unit.trim() || 'reps',
      xpReward: Math.max(10, xpReward),
      isDaily: true,
    });
    setTitle('');
    setDescription('');
    setTarget(1);
    setUnit('sessions');
    setXpReward(50);
    setShowCreator(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Daily Quests</h2>
          <p className="text-sm text-slate-400 mt-1">
            Current streak: <span className="font-mono text-sky-400">{formatDays(state.streakDays)}</span> · Complete quests to earn XP and trigger level-ups.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex rounded-lg border border-[#1a2742] bg-[#080d18] p-1">
            {(['all', 'active', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  filter === tab
                    ? 'bg-sky-500/15 text-sky-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowCreator((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Quest
          </button>
        </div>
      </div>

      {showCreator && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-sky-500/30 bg-[#0b1324] p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-100">Create Custom Quest</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs text-slate-300 mb-1.5">Quest Title</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 100 Kettlebell Swings"
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-300 mb-1.5">Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short objective note"
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <label className="block">
              <span className="block text-xs text-slate-300 mb-1.5">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as QuestItem['category'])}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="Physical">Physical</option>
                <option value="Mental">Mental</option>
                <option value="Discipline">Discipline</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-xs text-slate-300 mb-1.5">Rank</span>
              <select
                value={rank}
                onChange={(e) => setRank(e.target.value as HunterRank)}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                {(['E', 'D', 'C', 'B', 'A', 'S'] as HunterRank[]).map((r) => (
                  <option key={r} value={r}>
                    {r}-Rank
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-xs text-slate-300 mb-1.5">Target</span>
              <input
                type="number"
                min={1}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-300 mb-1.5">Unit</span>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="reps / km / min"
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-slate-300 mb-1.5">XP Reward</span>
              <input
                type="number"
                min={10}
                max={300}
                step={5}
                value={xpReward}
                onChange={(e) => setXpReward(Number(e.target.value) || 40)}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreator(false)}
              className="rounded-lg border border-[#223456] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              Register Quest
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredQuests.length === 0 ? (
          <div className="md:col-span-2 rounded-xl border border-[#1a2742] bg-[#0b1220] p-10 text-center text-sm text-slate-400">
            No quests match this filter.
          </div>
        ) : (
          filteredQuests.map((quest) => {
            const pct = Math.min(100, Math.round((quest.progress / quest.target) * 100));
            const step = quest.target >= 20 ? 10 : 1;

            return (
              <article
                key={quest.id}
                className={`rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  quest.completed
                    ? 'border-emerald-500/30 bg-[#0a161c]'
                    : 'border-[#1a2742] bg-[#0b1220]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {quest.category} · {quest.rank}-Rank
                    </span>
                    <span className="font-mono text-sky-400 tabular-nums">
                      +{quest.xpReward} XP
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-slate-100">
                    {quest.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {quest.description}
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-300 mb-1.5">
                      <span>
                        {quest.progress} / {quest.target} {quest.unit}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#142038] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          quest.completed ? 'bg-emerald-400' : 'bg-sky-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {!quest.completed ? (
                        <>
                          <button
                            type="button"
                            onClick={() => incrementQuest(quest.id, step)}
                            className="rounded-lg border border-[#223456] bg-[#0f1a2f] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 transition-colors whitespace-nowrap"
                          >
                            +{step} {quest.unit}
                          </button>
                          <button
                            type="button"
                            onClick={() => completeQuest(quest.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Complete
                          </button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                          <Check className="w-3.5 h-3.5" />
                          Cleared · XP Claimed
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => deleteQuest(quest.id)}
                      aria-label="Delete quest"
                      className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
