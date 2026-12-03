import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AttributeKey,
  CoachSessionPlan,
  GymWorkoutLog,
  OutdoorSession,
  PlayerProfile,
  PomodoroSettings,
  QuestItem,
  SystemState,
  TaskItem,
  ToastMessage,
} from '../types/system';
import { getRankFromLevel, getXpForNextLevel } from '../utils/format';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'system9904_player_state_v1';

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';

function createInitialState(): SystemState {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  return {
    level: 3,
    xp: 140,
    totalXpEarned: 780,
    streakDays: 1,
    availablePoints: 5,
    attributes: {
      strength: 12,
      agility: 11,
      endurance: 10,
      intelligence: 13,
      discipline: 12,
      willpower: 11,
    },
    profile: {
      name: 'Hunter 9904',
      title: 'Awakened Player',
      goal: 'Balanced Hunter',
      experience: 'Intermediate',
      equipment: 'Full Gym',
      age: 24,
      weightKg: 72,
      heightCm: 176,
      trainingDaysPerWeek: 4,
      isConfigured: false,
    },
    profileBannerDismissed: false,
    tasks: [
      {
        id: 'task-1',
        title: 'Complete today’s personalized strength protocol in Training -> Fitness',
        completed: false,
        xpAwarded: false,
        createdAt: now.toISOString(),
        priority: 'high',
      },
      {
        id: 'task-2',
        title: 'Run 25-minute deep work block without distractions',
        completed: false,
        xpAwarded: false,
        createdAt: now.toISOString(),
        priority: 'normal',
      },
      {
        id: 'task-3',
        title: 'Hydrate 2.5L and stretch for 10 minutes before sleep',
        completed: true,
        xpAwarded: true,
        createdAt: yesterday.toISOString(),
        priority: 'normal',
      },
    ],
    activeFocusTaskId: 'task-1',
    quests: [
      {
        id: 'quest-pushups',
        title: 'Strength Preparation: 50 Push-Ups',
        description: 'Accumulate 50 clean-form push-ups across sets today.',
        category: 'Physical',
        rank: 'E',
        xpReward: 45,
        progress: 30,
        target: 50,
        unit: 'reps',
        completed: false,
        isDaily: true,
      },
      {
        id: 'quest-run',
        title: 'Endurance Trial: 5 km Run',
        description: 'Log a 5 km outdoor run or cardio session.',
        category: 'Physical',
        rank: 'D',
        xpReward: 65,
        progress: 0,
        target: 5,
        unit: 'km',
        completed: false,
        isDaily: true,
      },
      {
        id: 'quest-focus',
        title: 'Mental Fortitude: 2 Focus Blocks',
        description: 'Finish two 25-minute Pomodoro focus cycles.',
        category: 'Mental',
        rank: 'E',
        xpReward: 50,
        progress: 1,
        target: 2,
        unit: 'blocks',
        completed: false,
        isDaily: true,
      },
      {
        id: 'quest-core',
        title: 'Core Armor: 3 min Plank Total',
        description: 'Hold strict hollow-body or forearm plank intervals.',
        category: 'Discipline',
        rank: 'E',
        xpReward: 40,
        progress: 3,
        target: 3,
        unit: 'min',
        completed: true,
        isDaily: true,
      },
    ],
    gymLogs: [
      {
        id: 'gym-seed-1',
        summary: 'Upper body push + 15 min incline walk',
        category: 'Strength',
        durationMinutes: 48,
        xpAwarded: 50,
        loggedAt: yesterday.toISOString(),
      },
    ],
    outdoorSessions: [
      {
        id: 'out-seed-1',
        activity: 'running',
        distanceKm: 5.2,
        durationMinutes: 28,
        avgPaceMinPerKm: 5.38,
        perceivedEffort: 7,
        notes: 'Steady evening tempo loop along the park trail.',
        xpAwarded: 122,
        loggedAt: yesterday.toISOString(),
        source: 'manual',
      },
      {
        id: 'out-seed-2',
        activity: 'cycling',
        distanceKm: 14.5,
        durationMinutes: 42,
        avgPaceMinPerKm: 2.9,
        perceivedEffort: 6,
        notes: 'Zone 2 aerobic recovery ride.',
        xpAwarded: 151,
        loggedAt: threeDaysAgo.toISOString(),
        source: 'manual',
      },
    ],
    latestCoachPlan: null,
    focusSessionsCompleted: 4,
    totalFocusMinutes: 100,
    settings: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      soundEnabled: true,
      weeklyDistanceGoalKm: 25,
    },
  };
}

