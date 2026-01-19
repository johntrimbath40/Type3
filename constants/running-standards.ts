// Running Standards based on race finish time distributions
// Times are in seconds for easier calculation
// Data modeled after average race finish times from major events

export interface RunningStandard {
  percentile: number;
  timeSeconds: number;
}

// 5K race times (general population who actually run 5Ks)
// Based on typical 5K race finish data
export const fiveKStandards: RunningStandard[] = [
  { percentile: 1, timeSeconds: 54 * 60 },      // 54:00 - slowest finishers
  { percentile: 5, timeSeconds: 45 * 60 },      // 45:00
  { percentile: 10, timeSeconds: 38 * 60 },     // 38:00
  { percentile: 20, timeSeconds: 32 * 60 },     // 32:00
  { percentile: 30, timeSeconds: 29 * 60 },     // 29:00
  { percentile: 40, timeSeconds: 27 * 60 },     // 27:00
  { percentile: 50, timeSeconds: 25 * 60 },     // 25:00 - median
  { percentile: 60, timeSeconds: 23 * 60 + 30 }, // 23:30
  { percentile: 70, timeSeconds: 22 * 60 },     // 22:00
  { percentile: 80, timeSeconds: 20 * 60 + 30 }, // 20:30
  { percentile: 90, timeSeconds: 19 * 60 },     // 19:00
  { percentile: 95, timeSeconds: 17 * 60 + 30 }, // 17:30
  { percentile: 99, timeSeconds: 15 * 60 },     // 15:00 - elite
];

// Mile times (general population who run timed miles)
export const mileStandards: RunningStandard[] = [
  { percentile: 1, timeSeconds: 12 * 60 },      // 12:00
  { percentile: 5, timeSeconds: 10 * 60 + 30 }, // 10:30
  { percentile: 10, timeSeconds: 9 * 60 + 30 }, // 9:30
  { percentile: 20, timeSeconds: 8 * 60 + 30 }, // 8:30
  { percentile: 30, timeSeconds: 8 * 60 },      // 8:00
  { percentile: 40, timeSeconds: 7 * 60 + 30 }, // 7:30
  { percentile: 50, timeSeconds: 7 * 60 },      // 7:00 - median
  { percentile: 60, timeSeconds: 6 * 60 + 40 }, // 6:40
  { percentile: 70, timeSeconds: 6 * 60 + 20 }, // 6:20
  { percentile: 80, timeSeconds: 6 * 60 },      // 6:00
  { percentile: 90, timeSeconds: 5 * 60 + 30 }, // 5:30
  { percentile: 95, timeSeconds: 5 * 60 },      // 5:00
  { percentile: 99, timeSeconds: 4 * 60 + 20 }, // 4:20 - elite
];

// Marathon times (based on major marathon finish data)
export const marathonStandards: RunningStandard[] = [
  { percentile: 1, timeSeconds: 6 * 3600 + 30 * 60 },   // 6:30:00
  { percentile: 5, timeSeconds: 5 * 3600 + 30 * 60 },   // 5:30:00
  { percentile: 10, timeSeconds: 5 * 3600 },            // 5:00:00
  { percentile: 20, timeSeconds: 4 * 3600 + 30 * 60 },  // 4:30:00
  { percentile: 30, timeSeconds: 4 * 3600 + 15 * 60 },  // 4:15:00
  { percentile: 40, timeSeconds: 4 * 3600 },            // 4:00:00
  { percentile: 50, timeSeconds: 3 * 3600 + 45 * 60 },  // 3:45:00 - median
  { percentile: 60, timeSeconds: 3 * 3600 + 30 * 60 },  // 3:30:00
  { percentile: 70, timeSeconds: 3 * 3600 + 20 * 60 },  // 3:20:00
  { percentile: 80, timeSeconds: 3 * 3600 + 10 * 60 },  // 3:10:00
  { percentile: 90, timeSeconds: 3 * 3600 },            // 3:00:00
  { percentile: 95, timeSeconds: 2 * 3600 + 50 * 60 },  // 2:50:00
  { percentile: 99, timeSeconds: 2 * 3600 + 30 * 60 },  // 2:30:00 - elite
];

