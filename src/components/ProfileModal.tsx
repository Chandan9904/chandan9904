import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useSystem } from '../context/SystemContext';
import type { PlayerProfile } from '../types/system';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const { state, updateProfile } = useSystem();
  const [form, setForm] = useState<PlayerProfile>(state.profile);

  useEffect(() => {
    if (open) {
      setForm(state.profile);
    }
  }, [open, state.profile]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateProfile({
      ...form,
      name: form.name.trim() || 'Hunter 9904',
      title: form.title.trim() || 'Awakened Player',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#1e2d4a] bg-[#0b1220] shadow-2xl shadow-black/60 overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#1a2742] px-6 py-4">
          <div>
            <h2
              id="profile-modal-title"
              className="text-lg font-semibold text-slate-100"
            >
              Player Profile
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Used by Training -&gt; Fitness to personalize sessions locally.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800/80 hover:text-slate-100 transition-colors"
            aria-label="Close player profile"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Player Name
              </span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                placeholder="Hunter 9904"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Title
              </span>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
                placeholder="Awakened Player"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Primary Goal
              </span>
              <select
                value={form.goal}
                onChange={(e) =>
                  setForm({ ...form, goal: e.target.value as PlayerProfile['goal'] })
                }
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="Balanced Hunter">Balanced Hunter</option>
                <option value="Strength & Hypertrophy">Strength &amp; Hypertrophy</option>
                <option value="Endurance & Running">Endurance &amp; Running</option>
                <option value="Fat Loss & Conditioning">Fat Loss &amp; Conditioning</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Experience Level
              </span>
              <select
                value={form.experience}
                onChange={(e) =>
                  setForm({
                    ...form,
                    experience: e.target.value as PlayerProfile['experience'],
                  })
                }
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Equipment Access
              </span>
              <select
                value={form.equipment}
                onChange={(e) =>
                  setForm({
                    ...form,
                    equipment: e.target.value as PlayerProfile['equipment'],
                  })
                }
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
              >
                <option value="Full Gym">Full Gym</option>
                <option value="Dumbbells & Bench">Dumbbells &amp; Bench</option>
                <option value="Home Bar & Rack">Home Bar &amp; Rack</option>
                <option value="Bodyweight">Bodyweight</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">
                Training Days / Week
              </span>
              <input
                type="number"
                min={1}
                max={7}
                value={form.trainingDaysPerWeek}
                onChange={(e) =>
                  setForm({
                    ...form,
                    trainingDaysPerWeek: Math.min(7, Math.max(1, Number(e.target.value) || 1)),
                  })
                }
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 font-mono tabular-nums focus:border-sky-400 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">Age</span>
              <input
                type="number"
                min={13}
                max={99}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: Number(e.target.value) || 20 })}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 font-mono tabular-nums focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">Weight (kg)</span>
              <input
                type="number"
                min={30}
                max={250}
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) || 70 })}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 font-mono tabular-nums focus:border-sky-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-300 mb-1.5">Height (cm)</span>
              <input
                type="number"
                min={120}
                max={230}
                value={form.heightCm}
                onChange={(e) => setForm({ ...form, heightCm: Number(e.target.value) || 175 })}
                className="w-full rounded-lg border border-[#1e2d4a] bg-[#070c17] px-3 py-2 text-sm text-slate-100 font-mono tabular-nums focus:border-sky-400 focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#1a2742]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1e2d4a] px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/70 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