function loadPersistedState(): SystemState {
  const fallback = createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SystemState>;
    return {
      ...fallback,
      ...parsed,
      attributes: {
        ...fallback.attributes,
        ...(parsed.attributes || {}),
      },
      profile: {
        ...fallback.profile,
        ...(parsed.profile || {}),
      },
      settings: {
        ...fallback.settings,
        ...(parsed.settings || {}),
      },
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : fallback.tasks,
      quests: Array.isArray(parsed.quests) ? parsed.quests : fallback.quests,
      gymLogs: Array.isArray(parsed.gymLogs) ? parsed.gymLogs : fallback.gymLogs,
      outdoorSessions: Array.isArray(parsed.outdoorSessions)
        ? parsed.outdoorSessions
        : fallback.outdoorSessions,
    };
  } catch {
    return fallback;
  }
}

interface SystemContextValue {
  state: SystemState;
  toasts: ToastMessage[];
  addToast: (title: string, detail?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  awardXp: (amount: number, reason?: string) => void;
  spendAttributePoint: (attr: AttributeKey) => void;
  updateProfile: (updates: Partial<PlayerProfile>) => void;
  dismissProfileBanner: () => void;
  // Unified tasks (Dashboard To-do + Pomodoro Focus tasks)
  addTask: (title: string, priority?: 'normal' | 'high') => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  setActiveFocusTask: (id: string | null) => void;
  // Quests
  incrementQuest: (id: string, delta?: number) => void;
  completeQuest: (id: string) => void;
  addQuest: (quest: Omit<QuestItem, 'id' | 'progress' | 'completed'>) => void;
  deleteQuest: (id: string) => void;
  // Training -> Fitness
  setLatestCoachPlan: (plan: CoachSessionPlan) => void;
  addGymLog: (summary: string, category: GymWorkoutLog['category'], durationMinutes: number) => void;
  deleteGymLog: (id: string) => void;
  // Training -> Outdoor sports
  addOutdoorSession: (session: Omit<OutdoorSession, 'id' | 'loggedAt'> & { loggedAt?: string }) => void;
  importOutdoorSessions: (sessions: Omit<OutdoorSession, 'id'>[]) => void;
  deleteOutdoorSession: (id: string) => void;
  // Shared Pomodoro timer
  pomodoroMode: PomodoroMode;
  pomodoroSecondsLeft: number;
  pomodoroRunning: boolean;
  setPomodoroMode: (mode: PomodoroMode) => void;
  togglePomodoroRunning: () => void;
  resetPomodoro: () => void;
  completePomodoroNow: () => void;
  // Settings & persistence
  updateSettings: (updates: Partial<PomodoroSettings>) => void;
  exportFullSave: () => string;
  importFullSave: (json: string) => boolean;
  resetAllData: () => void;
}

const SystemContext = createContext<SystemContextValue | null>(null);

function playCompletionTone() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Audio playback optional
  }
}

