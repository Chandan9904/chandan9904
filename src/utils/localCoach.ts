import type {
  AttributeKey,
  CoachExercise,
  CoachSessionPlan,
  HunterRank,
  PlayerAttributes,
  PlayerProfile,
} from '../types/system';
import { ATTRIBUTE_META, getRankFromLevel } from './format';

export interface CoachRequestPayload {
  level: number;
  rank: HunterRank;
  attributes: PlayerAttributes;
  profile: PlayerProfile;
  prompt: string;
  focusOverride?: 'auto' | 'strength' | 'conditioning' | 'mobility' | 'endurance';
}

function getWeakestPhysicalStat(attributes: PlayerAttributes): AttributeKey {
  const physicalKeys: AttributeKey[] = ['strength', 'agility', 'endurance'];
  return physicalKeys.reduce((lowest, key) =>
    attributes[key] < attributes[lowest] ? key : lowest
  );
}

function buildExercises(
  focus: 'strength' | 'conditioning' | 'mobility' | 'endurance',
  equipment: PlayerProfile['equipment'],
  experience: PlayerProfile['experience'],
  level: number
): CoachExercise[] {
  const baseSets = experience === 'Advanced' ? 4 : experience === 'Intermediate' ? 4 : 3;
  const levelBonusReps = level >= 15 ? '+2' : '';

  if (focus === 'conditioning') {
    return [
      {
        name: equipment === 'Full Gym' ? 'Kettlebell or Dumbbell Thrusters' : 'Burpee Broad Jumps',
        sets: `${baseSets}`,
        reps: `12${levelBonusReps} reps`,
        rest: '45s',
        cue: 'Keep ribs stacked over hips and drive explosively on every rep.',
      },
      {
        name: equipment === 'Bodyweight' ? 'Alternating Reverse Lunges to Knee Drive' : 'Dumbbell Goblet Reverse Lunges',
        sets: `${baseSets}`,
        reps: '10 / leg',
        rest: '45s',
        cue: 'Control the descent for 2 seconds and power up through the front heel.',
      },
      {
        name: 'Mountain Climber Sprint Intervals',
        sets: `${baseSets}`,
        reps: '40s work',
        rest: '20s',
        cue: 'Lock shoulders over wrists and keep hips steady without bouncing.',
      },
      {
        name: 'Hollow Body Hold',
        sets: '3',
        reps: '35–45s',
        rest: '30s',
        cue: 'Press lower back flat into the floor and breathe steadily.',
      },
    ];
  }

  if (focus === 'endurance') {
    return [
      {
        name: 'Tempo Running / Aerobic Cadence Drill',
        sets: '3',
        reps: '6 min @ RPE 7',
        rest: '90s jog',
        cue: 'Maintain rhythmic nasal-assisted breathing and quick midfoot turnover.',
      },
      {
        name: 'Single-Leg Glute Bridge March',
        sets: `${baseSets}`,
        reps: '12 / side',
        rest: '45s',
        cue: 'Stabilize pelvis horizontally to protect knees on long runs.',
      },
      {
        name: 'Bulgarian Split Squats (Controlled)',
        sets: '3',
        reps: `10${levelBonusReps} / leg`,
        rest: '60s',
        cue: 'Smooth 3-second lowering phase builds eccentric running durability.',
      },
      {
        name: 'Calf Raises with 2s Top Pause',
        sets: '3',
        reps: '18 reps',
        rest: '30s',
        cue: 'Full range stretch at the bottom for Achilles resilience.',
      },
    ];
  }

  if (focus === 'mobility') {
    return [
      {
        name: 'World’s Greatest Stretch with Thoracic Rotation',
        sets: '3',
        reps: '6 / side',
        rest: '20s',
        cue: 'Exhale deeply as you reach your top hand toward the ceiling.',
      },
      {
        name: '90/90 Hip Internal & External Rotations',
        sets: '3',
        reps: '10 transitions',
        rest: '25s',
        cue: 'Keep torso tall and rotate slowly from the hip sockets.',
      },
      {
        name: 'Scapular Wall Slides',
        sets: '3',
        reps: '12 reps',
        rest: '30s',
        cue: 'Maintain contact at wrists, elbows, and lower back throughout.',
      },
      {
        name: 'Deep Squat Pry & Ankle Dorsiflexion',
        sets: '2',
        reps: '60s hold',
        rest: '30s',
        cue: 'Shift weight gently knee-to-knee while keeping both heels planted.',
      },
    ];
  }

  // Default: strength
  if (equipment === 'Full Gym' || equipment === 'Home Bar & Rack') {
    return [
      {
        name: 'Barbell Back Squat (or Front Squat)',
        sets: `${baseSets}`,
        reps: `6–8 reps`,
        rest: '120s',
        cue: 'Brace core 360 degrees before descending; drive knees out cleanly.',
      },
      {
        name: 'Incline Barbell or Dumbbell Press',
        sets: `${baseSets}`,
        reps: `8–10 reps`,
        rest: '90s',
        cue: 'Retract shoulder blades and pause 1 second just above chest.',
      },
      {
        name: 'Weighted Pull-Ups or Chest-Supported Row',
        sets: `${baseSets}`,
        reps: `8–10 reps`,
        rest: '90s',
        cue: 'Pull elbows down toward ribs; avoid swinging torso.',
      },
      {
        name: 'Romanian Deadlift',
        sets: '3',
        reps: '10 reps',
        rest: '90s',
        cue: 'Hinge hips backward with neutral spine until deep hamstring tension.',
      },
    ];
  }

  if (equipment === 'Dumbbells & Bench') {
    return [
      {
        name: 'Dumbbell Goblet / Front-Rack Squats',
        sets: `${baseSets}`,
        reps: `10${levelBonusReps} reps`,
        rest: '75s',
        cue: 'Stay tall through the upper back and drive firmly out of the hole.',
      },
      {
        name: 'Dumbbell Floor or Bench Press',
        sets: `${baseSets}`,
        reps: `10 reps`,
        rest: '75s',
        cue: 'Track elbows at a 45-degree angle to protect shoulders.',
      },
      {
        name: 'Single-Arm Dumbbell Row',
        sets: `${baseSets}`,
        reps: '10 / side',
        rest: '60s',
        cue: 'Squeeze lats at the top and lower under strict control.',
      },
      {
        name: 'Dumbbell Romanian Deadlift',
        sets: '3',
        reps: '12 reps',
        rest: '75s',
        cue: 'Keep dumbbells close to thighs and brace through the hinge.',
      },
    ];
  }

  // Bodyweight strength
  return [
    {
      name: experience === 'Advanced' ? 'Archer or Deficit Push-Ups' : 'Tempo Push-Ups (3-1-1)',
      sets: `${baseSets}`,
      reps: `12${levelBonusReps} reps`,
      rest: '60s',
      cue: 'Maintain a rigid plank line from heels to crown of head.',
    },
    {
      name: 'Bulgarian Split Squats (Rear Foot Elevated)',
      sets: `${baseSets}`,
      reps: `10${levelBonusReps} / leg`,
      rest: '60s',
      cue: 'Drop back knee straight down with slight forward torso lean.',
    },
    {
      name: 'Inverted Table / Towel Rows or Doorway Pulls',
      sets: `${baseSets}`,
      reps: '12 reps',
      rest: '60s',
      cue: 'Lead with chest and hold 1 second at full scapular squeeze.',
    },
    {
      name: 'Pike Push-Ups + Dead Bug Core Superset',
      sets: '3',
      reps: '10 + 12 reps',
      rest: '60s',
      cue: 'Control shoulder lowering and press lower back firmly during dead bugs.',
    },
  ];
}

