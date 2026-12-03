import { Bike, Footprints, Mountain, Trees, Waves } from 'lucide-react';
import type { OutdoorActivityType } from '../types/system';

export function RunningIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="15.5" cy="4.5" r="2" />
      <path d="M13.5 9.5 10 8l-2.5 2.5" />
      <path d="M13.5 9.5 16 12l3 0.5" />
      <path d="M13.5 9.5 11.5 14.5l3.5 2.5-1 4" />
      <path d="M11.5 14.5 8 17.5 4.5 17" />
    </svg>
  );
}

export function OutdoorActivityIcon({
  activity,
  className = 'w-5 h-5',
}: {
  activity: OutdoorActivityType;
  className?: string;
}) {
  switch (activity) {
    case 'running':
      return <RunningIcon className={className} />;
    case 'cycling':
      return <Bike className={className} />;
    case 'hiking':
      return <Mountain className={className} />;
    case 'walking':
      return <Footprints className={className} />;
    case 'swimming':
      return <Waves className={className} />;
    case 'trail':
      return <Trees className={className} />;
  }
}
