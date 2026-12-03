export type TabId =
  | 'dashboard'
  | 'quests'
  | 'training'
  | 'skills'
  | 'stats'
  | 'pomodoro'
  | 'chat'
  | 'settings';

export type TrainingSubTab = 'fitness' | 'outdoor';

export type OutdoorSubView = 'track' | 'history' | 'analytics';

export type AttributeKey =
  | 'strength'
  | 'agility'
  | 'endurance'
  | 'intelligence'
  | 'discipline'
  | 'willpower';

export type PlayerAttributes = Record<AttributeKey, number>;

export type HunterRank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export interface PlayerProfile {
  name: string;
  title: string;
  goal: 'Strength & Hypertrophy' | 'Endurance & Running' | 'Balanced Hunter' | 'Fat Loss & Conditioning';
  experience: 'Beginner' | 'Intermediate' | 'Advanced';
  equipment: 'Bodyweight' | 'Dumbbells & Bench' | 'Full Gym' | 'Home Bar & Rack';
  age: number;
  weightKg: number;
  heightCm: number;
  trainingDaysPerWeek: number;
  isConfigured: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  xpAwarded: boolean;
  createdAt: string;
  priority: 'normal' | 'high';
}

export interface QuestItem {
  id: string;
  title: string;
  description: string;
  category: 'Physical' | 'Mental' | 'Discipline';
  rank: HunterRank;
  xpReward: number;
  progress: number;
  target: number;
  unit: string;
  completed: boolean;
  isDaily: boolean;
}

export interface GymWorkoutLog {
  id: string;
  summary: string;
  category: 'Strength' | 'Cardio' | 'HIIT' | 'Mobility';
  durationMinutes: number;
  xpAwarded: number;
  loggedAt: string;
}

export type OutdoorActivityType =
  | 'running'
  | 'cycling'
  | 'hiking'
  | 'walking'
  | 'swimming'
  | 'trail';

export interface OutdoorSession {
  id: string;
  activity: OutdoorActivityType;
  distanceKm: number;
  durationMinutes: number;
  avgPaceMinPerKm: number;
  perceivedEffort: number; // 1-10
  notes: string;
  xpAwarded: number;
  loggedAt: string;
  source: 'live' | 'manual' | 'import';
}

export interface CoachExercise {
  name: string;
  sets: string;
  reps: string;
  rest: string;
  cue: string;
}

export interface CoachSessionPlan {
  id: string;
  title: string;
  focusStat: AttributeKey;
  estimatedMinutes: number;
  difficultyRank: HunterRank;
  xpReward: number;
  summary: string;
  warmup: string[];
  exercises: CoachExercise[];
  cooldown: string[];
  coachAdvice: string;
  generatedAt: string;
  isOffline: boolean;
}

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
  weeklyDistanceGoalKm: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone?: 'system' | 'success' | 'warning';
}

export interface SystemState {
  level: number;
  xp: number;
  totalXpEarned: number;
  streakDays: number;
  availablePoints: number;
  attributes: PlayerAttributes;
  profile: PlayerProfile;
  profileBannerDismissed: boolean;
  tasks: TaskItem[];
  activeFocusTaskId: string | null;
  quests: QuestItem[];
  gymLogs: GymWorkoutLog[];
  outdoorSessions: OutdoorSession[];
  latestCoachPlan: CoachSessionPlan | null;
  focusSessionsCompleted: number;
  totalFocusMinutes: number;
  settings: PomodoroSettings;
}
