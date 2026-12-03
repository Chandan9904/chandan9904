import { Dumbbell, Mountain } from 'lucide-react';
import type { TrainingSubTab } from '../../types/system';
import { FitnessSubView } from './FitnessSubView';
import { OutdoorSportsSubView } from './OutdoorSportsSubView';

interface TrainingViewProps {
  activeSubTab: TrainingSubTab;
  onChangeSubTab: (sub: TrainingSubTab) => void;
}

export function TrainingView({ activeSubTab, onChangeSubTab }: TrainingViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#16223a] pb-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">Training</h2>
          <p className="text-sm text-slate-400 mt-1">
            Generate personalized strength sessions, log gym workouts, or track outdoor sports locally.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#1a2742] bg-[#080d18] p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onChangeSubTab('fitness')}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeSubTab === 'fitness'
                ? 'bg-sky-500/15 text-sky-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" />
            Fitness
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('outdoor')}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeSubTab === 'outdoor'
                ? 'bg-sky-500/15 text-sky-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Mountain className="w-3.5 h-3.5" />
            Outdoor sports
          </button>
        </div>
      </div>

      {activeSubTab === 'fitness' ? <FitnessSubView /> : <OutdoorSportsSubView />}
    </div>
  );
}