export function generateLocalCoachPlan(payload: CoachRequestPayload): CoachSessionPlan {
  const { level, attributes, profile, prompt, focusOverride = 'auto' } = payload;
  const rankInfo = getRankFromLevel(level);
  const promptLower = prompt.toLowerCase();

  let selectedFocus: 'strength' | 'conditioning' | 'mobility' | 'endurance' = 'strength';

  if (focusOverride !== 'auto') {
    selectedFocus = focusOverride;
  } else if (promptLower.includes('mobility') || promptLower.includes('stretch') || promptLower.includes('recover')) {
    selectedFocus = 'mobility';
  } else if (promptLower.includes('run') || promptLower.includes('endurance') || promptLower.includes('stamina') || promptLower.includes('5k')) {
    selectedFocus = 'endurance';
  } else if (promptLower.includes('fat') || promptLower.includes('hiit') || promptLower.includes('condit') || promptLower.includes('cardio')) {
    selectedFocus = 'conditioning';
  } else if (promptLower.includes('strength') || promptLower.includes('muscle') || promptLower.includes('lift') || promptLower.includes('hypertrophy')) {
    selectedFocus = 'strength';
  } else if (profile.goal === 'Endurance & Running') {
    selectedFocus = 'endurance';
  } else if (profile.goal === 'Fat Loss & Conditioning') {
    selectedFocus = 'conditioning';
  } else {
    const weakest = getWeakestPhysicalStat(attributes);
    selectedFocus = weakest === 'endurance' ? 'endurance' : weakest === 'agility' ? 'conditioning' : 'strength';
  }

  const focusStatMap: Record<typeof selectedFocus, AttributeKey> = {
    strength: 'strength',
    conditioning: 'agility',
    endurance: 'endurance',
    mobility: 'willpower',
  };
  const focusStat = focusStatMap[selectedFocus];
  const weakestStat = getWeakestPhysicalStat(attributes);
  const exercises = buildExercises(selectedFocus, profile.equipment, profile.experience, level);

  const titleByFocus: Record<typeof selectedFocus, string> = {
    strength: `${rankInfo.rank}-Rank Power & Hypertrophy Protocol`,
    conditioning: `${rankInfo.rank}-Rank Agility & Metabolic Circuit`,
    endurance: `${rankInfo.rank}-Rank Stamina & Aerobic Engine`,
    mobility: `${rankInfo.rank}-Rank Joint Armor & Active Recovery`,
  };

  const estimatedMinutes =
    selectedFocus === 'mobility' ? 25 : profile.experience === 'Advanced' ? 50 : 40;
  const xpReward = selectedFocus === 'mobility' ? 55 : 75;

  const customNote = prompt.trim()
    ? `Request addressed: "${prompt.trim()}". `
    : '';

  const coachAdvice =
    `${customNote}At Level ${level} (${rankInfo.rank}-Rank ${rankInfo.label}) with ${profile.equipment} access and a "${profile.goal}" objective, your lowest physical stat is ${ATTRIBUTE_META[weakestStat].label} (${attributes[weakestStat]}). ` +
    `Prioritize clean technique on the opening two movements, keep rest intervals honest, and log the session immediately afterward to bank +${xpReward} XP toward Level ${level + 1}.`;

  return {
    id: `plan-${Date.now()}`,
    title: titleByFocus[selectedFocus],
    focusStat,
    estimatedMinutes,
    difficultyRank: rankInfo.rank,
    xpReward,
    summary: `Tailored for ${profile.name} (${profile.experience} · ${profile.equipment} · ${profile.trainingDaysPerWeek}d/wk)`,
    warmup: [
      '3 min light cardio (jump rope, brisk march, or easy jog)',
      '10 arm circles + 10 thoracic openers per side',
      '12 bodyweight squats with 2-second bottom pause',
    ],
    exercises,
    cooldown: [
      '90s deep nasal breathing (4s inhale / 6s exhale) to drop heart rate',
      '45s hip flexor & hamstring stretch per side',
      'Hydrate with 500ml water and log post-session effort',
    ],
    coachAdvice,
    generatedAt: new Date().toISOString(),
    isOffline: true,
  };
}

export async function requestFitnessCoach(
  payload: CoachRequestPayload
): Promise<CoachSessionPlan> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 3500);

  try {
    const response = await fetch('/api/systemFitnessCoach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    window.clearTimeout(timeoutId);

    if (!response.ok) {
      // Gracefully fall back on 404 or any server error
      return generateLocalCoachPlan(payload);
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return generateLocalCoachPlan(payload);
    }

    const data = (await response.json()) as Partial<CoachSessionPlan>;
    if (!data || !data.title || !Array.isArray(data.exercises) || data.exercises.length === 0) {
      return generateLocalCoachPlan(payload);
    }

    return {
      ...generateLocalCoachPlan(payload),
      ...data,
      id: data.id || `plan-${Date.now()}`,
      generatedAt: data.generatedAt || new Date().toISOString(),
      isOffline: false,
    };
  } catch {
    window.clearTimeout(timeoutId);
    return generateLocalCoachPlan(payload);
  }
}
