// Strength Standards based on population data (similar to Symmetric Strength / Strength Level)
// Values are in pounds (lbs)
// Percentiles represent performance levels compared to general population

export interface StrengthStandard {
  bodyweight: number;
  percentiles: {
    5: number;   // Untrained
    20: number;  // Novice
    50: number;  // Intermediate
    80: number;  // Advanced
    95: number;  // Elite
    99: number;  // World Class
  };
}

// Bench Press standards by bodyweight (male)
export const benchPressStandards: StrengthStandard[] = [
  { bodyweight: 120, percentiles: { 5: 55, 20: 85, 50: 115, 80: 155, 95: 195, 99: 235 } },
  { bodyweight: 140, percentiles: { 5: 70, 20: 100, 50: 135, 80: 185, 95: 230, 99: 275 } },
  { bodyweight: 160, percentiles: { 5: 85, 20: 120, 50: 160, 80: 215, 95: 270, 99: 320 } },
  { bodyweight: 180, percentiles: { 5: 100, 20: 140, 50: 185, 80: 250, 95: 315, 99: 365 } },
  { bodyweight: 200, percentiles: { 5: 115, 20: 160, 50: 210, 80: 280, 95: 350, 99: 405 } },
  { bodyweight: 220, percentiles: { 5: 125, 20: 175, 50: 230, 80: 305, 95: 380, 99: 440 } },
  { bodyweight: 240, percentiles: { 5: 135, 20: 190, 50: 250, 80: 330, 95: 405, 99: 470 } },
  { bodyweight: 260, percentiles: { 5: 145, 20: 200, 50: 265, 80: 350, 95: 425, 99: 495 } },
  { bodyweight: 280, percentiles: { 5: 150, 20: 210, 50: 280, 80: 365, 95: 445, 99: 515 } },
];

// Squat standards by bodyweight (male)
export const squatStandards: StrengthStandard[] = [
  { bodyweight: 120, percentiles: { 5: 75, 20: 115, 50: 160, 80: 220, 95: 280, 99: 340 } },
  { bodyweight: 140, percentiles: { 5: 95, 20: 140, 50: 195, 80: 265, 95: 335, 99: 405 } },
  { bodyweight: 160, percentiles: { 5: 115, 20: 165, 50: 230, 80: 310, 95: 395, 99: 475 } },
  { bodyweight: 180, percentiles: { 5: 135, 20: 195, 50: 265, 80: 360, 95: 455, 99: 545 } },
  { bodyweight: 200, percentiles: { 5: 155, 20: 220, 50: 300, 80: 405, 95: 510, 99: 610 } },
  { bodyweight: 220, percentiles: { 5: 170, 20: 245, 50: 330, 80: 445, 95: 560, 99: 665 } },
  { bodyweight: 240, percentiles: { 5: 185, 20: 265, 50: 360, 80: 480, 95: 600, 99: 715 } },
  { bodyweight: 260, percentiles: { 5: 200, 20: 285, 50: 385, 80: 510, 95: 635, 99: 755 } },
  { bodyweight: 280, percentiles: { 5: 210, 20: 300, 50: 405, 80: 535, 95: 665, 99: 790 } },
];

// Deadlift standards by bodyweight (male)
export const deadliftStandards: StrengthStandard[] = [
  { bodyweight: 120, percentiles: { 5: 95, 20: 140, 50: 195, 80: 265, 95: 335, 99: 405 } },
  { bodyweight: 140, percentiles: { 5: 115, 20: 170, 50: 235, 80: 320, 95: 405, 99: 485 } },
  { bodyweight: 160, percentiles: { 5: 140, 20: 200, 50: 280, 80: 375, 95: 475, 99: 565 } },
  { bodyweight: 180, percentiles: { 5: 165, 20: 235, 50: 320, 80: 430, 95: 545, 99: 650 } },
  { bodyweight: 200, percentiles: { 5: 185, 20: 265, 50: 365, 80: 485, 95: 610, 99: 725 } },
  { bodyweight: 220, percentiles: { 5: 205, 20: 295, 50: 400, 80: 530, 95: 665, 99: 790 } },
  { bodyweight: 240, percentiles: { 5: 225, 20: 320, 50: 435, 80: 575, 95: 715, 99: 850 } },
  { bodyweight: 260, percentiles: { 5: 240, 20: 345, 50: 465, 80: 615, 95: 760, 99: 900 } },
  { bodyweight: 280, percentiles: { 5: 255, 20: 365, 50: 490, 80: 645, 95: 800, 99: 945 } },
];

