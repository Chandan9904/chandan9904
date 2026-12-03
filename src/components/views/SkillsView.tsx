import { Lock, Plus, ShieldCheck } from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import type { AttributeKey } from '../../types/system';
import { ATTRIBUTE_META } from '../../utils/format';

const ATTRIBUTE_ORDER: AttributeKey[] = [
  'strength',
  'agility',
  'endurance',
  'intelligence',
  'discipline',
  'willpower',
];

const PASSIVE_SKILLS: {
  id: string;
  name: string;
  requirementAttr: AttributeKey;
  requirementValue: number;
  effect: string;
}[] = [
  {
    id: 'iron-frame',
    name: 'Iron Frame',
    requirementAttr: 'strength',
    requirementValue: 14,
    effect: 'Enhanced compound lift readiness and core stability.',
  },
  {
    id: 'shadow-stride',
    name: 'Shadow Stride',
    requirementAttr: 'agility',
    requirementValue: 13,
    effect: 'Improved running cadence and quicker tempo recovery.',
  },
  {
    id: 'relentless-engine',
    name: 'Relentless Engine',
    requirementAttr: 'endurance',
    requirementValue: 13,
    effect: 'Sustained aerobic output across long outdoor sessions.',
  },
  {
    id: 'tactical-clarity',
    name: 'Tactical Clarity',
    requirementAttr: 'intelligence',
    requirementValue: 15,
    effect: 'Sharper deep-work focus blocks and priority selection.',
  },
  {
    id: 'unbroken-habit',
    name: 'Unbroken Habit',
    requirementAttr: 'discipline',
    requirementValue: 14,
    effect: 'Reinforced daily quest consistency and streak retention.',
  },
  {
    id: 'indomitable-focus',
    name: 'Indomitable Focus',
    requirementAttr: 'willpower',
    requirementValue: 14,
    effect: 'Steady composure through high-effort final sets.',
  },
];

export function SkillsView() {
  const { state, spendAttributePoint, addToast } = useSystem();
  const maxStatBar = Math.max(25, ...Object.values(state.attributes)) + 4;

  const handleAllocate = (attr: AttributeKey) => {
    if (state.availablePoints <= 0) return;
    spendAttributePoint(attr);
    addToast(
      `[SYSTEM] ${ATTRIBUTE_META[attr].label} increased`,
      `${ATTRIBUTE_META[attr].label} is now ${state.attributes[attr] + 1}.`,
      'system'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Attribute Point Explanation */}
      <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-100">
              Skills &amp; Attribute Allocation
            </h2>
            <p className="text-sm text-slate-400 mt-1 leading-relaxed">
              Spend available attribute points to permanently strengthen your Hunter profile.
              You earn <span className="text-sky-400 font-medium">+3 attribute points every time you level up</span> by completing quests, gym workouts, outdoor sessions, and Pomodoro focus blocks.
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/30 bg-[#081224] px-5 py-3.5 text-left sm:text-right shrink-0">
            <span className="block text-xs text-slate-400">Available Points</span>
            <span className="font-mono text-3xl font-semibold text-sky-400 tabular-nums">
              {state.availablePoints}
            </span>
          </div>
        </div>
      </section>

      {/* 6 Core Attributes with + Buttons */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ATTRIBUTE_ORDER.map((attr) => {
          const meta = ATTRIBUTE_META[attr];
          const value = state.attributes[attr];
          const pct = Math.min(100, Math.round((value / maxStatBar) * 100));
          const canSpend = state.availablePoints > 0;

          return (
            <div
              key={attr}
              className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-sky-400">{meta.code}</span>
                    <h3 className="text-base font-semibold text-slate-100">{meta.label}</h3>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                    {meta.description}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                    {value}
                  </span>
                  <button
                    type="button"
                    disabled={!canSpend}
                    onClick={() => handleAllocate(attr)}
                    aria-label={`Increase ${meta.label} by 1`}
                    title={
                      canSpend
                        ? `Spend 1 point on ${meta.label}`
                        : 'Level up to earn more attribute points'
                    }
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${
                      canSpend
                        ? 'border-sky-400/60 bg-sky-500 text-slate-950 hover:bg-sky-400'
                        : 'border-[#1e2d4a] bg-[#080d18] text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>

              <div>
                <div className="h-1.5 w-full rounded-full bg-[#131f38] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Passive System Skills */}
      <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-100">Passive System Skills</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Automatically unlock as your allocated attributes cross milestone thresholds.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {PASSIVE_SKILLS.map((skill) => {
            const currentVal = state.attributes[skill.requirementAttr];
            const unlocked = currentVal >= skill.requirementValue;
            const reqLabel = ATTRIBUTE_META[skill.requirementAttr].label;

            return (
              <div
                key={skill.id}
                className={`rounded-lg border p-4 ${
                  unlocked
                    ? 'border-sky-500/35 bg-[#0a1628]'
                    : 'border-[#16223a] bg-[#070c17]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100">{skill.name}</span>
                  {unlocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 whitespace-nowrap">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500 whitespace-nowrap">
                      <Lock className="w-3.5 h-3.5" />
                      {reqLabel} {skill.requirementValue}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">{skill.effect}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
