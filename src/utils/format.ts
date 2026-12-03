import type { AttributeKey, HunterRank, OutdoorActivityType } from '../types/system';

export function formatDays(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return `${safe} ${safe === 1 ? 'day' : 'days'}`;
}

export function getXpForNextLevel(level: number): number {
  return 200 + (Math.max(1, level) - 1) * 120;
}

export function getRankFromLevel(level: number): {
  rank: HunterRank;
  label: string;
  minLevel: number;
} {
  if (level >= 40) return { rank: 'S', label: 'Shadow Monarch', minLevel: 40 };
  if (level >= 28) return { rank: 'A', label: 'Elite Vanguard', minLevel: 28 };
  if (level >= 18) return { rank: 'B', label: 'High Rank Hunter', minLevel: 18 };
  if (level >= 10) return { rank: 'C', label: 'Strike Specialist', minLevel: 10 };
  if (level >= 5) return { rank: 'D', label: 'Awakened Fighter', minLevel: 5 };
  return { rank: 'E', label: 'Novice Awakened', minLevel: 1 };
}

export function formatPaceMinPerKm(minPerKm: number): string {
  if (!Number.isFinite(minPerKm) || minPerKm <= 0) return '--:-- min/km';
  const totalSeconds = Math.round(minPerKm * 60);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')} min/km`;
}

export function parsePaceInput(raw: string): number {
  const cleaned = raw.trim().replace(/min\/km/i, '').trim();
  if (!cleaned) return 0;
  if (cleaned.includes(':')) {
    const [mStr, sStr] = cleaned.split(':');
    const mins = Number(mStr);
    const secs = Number(sStr);
    if (Number.isFinite(mins) && Number.isFinite(secs) && mins >= 0 && secs >= 0 && secs < 60) {
      return Number((mins + secs / 60).toFixed(2));
    }
    return 0;
  }
  const decimal = Number(cleaned);
  return Number.isFinite(decimal) && decimal > 0 ? Number(decimal.toFixed(2)) : 0;
}

export function calculateOutdoorXp(
  activity: OutdoorActivityType,
  distanceKm: number,
  durationMinutes: number,
  perceivedEffort: number
): number {
  const multiplierByActivity: Record<OutdoorActivityType, number> = {
    running: 14,
    trail: 16,
    swimming: 22,
    hiking: 11,
    cycling: 6,
    walking: 8,
  };
  const distXp = Math.max(0, distanceKm) * multiplierByActivity[activity];
  const timeXp = Math.max(0, durationMinutes) * 1.2;
  const effortMultiplier = 0.8 + Math.min(10, Math.max(1, perceivedEffort)) * 0.05;
  return Math.max(25, Math.round((distXp + timeXp) * effortMultiplier));
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export const ATTRIBUTE_META: Record<
  AttributeKey,
  { label: string; code: string; description: string }
> = {
  strength: {
    label: 'Strength',
    code: 'STR',
    description: 'Raw muscular force, heavy compound lifts, and physical power output.',
  },
  agility: {
    label: 'Agility',
    code: 'AGI',
    description: 'Running speed, cadence, balance, and explosive movement efficiency.',
  },
  endurance: {
    label: 'Endurance',
    code: 'END',
    description: 'Aerobic capacity, stamina under load, and long-distance recovery.',
  },
  intelligence: {
    label: 'Intelligence',
    code: 'INT',
    description: 'Deep work clarity, tactical planning, and skill acquisition speed.',
  },
  discipline: {
    label: 'Discipline',
    code: 'DIS',
    description: 'Daily quest consistency, streak retention, and habit execution.',
  },
  willpower: {
    label: 'Willpower',
    code: 'WIL',
    description: 'Mental resilience during high-effort sets and long focus blocks.',
  },
};

export const ACTIVITY_LABELS: Record<OutdoorActivityType, string> = {
  running: 'Running',
  cycling: 'Cycling',
  hiking: 'Hiking',
  walking: 'Walking',
  swimming: 'Swimming',
  trail: 'Trail Run',
};
