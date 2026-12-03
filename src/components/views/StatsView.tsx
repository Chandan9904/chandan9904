import { useSystem } from '../../context/SystemContext';
import type { AttributeKey, HunterRank } from '../../types/system';
import {
  ATTRIBUTE_META,
  formatDays,
  getRankFromLevel,
  getXpForNextLevel,
} from '../../utils/format';

const AXES: AttributeKey[] = [
  'strength',
  'agility',
  'endurance',
  'intelligence',
  'discipline',
  'willpower',
];

const RANK_LADDER: { rank: HunterRank; title: string; minLevel: number }[] = [
  { rank: 'E', title: 'Novice Awakened', minLevel: 1 },
  { rank: 'D', title: 'Awakened Fighter', minLevel: 5 },
  { rank: 'C', title: 'Strike Specialist', minLevel: 10 },
  { rank: 'B', title: 'High Rank Hunter', minLevel: 18 },
  { rank: 'A', title: 'Elite Vanguard', minLevel: 28 },
  { rank: 'S', title: 'Shadow Monarch', minLevel: 40 },
];

export function StatsView() {
  const { state } = useSystem();
  const rankInfo = getRankFromLevel(state.level);
  const nextXp = getXpForNextLevel(state.level);

  const totalOutdoorKm = state.outdoorSessions.reduce((acc, s) => acc + s.distanceKm, 0);
  const totalAttributes = Object.values(state.attributes).reduce((a, b) => a + b, 0);
  const maxStat = Math.max(20, ...Object.values(state.attributes));

  // Build 6-axis radar polygon coordinates
  const cx = 140;
  const cy = 140;
  const radius = 92;

  const getPoint = (index: number, ratio: number) => {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const dataPolygon = AXES.map((key, idx) => {
    const ratio = Math.min(1, state.attributes[key] / maxStat);
    const pt = getPoint(idx, ratio);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-100">Hunter Statistics</h2>
        <p className="text-sm text-slate-400 mt-1">
          Attribute distribution, cumulative XP, and Hunter rank progression for {state.profile.name}.
        </p>
      </div>

      {/* Lifetime KPI Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <span className="text-xs text-slate-400">Cumulative XP</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-sky-400 tabular-nums">
            {state.totalXpEarned.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {nextXp - state.xp} XP to Lv. {state.level + 1}
          </p>
        </div>

        <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <span className="text-xs text-slate-400">Active Streak</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {formatDays(state.streakDays)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Total stat power: <span className="font-mono">{totalAttributes}</span>
          </p>
        </div>

        <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <span className="text-xs text-slate-400">Training Volume</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {state.gymLogs.length + state.outdoorSessions.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {totalOutdoorKm.toFixed(1)} km outdoors
          </p>
        </div>

        <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <span className="text-xs text-slate-400">Deep Focus</span>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
            {state.totalFocusMinutes} min
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {state.focusSessionsCompleted} completed blocks
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 6-Axis Attribute Radar Chart */}
        <section className="xl:col-span-6 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
          <h3 className="text-base font-semibold text-slate-100">Attribute Balance</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Visual profile across all six Hunter attributes.
          </p>

          <div className="mt-4 flex flex-col sm:flex-row items-center gap-6">
            <svg
              viewBox="0 0 280 280"
              className="w-64 h-64 shrink-0"
              role="img"
              aria-label="Six-axis attribute radar chart"
            >
              {[0.25, 0.5, 0.75, 1].map((ring) => {
                const pts = AXES.map((_, idx) => {
                  const p = getPoint(idx, ring);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                }).join(' ');
                return (
                  <polygon
                    key={ring}
                    points={pts}
                    fill="none"
                    stroke="#1c2c4a"
                    strokeWidth="1"
                  />
                );
              })}

              {AXES.map((key, idx) => {
                const outer = getPoint(idx, 1);
                const labelPt = getPoint(idx, 1.24);
                return (
                  <g key={key}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={outer.x}
                      y2={outer.y}
                      stroke="#1c2c4a"
                      strokeWidth="1"
                    />
                    <text
                      x={labelPt.x}
                      y={labelPt.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {ATTRIBUTE_META[key].code}
                    </text>
                  </g>
                );
              })}

              <polygon
                points={dataPolygon}
                fill="rgba(56, 189, 248, 0.2)"
                stroke="#38bdf8"
                strokeWidth="2"
              />

              {AXES.map((key, idx) => {
                const ratio = Math.min(1, state.attributes[key] / maxStat);
                const pt = getPoint(idx, ratio);
                return <circle key={key} cx={pt.x} cy={pt.y} r="3.5" fill="#38bdf8" />;
              })}
            </svg>

            <div className="w-full space-y-2.5">
              {AXES.map((key) => (
                <div key={key} className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">{ATTRIBUTE_META[key].label}</span>
                  <span className="font-mono font-semibold text-sky-400 tabular-nums">
                    {state.attributes[key]}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Hunter Rank Ladder */}
        <section className="xl:col-span-6 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
          <h3 className="text-base font-semibold text-slate-100">Hunter Rank Progression</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Current classification: <span className="text-sky-400 font-medium">{rankInfo.rank}-Rank {rankInfo.label}</span>
          </p>

          <ul className="mt-4 divide-y divide-[#142038]">
            {RANK_LADDER.map((tier) => {
              const reached = state.level >= tier.minLevel;
              const isCurrent = rankInfo.rank === tier.rank;
              return (
                <li
                  key={tier.rank}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-sm font-semibold w-8 ${
                        isCurrent
                          ? 'text-sky-400'
                          : reached
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {tier.rank}
                    </span>
                    <span
                      className={`text-sm ${
                        isCurrent
                          ? 'font-semibold text-slate-100'
                          : reached
                            ? 'text-slate-300'
                            : 'text-slate-500'
                      }`}
                    >
                      {tier.title}
                    </span>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {isCurrent ? 'Current' : `Lv. ${tier.minLevel}+`}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
