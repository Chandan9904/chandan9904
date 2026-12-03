import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, RotateCcw, Upload, User } from 'lucide-react';
import { useSystem } from '../../context/SystemContext';

interface SettingsViewProps {
  onOpenProfile: () => void;
}

export function SettingsView({ onOpenProfile }: SettingsViewProps) {
  const {
    state,
    updateSettings,
    exportFullSave,
    importFullSave,
    resetAllData,
    addToast,
  } = useSystem();

  const [focusMinutes, setFocusMinutes] = useState(state.settings.focusMinutes);
  const [shortBreakMinutes, setShortBreakMinutes] = useState(state.settings.shortBreakMinutes);
  const [longBreakMinutes, setLongBreakMinutes] = useState(state.settings.longBreakMinutes);
  const [weeklyDistanceGoalKm, setWeeklyDistanceGoalKm] = useState(
    state.settings.weeklyDistanceGoalKm
  );
  const [soundEnabled, setSoundEnabled] = useState(state.settings.soundEnabled);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const importRef = useRef<HTMLInputElement | null>(null);

  const handleSavePrefs = (e: FormEvent) => {
    e.preventDefault();
    updateSettings({
      focusMinutes: Math.min(90, Math.max(5, focusMinutes)),
      shortBreakMinutes: Math.min(30, Math.max(1, shortBreakMinutes)),
      longBreakMinutes: Math.min(60, Math.max(5, longBreakMinutes)),
      weeklyDistanceGoalKm: Math.min(300, Math.max(1, weeklyDistanceGoalKm)),
      soundEnabled,
    });
  };

  const handleDownloadBackup = () => {
    const json = exportFullSave();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'system9904-save.json';
    a.click();
    URL.revokeObjectURL(url);
    addToast('Backup exported', 'Full player save downloaded as JSON.', 'success');
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    importFullSave(text);
    if (importRef.current) importRef.current.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-semibold text-slate-100">Settings</h2>
        <p className="text-sm text-slate-400 mt-1">
          Configure timers, weekly goals, player details, and local backup files.
        </p>
      </div>

      {/* Player Profile shortcut */}
      <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-slate-100">Player Profile</h3>
          <p className="text-xs text-slate-400 mt-1">
            {state.profile.name} · {state.profile.goal} · {state.profile.equipment}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenProfile}
          className="inline-flex items-center gap-2 rounded-lg border border-[#223456] bg-[#0f1a2f] px-4 py-2 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <User className="w-4 h-4" />
          Edit Profile
        </button>
      </section>

      {/* Timer & Goal Preferences */}
      <form
        onSubmit={handleSavePrefs}
        className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5"
      >
        <h3 className="text-base font-semibold text-slate-100">Timers &amp; Training Goals</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="block">
            <span className="block text-xs text-slate-300 mb-1.5">Focus (min)</span>
            <input
              type="number"
              min={5}
              max={90}
              value={focusMinutes}
              onChange={(e) => setFocusMinutes(Number(e.target.value) || 25)}
              className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs text-slate-300 mb-1.5">Short Break (min)</span>
            <input
              type="number"
              min={1}
              max={30}
              value={shortBreakMinutes}
              onChange={(e) => setShortBreakMinutes(Number(e.target.value) || 5)}
              className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs text-slate-300 mb-1.5">Long Break (min)</span>
            <input
              type="number"
              min={5}
              max={60}
              value={longBreakMinutes}
              onChange={(e) => setLongBreakMinutes(Number(e.target.value) || 15)}
              className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="block text-xs text-slate-300 mb-1.5">Weekly Outdoor Goal (km)</span>
            <input
              type="number"
              min={1}
              max={300}
              value={weeklyDistanceGoalKm}
              onChange={(e) => setWeeklyDistanceGoalKm(Number(e.target.value) || 25)}
              className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm font-mono tabular-nums text-slate-100 focus:border-sky-400 focus:outline-none"
            />
          </label>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(e) => setSoundEnabled(e.target.checked)}
            className="h-4 w-4 rounded border-[#223456] bg-[#070c17] accent-sky-400"
          />
          <span className="text-sm text-slate-300">
            Play subtle completion chime when Pomodoro timer finishes
          </span>
        </label>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="rounded-lg bg-sky-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* Storage, Sync & Data Management */}
      <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-100">Storage &amp; Data Backup</h3>
          <p className="text-xs text-slate-400 mt-1">
            Sync status:{' '}
            <span className="text-emerald-400 font-medium">
              Saved locally (cloud sync optional)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 rounded-lg border border-[#223456] bg-[#0f1a2f] px-4 py-2 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export Save JSON
          </button>

          <input
            ref={importRef}
            type="file"
            accept=".json"
            onChange={handleImportBackup}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#223456] bg-[#0f1a2f] px-4 py-2 text-xs font-medium text-slate-200 hover:border-sky-500/40 hover:text-sky-300 transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            Import Save JSON
          </button>

          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Local Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmingReset(false);
                }}
                className="rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-400 transition-colors whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="rounded-lg border border-[#223456] px-3.5 py-2 text-xs text-slate-300 hover:bg-slate-800 whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
