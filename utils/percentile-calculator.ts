// Percentile Calculator Utility
// Calculates what percentile a lift or run time falls into

import {
  StrengthStandard,
  getStandardsForLift,
  LiftType,
  getPerformanceLevel,
} from '@/constants/strength-standards';

import {
  RunningStandard,
  getStandardsForRace,
  RaceType,
  parseTimeToSeconds,
  getRunningPerformanceLevel,
} from '@/constants/running-standards';

export interface PercentileResult {
  percentile: number;
  level: string;
  levelColor: string;
  description: string;
  message: string;
}

// Linear interpolation helper
function lerp(x: number, x1: number, x2: number, y1: number, y2: number): number {
  if (x2 === x1) return y1;
  return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
}

// Calculate strength percentile for a given lift, weight lifted, and bodyweight
export function calculateStrengthPercentile(
  lift: LiftType,
  weightLifted: number,
  bodyweight: number
): PercentileResult {
  const standards = getStandardsForLift(lift);

  // Find the two bodyweight brackets to interpolate between
  let lowerStandard: StrengthStandard | null = null;
  let upperStandard: StrengthStandard | null = null;

  for (let i = 0; i < standards.length; i++) {
    if (standards[i].bodyweight <= bodyweight) {
      lowerStandard = standards[i];
    }
    if (standards[i].bodyweight >= bodyweight && !upperStandard) {
      upperStandard = standards[i];
      break;
    }
  }

  // Edge cases: bodyweight outside range
  if (!lowerStandard) lowerStandard = standards[0];
  if (!upperStandard) upperStandard = standards[standards.length - 1];

  // Interpolate the percentile thresholds for this bodyweight
  const interpolatedThresholds: { [key: number]: number } = {};
  const percentileKeys = [5, 20, 50, 80, 95, 99] as const;

  for (const p of percentileKeys) {
    if (lowerStandard.bodyweight === upperStandard.bodyweight) {
      interpolatedThresholds[p] = lowerStandard.percentiles[p];
    } else {
      interpolatedThresholds[p] = lerp(
        bodyweight,
        lowerStandard.bodyweight,
        upperStandard.bodyweight,
        lowerStandard.percentiles[p],
        upperStandard.percentiles[p]
      );
    }
  }

  // Calculate the percentile based on weight lifted
  let percentile: number;

  if (weightLifted <= interpolatedThresholds[5]) {
    // Below 5th percentile
    percentile = Math.max(1, lerp(weightLifted, 0, interpolatedThresholds[5], 1, 5));
  } else if (weightLifted >= interpolatedThresholds[99]) {
    // Above 99th percentile
    const extraAbove99 = (weightLifted - interpolatedThresholds[99]) / interpolatedThresholds[99];
    percentile = Math.min(99.9, 99 + extraAbove99 * 0.9);
  } else {
    // Between known percentiles - find the bracket
    const sortedPercentiles = percentileKeys.filter(p => p <= 99);
    for (let i = 0; i < sortedPercentiles.length - 1; i++) {
      const lowerP = sortedPercentiles[i];
      const upperP = sortedPercentiles[i + 1];
      if (weightLifted >= interpolatedThresholds[lowerP] && weightLifted < interpolatedThresholds[upperP]) {
        percentile = lerp(
          weightLifted,
          interpolatedThresholds[lowerP],
          interpolatedThresholds[upperP],
          lowerP,
          upperP
        );
        break;
      }
    }
    percentile = percentile! || 50;
  }

  // Round to one decimal place
  percentile = Math.round(percentile * 10) / 10;

  const performanceLevel = getPerformanceLevel(percentile);

  return {
    percentile,
    level: performanceLevel.level,
    levelColor: performanceLevel.color,
    description: performanceLevel.description,
    message: `You're stronger than ${Math.round(percentile)}% of people at your bodyweight`,
  };
}

// Calculate running percentile for a given race and time
export function calculateRunningPercentile(
  race: RaceType,
  timeString: string
): PercentileResult {
  const standards = getStandardsForRace(race);
  const timeSeconds = parseTimeToSeconds(timeString);

  // For running, lower time = better (reverse of strength)
  // Find where this time falls in the distribution

  let percentile: number;

  // Find the bracket
  let lowerStandard: RunningStandard | null = null;
  let upperStandard: RunningStandard | null = null;

  // Standards are sorted by percentile ascending, but time descending (slower times = lower percentile)
  for (let i = 0; i < standards.length; i++) {
    // Note: lower time = higher percentile for running
    if (timeSeconds <= standards[i].timeSeconds) {
      upperStandard = standards[i];
      if (i > 0) {
        lowerStandard = standards[i - 1];
      }
    }
  }

  if (!upperStandard) {
    // Time is slower than worst percentile - very slow
    const slowest = standards[0];
    const extraTime = (timeSeconds - slowest.timeSeconds) / slowest.timeSeconds;
    percentile = Math.max(0.1, slowest.percentile - extraTime * 10);
  } else if (!lowerStandard) {
    // Time is faster than the lowest bracket
    percentile = upperStandard.percentile;
    // If faster than 99th percentile, calculate extra
    if (upperStandard.percentile >= 99 && timeSeconds < upperStandard.timeSeconds) {
      const improvement = (upperStandard.timeSeconds - timeSeconds) / upperStandard.timeSeconds;
      percentile = Math.min(99.9, 99 + improvement * 0.9);
    }
  } else {
    // Interpolate between brackets
    // Remember: faster time = higher percentile
    percentile = lerp(
      timeSeconds,
      upperStandard.timeSeconds,
      lowerStandard.timeSeconds,
      upperStandard.percentile,
      lowerStandard.percentile
    );
  }

  // Round to one decimal place
  percentile = Math.round(percentile * 10) / 10;

  const performanceLevel = getRunningPerformanceLevel(percentile);

  return {
    percentile,
    level: performanceLevel.level,
    levelColor: performanceLevel.color,
    description: performanceLevel.description,
    message: `You're faster than ${Math.round(percentile)}% of runners`,
  };
}

// Determine if a challenge is strength-based
export function isStrengthChallenge(challengeName: string): LiftType | null {
  const name = challengeName.toLowerCase();
  if (name.includes('bench')) return 'bench';
  if (name.includes('squat')) return 'squat';
  if (name.includes('deadlift')) return 'deadlift';
  if (name.includes('pull-up') || name.includes('pullup')) return 'pullups';
  if (name.includes('push-up') || name.includes('pushup')) return 'pushups';
  return null;
}

// Determine if a challenge is running-based
export function isRunningChallenge(challengeName: string): RaceType | null {
  const name = challengeName.toLowerCase();
  if (name.includes('5k')) return '5k';
  if (name.includes('mile') && !name.includes('marathon')) return 'mile';
  if (name.includes('10k')) return '10k';
  if (name.includes('half') && name.includes('marathon')) return 'halfmarathon';
  if (name.includes('marathon')) return 'marathon';
  return null;
}

// Extract numeric value from challenge metric
export function extractNumericValue(metric: string): number {
  // Handle different formats: "315 lbs", "21:32", "15 reps", "<20 min"
  const cleanMetric = metric.replace(/[<>]/g, '').trim();

  // Check if it's a time format (contains ":")
  if (cleanMetric.includes(':')) {
    return parseTimeToSeconds(cleanMetric);
  }

  // Extract first number from string
  const match = cleanMetric.match(/[\d.]+/);
  return match ? parseFloat(match[0]) : 0;
}