// Pull-ups standards (reps, not weight-adjusted the same way)
export const pullUpStandards: StrengthStandard[] = [
  { bodyweight: 120, percentiles: { 5: 1, 20: 5, 50: 10, 80: 17, 95: 23, 99: 30 } },
  { bodyweight: 140, percentiles: { 5: 1, 20: 4, 50: 9, 80: 15, 95: 22, 99: 28 } },
  { bodyweight: 160, percentiles: { 5: 0, 20: 3, 50: 8, 80: 14, 95: 20, 99: 26 } },
  { bodyweight: 180, percentiles: { 5: 0, 20: 3, 50: 7, 80: 13, 95: 18, 99: 24 } },
  { bodyweight: 200, percentiles: { 5: 0, 20: 2, 50: 6, 80: 11, 95: 16, 99: 22 } },
  { bodyweight: 220, percentiles: { 5: 0, 20: 2, 50: 5, 80: 10, 95: 15, 99: 20 } },
  { bodyweight: 240, percentiles: { 5: 0, 20: 1, 50: 4, 80: 9, 95: 13, 99: 18 } },
  { bodyweight: 260, percentiles: { 5: 0, 20: 1, 50: 4, 80: 8, 95: 12, 99: 16 } },
  { bodyweight: 280, percentiles: { 5: 0, 20: 1, 50: 3, 80: 7, 95: 11, 99: 15 } },
];

// Push-ups standards (reps in one set)
export const pushUpStandards: StrengthStandard[] = [
  { bodyweight: 120, percentiles: { 5: 5, 20: 20, 50: 40, 80: 60, 95: 80, 99: 100 } },
  { bodyweight: 140, percentiles: { 5: 5, 20: 18, 50: 38, 80: 58, 95: 78, 99: 98 } },
  { bodyweight: 160, percentiles: { 5: 4, 20: 16, 50: 35, 80: 55, 95: 75, 99: 95 } },
  { bodyweight: 180, percentiles: { 5: 4, 20: 15, 50: 32, 80: 52, 95: 72, 99: 92 } },
  { bodyweight: 200, percentiles: { 5: 3, 20: 13, 50: 30, 80: 48, 95: 68, 99: 88 } },
  { bodyweight: 220, percentiles: { 5: 3, 20: 12, 50: 27, 80: 45, 95: 64, 99: 84 } },
  { bodyweight: 240, percentiles: { 5: 2, 20: 10, 50: 25, 80: 42, 95: 60, 99: 80 } },
  { bodyweight: 260, percentiles: { 5: 2, 20: 9, 50: 22, 80: 38, 95: 56, 99: 75 } },
  { bodyweight: 280, percentiles: { 5: 2, 20: 8, 50: 20, 80: 35, 95: 52, 99: 70 } },
];

export type LiftType = 'bench' | 'squat' | 'deadlift' | 'pullups' | 'pushups';

export function getStandardsForLift(lift: LiftType): StrengthStandard[] {
  switch (lift) {
    case 'bench':
      return benchPressStandards;
    case 'squat':
      return squatStandards;
    case 'deadlift':
      return deadliftStandards;
    case 'pullups':
      return pullUpStandards;
    case 'pushups':
      return pushUpStandards;
    default:
      return benchPressStandards;
  }
}

// Get performance level label based on percentile
export function getPerformanceLevel(percentile: number): {
  level: string;
  color: string;
  description: string;
} {
  if (percentile >= 99) {
    return { level: 'World Class', color: '#FFD700', description: 'Top 1% globally' };
  } else if (percentile >= 95) {
    return { level: 'Elite', color: '#C0C0C0', description: 'Competitive athlete level' };
  } else if (percentile >= 80) {
    return { level: 'Advanced', color: '#CD7F32', description: 'Serious lifter' };
  } else if (percentile >= 50) {
    return { level: 'Intermediate', color: '#4a9f6e', description: 'Above average' };
  } else if (percentile >= 20) {
    return { level: 'Novice', color: '#3b82f6', description: 'Building foundation' };
  } else {
    return { level: 'Beginner', color: '#a8b2c1', description: 'Just starting out' };
  }
}