// Half Marathon times
export const halfMarathonStandards: RunningStandard[] = [
  { percentile: 1, timeSeconds: 3 * 3600 + 15 * 60 },   // 3:15:00
  { percentile: 5, timeSeconds: 2 * 3600 + 45 * 60 },   // 2:45:00
  { percentile: 10, timeSeconds: 2 * 3600 + 30 * 60 },  // 2:30:00
  { percentile: 20, timeSeconds: 2 * 3600 + 15 * 60 },  // 2:15:00
  { percentile: 30, timeSeconds: 2 * 3600 + 5 * 60 },   // 2:05:00
  { percentile: 40, timeSeconds: 2 * 3600 },            // 2:00:00
  { percentile: 50, timeSeconds: 1 * 3600 + 52 * 60 },  // 1:52:00 - median
  { percentile: 60, timeSeconds: 1 * 3600 + 45 * 60 },  // 1:45:00
  { percentile: 70, timeSeconds: 1 * 3600 + 38 * 60 },  // 1:38:00
  { percentile: 80, timeSeconds: 1 * 3600 + 32 * 60 },  // 1:32:00
  { percentile: 90, timeSeconds: 1 * 3600 + 25 * 60 },  // 1:25:00
  { percentile: 95, timeSeconds: 1 * 3600 + 18 * 60 },  // 1:18:00
  { percentile: 99, timeSeconds: 1 * 3600 + 8 * 60 },   // 1:08:00 - elite
];

// 10K times
export const tenKStandards: RunningStandard[] = [
  { percentile: 1, timeSeconds: 80 * 60 },      // 1:20:00
  { percentile: 5, timeSeconds: 70 * 60 },      // 1:10:00
  { percentile: 10, timeSeconds: 62 * 60 },     // 1:02:00
  { percentile: 20, timeSeconds: 55 * 60 },     // 55:00
  { percentile: 30, timeSeconds: 52 * 60 },     // 52:00
  { percentile: 40, timeSeconds: 49 * 60 },     // 49:00
  { percentile: 50, timeSeconds: 46 * 60 },     // 46:00 - median
  { percentile: 60, timeSeconds: 44 * 60 },     // 44:00
  { percentile: 70, timeSeconds: 42 * 60 },     // 42:00
  { percentile: 80, timeSeconds: 40 * 60 },     // 40:00
  { percentile: 90, timeSeconds: 37 * 60 },     // 37:00
  { percentile: 95, timeSeconds: 34 * 60 },     // 34:00
  { percentile: 99, timeSeconds: 30 * 60 },     // 30:00 - elite
];

export type RaceType = '5k' | 'mile' | '10k' | 'halfmarathon' | 'marathon';

export function getStandardsForRace(race: RaceType): RunningStandard[] {
  switch (race) {
    case '5k':
      return fiveKStandards;
    case 'mile':
      return mileStandards;
    case '10k':
      return tenKStandards;
    case 'halfmarathon':
      return halfMarathonStandards;
    case 'marathon':
      return marathonStandards;
    default:
      return fiveKStandards;
  }
}

// Parse time string (e.g., "21:32" or "3:45:00") to seconds
export function parseTimeToSeconds(timeStr: string): number {
  const parts = timeStr.split(':').map(Number);
  if (parts.length === 2) {
    // MM:SS format
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    // HH:MM:SS format
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

// Format seconds to readable time string
export function formatSecondsToTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

// Get running performance level based on percentile
export function getRunningPerformanceLevel(percentile: number): {
  level: string;
  color: string;
  description: string;
} {
  if (percentile >= 99) {
    return { level: 'Elite Runner', color: '#FFD700', description: 'Competitive athlete' };
  } else if (percentile >= 95) {
    return { level: 'Very Fast', color: '#C0C0C0', description: 'Serious runner' };
  } else if (percentile >= 80) {
    return { level: 'Fast', color: '#CD7F32', description: 'Strong recreational runner' };
  } else if (percentile >= 50) {
    return { level: 'Good', color: '#4a9f6e', description: 'Above average pace' };
  } else if (percentile >= 20) {
    return { level: 'Average', color: '#3b82f6', description: 'Typical finisher' };
  } else {
    return { level: 'Participant', color: '#a8b2c1', description: 'Finishing is winning' };
  }
}