export function SystemProvider({ children }: { children: ReactNode }) {
  const { user, getAuthHeaders } = useAuth();
  const [state, setState] = useState<SystemState>(() => loadPersistedState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const hydratedUidRef = useRef<string | null>(null);

  const [pomodoroMode, setPomodoroModeState] = useState<PomodoroMode>('focus');
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [pomodoroSecondsLeft, setPomodoroSecondsLeft] = useState(
    () => loadPersistedState().settings.focusMinutes * 60
  );

  // Hydrate persisted player state silently when signed in
  useEffect(() => {
    if (!user) {
      hydratedUidRef.current = null;
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/player/state', { headers });
        if (!res.ok) return;
        const data = (await res.json()) as { state?: Partial<SystemState> | null };
        if (!cancelled && data.state && typeof data.state.level === 'number') {
          const base = createInitialState();
          setState({
            ...base,
            ...data.state,
            attributes: { ...base.attributes, ...(data.state.attributes || {}) },
            profile: { ...base.profile, ...(data.state.profile || {}) },
            settings: { ...base.settings, ...(data.state.settings || {}) },
          });
        }
      } catch {
        // Keep local state if remote sync is unavailable
      } finally {
        if (!cancelled) {
          hydratedUidRef.current = user.uid;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, getAuthHeaders]);

  // Persist to localStorage and silently sync to backend for signed-in users
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }

    if (!user || hydratedUidRef.current !== user.uid) return;
    const timeoutId = window.setTimeout(async () => {
      try {
        const headers = await getAuthHeaders();
        await fetch('/api/player/state', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...headers },
          body: JSON.stringify({ state }),
        });
      } catch {
        // Silent fallback to localStorage
      }
    }, 800);

    return () => window.clearTimeout(timeoutId);
  }, [state, user, getAuthHeaders]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (title: string, detail?: string, tone: ToastMessage['tone'] = 'system') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const awardXp = useCallback(
    (amount: number, reason?: string) => {
      if (amount <= 0) return;
      let leveledUpTo: number | null = null;
      let pointsGained = 0;

      setState((prev) => {
        let level = prev.level;
        let xp = prev.xp + amount;
        let availablePoints = prev.availablePoints;

        while (xp >= getXpForNextLevel(level)) {
          xp -= getXpForNextLevel(level);
          level += 1;
          availablePoints += 3;
          pointsGained += 3;
          leveledUpTo = level;
        }

        return {
          ...prev,
          level,
          xp,
          totalXpEarned: prev.totalXpEarned + amount,
          availablePoints,
        };
      });

      if (leveledUpTo !== null) {
        const rankInfo = getRankFromLevel(leveledUpTo);
        addToast(
          `[SYSTEM] Level Up — Level ${leveledUpTo} (${rankInfo.rank}-Rank)`,
          `+${pointsGained} attribute points granted. Visit Skills to allocate.`,
          'success'
        );
      } else if (reason) {
        addToast(`[SYSTEM] +${amount} XP`, reason, 'system');
      }
    },
    [addToast]
  );

  const spendAttributePoint = useCallback(
    (attr: AttributeKey) => {
      setState((prev) => {
        if (prev.availablePoints <= 0) return prev;
        return {
          ...prev,
          availablePoints: prev.availablePoints - 1,
          attributes: {
            ...prev.attributes,
            [attr]: prev.attributes[attr] + 1,
          },
        };
      });
    },
    []
  );

  const updateProfile = useCallback(
    (updates: Partial<PlayerProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...updates,
          isConfigured: true,
        },
      }));
      addToast('[SYSTEM] Player profile updated', 'Training and coach recommendations synced locally.', 'success');
    },
    [addToast]
  );

  const dismissProfileBanner = useCallback(() => {
    setState((prev) => ({ ...prev, profileBannerDismissed: true }));
  }, []);

  // Unified Tasks
  const addTask = useCallback(
    (title: string, priority: 'normal' | 'high' = 'normal') => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const newTask: TaskItem = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: trimmed,
        completed: false,
        xpAwarded: false,
        createdAt: new Date().toISOString(),
        priority,
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
        activeFocusTaskId: prev.activeFocusTaskId ?? newTask.id,
      }));
    },
    []
  );

  const toggleTask = useCallback(
    (id: string) => {
      let shouldAward = false;
      let taskName = '';
      setState((prev) => {
        const nextTasks = prev.tasks.map((task) => {
          if (task.id !== id) return task;
          const nextCompleted = !task.completed;
          if (nextCompleted && !task.xpAwarded) {
            shouldAward = true;
            taskName = task.title;
          }
          return {
            ...task,
            completed: nextCompleted,
            xpAwarded: task.xpAwarded || nextCompleted,
          };
        });
        return { ...prev, tasks: nextTasks };
      });
      if (shouldAward) {
        awardXp(15, `Task completed: ${taskName}`);
      }
    },
    [awardXp]
  );

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
      activeFocusTaskId: prev.activeFocusTaskId === id ? null : prev.activeFocusTaskId,
    }));
  }, []);

  const setActiveFocusTask = useCallback((id: string | null) => {
    setState((prev) => ({ ...prev, activeFocusTaskId: id }));
  }, []);

  // Quests
  const incrementQuest = useCallback(
    (id: string, delta = 1) => {
      let completedReward = 0;
      let completedTitle = '';
      setState((prev) => ({
        ...prev,
        quests: prev.quests.map((q) => {
          if (q.id !== id || q.completed) return q;
          const nextProgress = Math.min(q.target, Math.max(0, Number((q.progress + delta).toFixed(2))));
          const nowDone = nextProgress >= q.target;
          if (nowDone) {
            completedReward = q.xpReward;
            completedTitle = q.title;
          }
          return { ...q, progress: nextProgress, completed: nowDone };
        }),
      }));
      if (completedReward > 0) {
        awardXp(completedReward, `Quest cleared: ${completedTitle}`);
      }
    },
    [awardXp]
  );

  const completeQuest = useCallback(
    (id: string) => {
      let reward = 0;
      let title = '';
      setState((prev) => ({
        ...prev,
        quests: prev.quests.map((q) => {
          if (q.id !== id || q.completed) return q;
          reward = q.xpReward;
          title = q.title;
          return { ...q, progress: q.target, completed: true };
        }),
      }));
      if (reward > 0) {
        awardXp(reward, `Quest cleared: ${title}`);
      }
    },
    [awardXp]
  );

  const addQuest = useCallback(
    (quest: Omit<QuestItem, 'id' | 'progress' | 'completed'>) => {
      const created: QuestItem = {
        ...quest,
        id: `quest-${Date.now()}`,
        progress: 0,
        completed: false,
      };
      setState((prev) => ({ ...prev, quests: [created, ...prev.quests] }));
      addToast('[SYSTEM] New quest registered', created.title, 'system');
    },
    [addToast]
  );

  const deleteQuest = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      quests: prev.quests.filter((q) => q.id !== id),
    }));
  }, []);

  // Training -> Fitness
  const setLatestCoachPlan = useCallback((plan: CoachSessionPlan) => {
    setState((prev) => ({ ...prev, latestCoachPlan: plan }));
  }, []);

  const addGymLog = useCallback(
    (summary: string, category: GymWorkoutLog['category'], durationMinutes: number) => {
      const trimmed = summary.trim();
      if (!trimmed) return;
      const entry: GymWorkoutLog = {
        id: `gym-${Date.now()}`,
        summary: trimmed,
        category,
        durationMinutes: Math.max(1, Math.round(durationMinutes)),
        xpAwarded: 50,
        loggedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        gymLogs: [entry, ...prev.gymLogs],
      }));
      awardXp(50, `Workout logged: ${trimmed}`);
    },
    [awardXp]
  );

  const deleteGymLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      gymLogs: prev.gymLogs.filter((g) => g.id !== id),
    }));
  }, []);

  // Training -> Outdoor sports (always awards XP locally!)
  const addOutdoorSession = useCallback(
    (session: Omit<OutdoorSession, 'id' | 'loggedAt'> & { loggedAt?: string }) => {
      const created: OutdoorSession = {
        ...session,
        id: `out-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        loggedAt: session.loggedAt || new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        outdoorSessions: [created, ...prev.outdoorSessions],
      }));
      awardXp(
        created.xpAwarded,
        `Outdoor session saved locally (${created.distanceKm.toFixed(1)} km · ${created.durationMinutes} min)`
      );
    },
    [awardXp]
  );

  const importOutdoorSessions = useCallback(
    (sessions: Omit<OutdoorSession, 'id'>[]) => {
      if (sessions.length === 0) return;
      const stamped: OutdoorSession[] = sessions.map((s, idx) => ({
        ...s,
        id: `out-imp-${Date.now()}-${idx}`,
      }));
      const totalXp = stamped.reduce((acc, s) => acc + s.xpAwarded, 0);
      setState((prev) => ({
        ...prev,
        outdoorSessions: [...stamped, ...prev.outdoorSessions],
      }));
      awardXp(totalXp, `Imported ${stamped.length} outdoor ${stamped.length === 1 ? 'session' : 'sessions'} locally`);
    },
    [awardXp]
  );

  const deleteOutdoorSession = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      outdoorSessions: prev.outdoorSessions.filter((s) => s.id !== id),
    }));
  }, []);

  // Shared Pomodoro timer
  const getDurationForMode = useCallback(
    (mode: PomodoroMode, settings: PomodoroSettings) => {
      if (mode === 'shortBreak') return settings.shortBreakMinutes * 60;
      if (mode === 'longBreak') return settings.longBreakMinutes * 60;
      return settings.focusMinutes * 60;
    },
    []
  );

  const setPomodoroMode = useCallback(
    (mode: PomodoroMode) => {
      setPomodoroRunning(false);
      setPomodoroModeState(mode);
      setPomodoroSecondsLeft(getDurationForMode(mode, state.settings));
    },
    [getDurationForMode, state.settings]
  );

  const togglePomodoroRunning = useCallback(() => {
    setPomodoroRunning((r) => !r);
  }, []);

  const resetPomodoro = useCallback(() => {
    setPomodoroRunning(false);
    setPomodoroSecondsLeft(getDurationForMode(pomodoroMode, state.settings));
  }, [getDurationForMode, pomodoroMode, state.settings]);

  const handlePomodoroFinishRef = useRef<() => void>(() => {});

  const completePomodoroNow = useCallback(() => {
    setPomodoroRunning(false);
    if (state.settings.soundEnabled) {
      playCompletionTone();
    }
    if (pomodoroMode === 'focus') {
      const minutes = state.settings.focusMinutes;
      setState((prev) => ({
        ...prev,
        focusSessionsCompleted: prev.focusSessionsCompleted + 1,
        totalFocusMinutes: prev.totalFocusMinutes + minutes,
      }));
      awardXp(30, `Focus session completed (${minutes} min)`);
      setPomodoroModeState('shortBreak');
      setPomodoroSecondsLeft(state.settings.shortBreakMinutes * 60);
    } else {
      addToast('[SYSTEM] Break finished', 'Ready for your next focus block.', 'system');
      setPomodoroModeState('focus');
      setPomodoroSecondsLeft(state.settings.focusMinutes * 60);
    }
  }, [addToast, awardXp, pomodoroMode, state.settings]);

  handlePomodoroFinishRef.current = completePomodoroNow;

  useEffect(() => {
    if (!pomodoroRunning) return;
    const interval = window.setInterval(() => {
      setPomodoroSecondsLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => handlePomodoroFinishRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [pomodoroRunning]);

  const updateSettings = useCallback(
    (updates: Partial<PomodoroSettings>) => {
      setState((prev) => {
        const nextSettings = { ...prev.settings, ...updates };
        if (!pomodoroRunning) {
          setPomodoroSecondsLeft(getDurationForMode(pomodoroMode, nextSettings));
        }
        return { ...prev, settings: nextSettings };
      });
      addToast('[SYSTEM] Preferences saved', 'Stored locally on this device.', 'success');
    },
    [addToast, getDurationForMode, pomodoroMode, pomodoroRunning]
  );

  const exportFullSave = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importFullSave = useCallback(
    (json: string) => {
      try {
        const parsed = JSON.parse(json) as Partial<SystemState>;
        if (typeof parsed.level !== 'number' || !parsed.attributes) {
          addToast('Invalid save file', 'JSON does not match SYSTEM player format.', 'warning');
          return false;
        }
        const merged: SystemState = {
          ...createInitialState(),
          ...parsed,
          attributes: { ...createInitialState().attributes, ...parsed.attributes },
          profile: { ...createInitialState().profile, ...(parsed.profile || {}) },
          settings: { ...createInitialState().settings, ...(parsed.settings || {}) },
        };
        setState(merged);
        addToast('[SYSTEM] Save imported', `Restored Level ${merged.level} player state.`, 'success');
        return true;
      } catch {
        addToast('Import failed', 'Could not parse the selected JSON file.', 'warning');
        return false;
      }
    },
    [addToast]
  );

  const resetAllData = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    setPomodoroRunning(false);
    setPomodoroModeState('focus');
    setPomodoroSecondsLeft(fresh.settings.focusMinutes * 60);
    addToast('[SYSTEM] Workspace reset', 'Local player progress restored to defaults.', 'system');
  }, [addToast]);

  const value = useMemo<SystemContextValue>(
    () => ({
      state,
      toasts,
      addToast,
      dismissToast,
      awardXp,
      spendAttributePoint,
      updateProfile,
      dismissProfileBanner,
      addTask,
      toggleTask,
      deleteTask,
      setActiveFocusTask,
      incrementQuest,
      completeQuest,
      addQuest,
      deleteQuest,
      setLatestCoachPlan,
      addGymLog,
      deleteGymLog,
      addOutdoorSession,
      importOutdoorSessions,
      deleteOutdoorSession,
      pomodoroMode,
      pomodoroSecondsLeft,
      pomodoroRunning,
      setPomodoroMode,
      togglePomodoroRunning,
      resetPomodoro,
      completePomodoroNow,
      updateSettings,
      exportFullSave,
      importFullSave,
      resetAllData,
    }),
    [
      state,
      toasts,
      addToast,
      dismissToast,
      awardXp,
      spendAttributePoint,
      updateProfile,
      dismissProfileBanner,
      addTask,
      toggleTask,
      deleteTask,
      setActiveFocusTask,
      incrementQuest,
      completeQuest,
      addQuest,
      deleteQuest,
      setLatestCoachPlan,
      addGymLog,
      deleteGymLog,
      addOutdoorSession,
      importOutdoorSessions,
      deleteOutdoorSession,
      pomodoroMode,
      pomodoroSecondsLeft,
      pomodoroRunning,
      setPomodoroMode,
      togglePomodoroRunning,
      resetPomodoro,
      completePomodoroNow,
      updateSettings,
      exportFullSave,
      importFullSave,
      resetAllData,
    ]
  );

  return <SystemContext.Provider value={value}>{children}</SystemContext.Provider>;
}

export function useSystem() {
  const ctx = useContext(SystemContext);
  if (!ctx) {
    throw new Error('useSystem must be used inside SystemProvider');
  }
  return ctx;
}
