import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Pause, Play, Square, Trash2, Upload } from 'lucide-react';
import { useSystem } from '../../context/SystemContext';
import type { OutdoorActivityType, OutdoorSession, OutdoorSubView } from '../../types/system';
import {
  ACTIVITY_LABELS,
  calculateOutdoorXp,
  formatClock,
  formatPaceMinPerKm,
  formatShortDate,
  parsePaceInput,
} from '../../utils/format';
import { OutdoorActivityIcon } from '../Icons';
import { OutdoorRouteMap } from '../OutdoorRouteMap';

const ACTIVITIES: OutdoorActivityType[] = [
  'running',
  'cycling',
  'hiking',
  'walking',
  'swimming',
  'trail',
];

export function OutdoorSportsSubView() {
  const {
    state,
    addOutdoorSession,
    importOutdoorSessions,
    deleteOutdoorSession,
    addToast,
  } = useSystem();

  // Consolidated from 8 sub-sub-tabs into 3 cleaner views
  const [subView, setSubView] = useState<OutdoorSubView>('track');
  const [selectedActivity, setSelectedActivity] = useState<OutdoorActivityType>('running');

  // Live tracker state
  const [liveRunning, setLiveRunning] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [liveDistanceKm, setLiveDistanceKm] = useState('3.0');
  const [liveEffort, setLiveEffort] = useState(6);

  // Manual log state (minutes + min/km pace + Perceived effort 1-10)
  const [manualDistanceKm, setManualDistanceKm] = useState('5.0');
  const [manualDurationMin, setManualDurationMin] = useState('28');
  const [manualPaceStr, setManualPaceStr] = useState('5:36');
  const [manualEffort, setManualEffort] = useState(7);
  const [manualNotes, setManualNotes] = useState('');

  // History filter
  const [historyFilter, setHistoryFilter] = useState<'all' | OutdoorActivityType>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!liveRunning) return;
    const timer = window.setInterval(() => {
      setLiveSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [liveRunning]);

  // Keep pace synced nicely when user adjusts distance or duration
  const recalcPaceFromInputs = (distStr: string, durStr: string) => {
    const dist = Number(distStr);
    const dur = Number(durStr);
    if (dist > 0 && dur > 0) {
      const pace = dur / dist;
      const mins = Math.floor(pace);
      const secs = Math.round((pace - mins) * 60);
      const safeMins = secs === 60 ? mins + 1 : mins;
      const safeSecs = secs === 60 ? 0 : secs;
      setManualPaceStr(`${safeMins}:${safeSecs.toString().padStart(2, '0')}`);
    }
  };

  const handleFinishLiveSession = () => {
    const durationMinutes = Math.max(1, Number((liveSeconds / 60).toFixed(1)));
    const distanceKm = Math.max(0.1, Number(liveDistanceKm) || 1);
    const avgPaceMinPerKm = Number((durationMinutes / distanceKm).toFixed(2));
    const xpAwarded = calculateOutdoorXp(
      selectedActivity,
      distanceKm,
      durationMinutes,
      liveEffort
    );

    addOutdoorSession({
      activity: selectedActivity,
      distanceKm,
      durationMinutes: Math.round(durationMinutes),
      avgPaceMinPerKm,
      perceivedEffort: liveEffort,
      notes: 'Live tracked outdoor session',
      xpAwarded,
      source: 'live',
    });

    setLiveRunning(false);
    setLiveSeconds(0);
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const distanceKm = Math.max(0.1, Number(manualDistanceKm) || 0);
    const durationMinutes = Math.max(1, Number(manualDurationMin) || 0);
    const parsedPace = parsePaceInput(manualPaceStr);
    const avgPaceMinPerKm =
      parsedPace > 0 ? parsedPace : Number((durationMinutes / distanceKm).toFixed(2));
    const xpAwarded = calculateOutdoorXp(
      selectedActivity,
      distanceKm,
      durationMinutes,
      manualEffort
    );

    addOutdoorSession({
      activity: selectedActivity,
      distanceKm,
      durationMinutes,
      avgPaceMinPerKm,
      perceivedEffort: manualEffort,
      notes: manualNotes.trim(),
      xpAwarded,
      source: 'manual',
    });

    setManualNotes('');
  };

  // Summary metrics
  const statsSummary = useMemo(() => {
    const sessions = state.outdoorSessions;
    const totalDist = sessions.reduce((sum, s) => sum + s.distanceKm, 0);
    const totalMin = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const totalXp = sessions.reduce((sum, s) => sum + s.xpAwarded, 0);
    const validPaces = sessions.map((s) => s.avgPaceMinPerKm).filter((p) => p > 0);
    const bestPace = validPaces.length > 0 ? Math.min(...validPaces) : 0;
    return {
      count: sessions.length,
      totalDist,
      totalMin,
      totalXp,
      bestPace,
    };
  }, [state.outdoorSessions]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return state.outdoorSessions;
    return state.outdoorSessions.filter((s) => s.activity === historyFilter);
  }, [historyFilter, state.outdoorSessions]);

  const sportBreakdown = useMemo(() => {
    const map = new Map<OutdoorActivityType, { distanceKm: number; count: number }>();
    for (const s of state.outdoorSessions) {
      const current = map.get(s.activity) || { distanceKm: 0, count: 0 };
      map.set(s.activity, {
        distanceKm: current.distanceKm + s.distanceKm,
        count: current.count + 1,
      });
    }
    return Array.from(map.entries()).sort((a, b) => b[1].distanceKm - a[1].distanceKm);
  }, [state.outdoorSessions]);

  const handleExportCsv = () => {
    const header =
      'date,activity,distance_km,duration_minutes,avg_pace_min_per_km,perceived_effort,xp_awarded,notes';
    const rows = state.outdoorSessions.map((s) =>
      [
        s.loggedAt,
        s.activity,
        s.distanceKm,
        s.durationMinutes,
        s.avgPaceMinPerKm,
        s.perceivedEffort,
        s.xpAwarded,
        `"${(s.notes || '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'system9904-outdoor-sessions.csv';
    a.click();
    URL.revokeObjectURL(url);
    addToast('Exported CSV', 'Outdoor sessions downloaded.', 'success');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported: Omit<OutdoorSession, 'id'>[] = [];

      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text) as Partial<OutdoorSession>[];
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            const activity = (ACTIVITIES.includes(item.activity as OutdoorActivityType)
              ? item.activity
              : 'running') as OutdoorActivityType;
            const distanceKm = Math.max(0.1, Number(item.distanceKm) || 3);
            const durationMinutes = Math.max(1, Number(item.durationMinutes) || 20);
            const effort = Math.min(10, Math.max(1, Number(item.perceivedEffort) || 6));
            imported.push({
              activity,
              distanceKm,
              durationMinutes,
              avgPaceMinPerKm:
                Number(item.avgPaceMinPerKm) ||
                Number((durationMinutes / distanceKm).toFixed(2)),
              perceivedEffort: effort,
              notes: item.notes || `Imported from ${file.name}`,
              xpAwarded: calculateOutdoorXp(activity, distanceKm, durationMinutes, effort),
              loggedAt: item.loggedAt || new Date().toISOString(),
              source: 'import',
            });
          }
        }
      } else if (file.name.endsWith('.csv')) {
        const lines = text.trim().split(/\r?\n/).slice(1);
        for (const line of lines) {
          const cols = line.split(',');
          if (cols.length < 4) continue;
          const actRaw = (cols[1] || 'running').trim().toLowerCase();
          const activity = (ACTIVITIES.includes(actRaw as OutdoorActivityType)
            ? actRaw
            : 'running') as OutdoorActivityType;
          const distanceKm = Math.max(0.1, Number(cols[2]) || 3);
          const durationMinutes = Math.max(1, Number(cols[3]) || 20);
          const pace = Number(cols[4]) || Number((durationMinutes / distanceKm).toFixed(2));
          const effort = Math.min(10, Math.max(1, Number(cols[5]) || 6));
          imported.push({
            activity,
            distanceKm,
            durationMinutes,
            avgPaceMinPerKm: pace,
            perceivedEffort: effort,
            notes: `Imported from ${file.name}`,
            xpAwarded: calculateOutdoorXp(activity, distanceKm, durationMinutes, effort),
            loggedAt: cols[0] || new Date().toISOString(),
            source: 'import',
          });
        }
      } else {
        // Basic GPX / generic activity import fallback
        const trkpts = (text.match(/<trkpt/g) || []).length;
        const estKm = Math.max(1, Number((trkpts * 0.025).toFixed(1)) || 5);
        const estMin = Math.max(10, Math.round(estKm * 5.6));
        imported.push({
          activity: 'running',
          distanceKm: estKm,
          durationMinutes: estMin,
          avgPaceMinPerKm: Number((estMin / estKm).toFixed(2)),
          perceivedEffort: 6,
          notes: `Imported GPS track (${file.name})`,
          xpAwarded: calculateOutdoorXp('running', estKm, estMin, 6),
          loggedAt: new Date().toISOString(),
          source: 'import',
        });
      }

      if (imported.length > 0) {
        importOutdoorSessions(imported);
      } else {
        addToast('No valid rows found', 'Check your JSON, CSV, or GPX file format.', 'warning');
      }
    } catch {
      addToast('Import failed', 'Could not read the selected activity file.', 'warning');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const recentChartSessions = state.outdoorSessions.slice(0, 7).reverse();
  const maxChartDistance = Math.max(
    5,
    ...recentChartSessions.map((s) => s.distanceKm)
  );

  const previewManualXp = calculateOutdoorXp(
    selectedActivity,
    Math.max(0.1, Number(manualDistanceKm) || 0),
    Math.max(1, Number(manualDurationMin) || 0),
    manualEffort
  );

  return (
    <div className="space-y-6">
      {/* Consolidated 3-view Navigation + Local Sync Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-[#1a2742] bg-[#080d18] p-1 self-start">
          {(
            [
              { id: 'track', label: 'Track & Log' },
              { id: 'history', label: 'History & Summary' },
              { id: 'analytics', label: 'Analytics & Import' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subView === tab.id
                  ? 'bg-sky-500/15 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-400">
          Sync status:{' '}
          <span className="text-emerald-400 font-medium">
            Saved locally (cloud sync optional)
          </span>
        </p>
      </div>

      {/* VIEW 1: Track & Log */}
      {subView === 'track' && (
        <div className="space-y-6">
          {/* Choose an outdoor activity */}
          <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
            <h3 className="text-base font-semibold text-slate-100">
              Choose an outdoor activity
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Select your discipline for live tracking or manual logging. XP is awarded immediately on save.
            </p>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {ACTIVITIES.map((activity) => {
                const active = selectedActivity === activity;
                return (
                  <button
                    key={activity}
                    type="button"
                    onClick={() => setSelectedActivity(activity)}
                    className={`flex flex-col items-center justify-center gap-2 rounded-xl border px-3 py-4 text-xs font-medium transition-colors ${
                      active
                        ? 'border-sky-400 bg-sky-500/12 text-sky-300'
                        : 'border-[#1a2742] bg-[#070c17] text-slate-300 hover:border-[#2a406b] hover:text-slate-100'
                    }`}
                  >
                    <OutdoorActivityIcon
                      activity={activity}
                      className={`w-5 h-5 ${active ? 'text-sky-400' : 'text-slate-400'}`}
                    />
                    <span className="whitespace-nowrap">{ACTIVITY_LABELS[activity]}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Interactive Google Maps Outdoor Route Planner */}
          <OutdoorRouteMap
            selectedActivity={selectedActivity}
            onApplyDistanceKm={(km) => {
              const formatted = km.toFixed(1);
              setManualDistanceKm(formatted);
              setLiveDistanceKm(formatted);
              recalcPaceFromInputs(formatted, manualDurationMin);
            }}
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Live Session Tracker */}
            <section className="xl:col-span-5 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-100">Live Tracker</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {ACTIVITY_LABELS[selectedActivity]} · Awards XP locally on finish
                  </p>
                </div>
                <OutdoorActivityIcon
                  activity={selectedActivity}
                  className="w-5 h-5 text-sky-400"
                />
              </div>

              <div className="rounded-xl border border-[#16223a] bg-[#070c17] p-5 text-center">
                <div className="font-mono text-4xl font-semibold text-slate-100 tabular-nums">
                  {formatClock(liveSeconds)}
                </div>
                <p className="mt-2 text-xs text-slate-400 font-mono tabular-nums">
                  Est. pace:{' '}
                  {liveSeconds > 0 && Number(liveDistanceKm) > 0
                    ? formatPaceMinPerKm(liveSeconds / 60 / Number(liveDistanceKm))
                    : '--:-- min/km'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs text-slate-300 mb-1.5">Distance (km)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={liveDistanceKm}
                    onChange={(e) => setLiveDistanceKm(e.target.value)}
                    className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs text-slate-300 mb-1.5">
                    Perceived effort (1–10)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={liveEffort}
                    onChange={(e) =>
                      setLiveEffort(Math.min(10, Math.max(1, Number(e.target.value) || 5)))
                    }
                    className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setLiveRunning((r) => !r)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap"
                >
                  {liveRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      {liveSeconds > 0 ? 'Resume' : 'Start Session'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={liveSeconds === 0}
                  onClick={handleFinishLiveSession}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40 transition-colors whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5" />
                  Finish &amp; Claim XP
                </button>
              </div>
            </section>

            {/* Manual Log */}
            <section className="xl:col-span-7 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-100">Manual Log</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Log completed {ACTIVITY_LABELS[selectedActivity].toLowerCase()} sessions in minutes and min/km.
                  </p>
                </div>
                <span className="font-mono text-xs text-sky-400 tabular-nums whitespace-nowrap">
                  +{previewManualXp} XP
                </span>
              </div>

              <form onSubmit={handleManualSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block">
                    <span className="block text-xs text-slate-300 mb-1.5">
                      Distance (km)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      required
                      value={manualDistanceKm}
                      onChange={(e) => {
                        setManualDistanceKm(e.target.value);
                        recalcPaceFromInputs(e.target.value, manualDurationMin);
                      }}
                      className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-xs text-slate-300 mb-1.5">
                      Duration (minutes)
                    </span>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      required
                      value={manualDurationMin}
                      onChange={(e) => {
                        setManualDurationMin(e.target.value);
                        recalcPaceFromInputs(manualDistanceKm, e.target.value);
                      }}
                      className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-xs text-slate-300 mb-1.5">
                      Average pace (min/km)
                    </span>
                    <input
                      type="text"
                      value={manualPaceStr}
                      onChange={(e) => setManualPaceStr(e.target.value)}
                      placeholder="5:30"
                      className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
                    />
                  </label>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="perceived-effort-slider"
                      className="text-xs font-medium text-slate-300"
                    >
                      Perceived effort (1–10)
                    </label>
                    <span className="font-mono text-xs text-sky-400 tabular-nums">
                      {manualEffort} / 10
                    </span>
                  </div>
                  <input
                    id="perceived-effort-slider"
                    type="range"
                    min={1}
                    max={10}
                    value={manualEffort}
                    onChange={(e) => setManualEffort(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                    <span>1 · Easy recovery</span>
                    <span>5 · Moderate steady</span>
                    <span>10 · All-out sprint</span>
                  </div>
                </div>

                <label className="block">
                  <span className="block text-xs text-slate-300 mb-1.5">
                    Route / Notes (optional)
                  </span>
                  <input
                    type="text"
                    value={manualNotes}
                    onChange={(e) => setManualNotes(e.target.value)}
                    placeholder="e.g., Park 5K loop, felt strong on final km"
                    className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-slate-400">
                    Saved locally (cloud sync optional)
                  </span>
                  <button
                    type="submit"
                    className="rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    Log Session · +{previewManualXp} XP
                  </button>
                </div>
              </form>
            </section>
          </div>
        </div>
      )}

      {/* VIEW 2: History & Summary */}
      {subView === 'history' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-4">
              <span className="text-xs text-slate-400">Total Distance</span>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                {statsSummary.totalDist.toFixed(1)} km
              </p>
            </div>
            <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-4">
              <span className="text-xs text-slate-400">Total Time</span>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-100 tabular-nums">
                {statsSummary.totalMin} min
              </p>
            </div>
            <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-4">
              <span className="text-xs text-slate-400">Best Pace</span>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-sky-400 tabular-nums">
                {statsSummary.bestPace > 0
                  ? formatPaceMinPerKm(statsSummary.bestPace).replace(' min/km', '')
                  : '--:--'}
                <span className="text-xs font-normal text-slate-400 ml-1">min/km</span>
              </p>
            </div>
            <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-4">
              <span className="text-xs text-slate-400">Outdoor XP Earned</span>
              <p className="mt-1.5 font-mono text-2xl font-semibold text-emerald-400 tabular-nums">
                +{statsSummary.totalXp} XP
              </p>
            </div>
          </div>

          <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#16223a]">
              <div>
                <h3 className="text-base font-semibold text-slate-100">Session History</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {filteredHistory.length} recorded{' '}
                  {filteredHistory.length === 1 ? 'session' : 'sessions'} · Saved locally
                </p>
              </div>
              <select
                value={historyFilter}
                onChange={(e) =>
                  setHistoryFilter(e.target.value as 'all' | OutdoorActivityType)
                }
                aria-label="Filter outdoor sessions by sport"
                className="rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-xs text-slate-200 focus:border-sky-400 focus:outline-none self-start sm:self-auto"
              >
                <option value="all">All Activities</option>
                {ACTIVITIES.map((a) => (
                  <option key={a} value={a}>
                    {ACTIVITY_LABELS[a]}
                  </option>
                ))}
              </select>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-slate-400">
                  No outdoor sessions logged for this filter yet.
                </p>
                <button
                  type="button"
                  onClick={() => setSubView('track')}
                  className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                >
                  Log First Session
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#16223a] text-xs text-slate-400">
                      <th className="py-3 pr-4 font-medium">Activity</th>
                      <th className="py-3 px-3 font-medium">Date</th>
                      <th className="py-3 px-3 font-medium text-right">Distance</th>
                      <th className="py-3 px-3 font-medium text-right">Duration</th>
                      <th className="py-3 px-3 font-medium text-right">Avg Pace</th>
                      <th className="py-3 px-3 font-medium text-right">Effort</th>
                      <th className="py-3 px-3 font-medium text-right">XP</th>
                      <th className="py-3 pl-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#131f35] text-sm">
                    {filteredHistory.map((s) => (
                      <tr key={s.id} className="hover:bg-[#0e172a]/50">
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <OutdoorActivityIcon
                              activity={s.activity}
                              className="w-4 h-4 text-sky-400 shrink-0"
                            />
                            <div>
                              <span className="font-medium text-slate-100">
                                {ACTIVITY_LABELS[s.activity]}
                              </span>
                              {s.notes && (
                                <p className="text-xs text-slate-500 truncate max-w-[220px]">
                                  {s.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-xs text-slate-400 whitespace-nowrap">
                          {formatShortDate(s.loggedAt)}
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-right text-slate-200 whitespace-nowrap">
                          {s.distanceKm.toFixed(1)} km
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-right text-slate-200 whitespace-nowrap">
                          {s.durationMinutes} min
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-right text-slate-300 whitespace-nowrap">
                          {formatPaceMinPerKm(s.avgPaceMinPerKm)}
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-right text-slate-300 whitespace-nowrap">
                          {s.perceivedEffort}/10
                        </td>
                        <td className="py-3.5 px-3 font-mono tabular-nums text-right text-sky-400 whitespace-nowrap">
                          +{s.xpAwarded}
                        </td>
                        <td className="py-3.5 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteOutdoorSession(s.id)}
                            aria-label="Delete outdoor session"
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* VIEW 3: Analytics & Import */}
      {subView === 'analytics' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <section className="xl:col-span-7 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-100">
                  Recent Distance Trend
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Weekly target: {state.settings.weeklyDistanceGoalKm} km · Last{' '}
                  {recentChartSessions.length} sessions
                </p>
              </div>
              <span className="font-mono text-xs text-sky-400 tabular-nums">
                {statsSummary.totalDist.toFixed(1)} / {state.settings.weeklyDistanceGoalKm} km
              </span>
            </div>

            {recentChartSessions.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Log or import outdoor sessions to populate your distance trend.
              </p>
            ) : (
              <div className="pt-4">
                <div className="flex items-end gap-3 h-48 border-b border-[#16223a] pb-2">
                  {recentChartSessions.map((s) => {
                    const heightPct = Math.max(
                      12,
                      Math.round((s.distanceKm / maxChartDistance) * 100)
                    );
                    return (
                      <div
                        key={s.id}
                        className="flex-1 flex flex-col items-center justify-end h-full gap-1.5"
                      >
                        <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                          {s.distanceKm.toFixed(1)}
                        </span>
                        <div
                          className="w-full max-w-[44px] rounded-t-md bg-sky-500/80 hover:bg-sky-400 transition-colors"
                          style={{ height: `${heightPct}%` }}
                          title={`${ACTIVITY_LABELS[s.activity]}: ${s.distanceKm} km in ${s.durationMinutes} min`}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex gap-3 pt-2">
                  {recentChartSessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex-1 text-center text-[11px] text-slate-400 truncate"
                    >
                      {formatShortDate(s.loggedAt)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#16223a] space-y-2.5">
              <h4 className="text-xs font-semibold text-slate-300">Discipline Breakdown</h4>
              {sportBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500">No activities recorded yet.</p>
              ) : (
                sportBreakdown.map(([activity, info]) => {
                  const pct =
                    statsSummary.totalDist > 0
                      ? Math.round((info.distanceKm / statsSummary.totalDist) * 100)
                      : 0;
                  return (
                    <div key={activity} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-slate-200">
                          <OutdoorActivityIcon
                            activity={activity}
                            className="w-3.5 h-3.5 text-sky-400"
                          />
                          {ACTIVITY_LABELS[activity]} ({info.count})
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {info.distanceKm.toFixed(1)} km ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#131f38] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sky-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className="xl:col-span-5 rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-100">
                Import &amp; Export Data
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Import GPX, CSV, or JSON tracks directly in your browser. Sessions save locally and award XP without needing cloud sync.
              </p>
            </div>

            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".gpx,.csv,.json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors"
              >
                <Upload className="w-4 h-4" />
                Import GPX / CSV / JSON
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={state.outdoorSessions.length === 0}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#223456] bg-[#0f1a2f] px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 disabled:opacity-50 transition-colors"
              >
                <Download className="w-4 h-4" />
                Export Sessions as CSV
              </button>
            </div>

            <div className="rounded-lg border border-[#16223a] bg-[#070c17] p-4 text-xs text-slate-400 leading-relaxed">
              <p className="font-medium text-slate-200 mb-1">Local-First Storage</p>
              <p>
                Status: <span className="text-emerald-400">Saved locally (cloud sync optional)</span>. All manually logged, live-tracked, and imported outdoor activities immediately award XP to your Hunter profile.
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
