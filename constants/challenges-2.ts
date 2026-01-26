// Type3 - 100 Challenges
// Complete challenge database with difficulty ratings and proof types
// Organized by event type, ordered by difficulty, alternating categories
// IMPORTANT: IDs are stable identifiers - never change them!

export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Elite';
export type ProofType = 'video' | 'screenshot';
export type Category = 'Strength' | 'Endurance' | 'Calisthenics' | 'Explosive' | 'Acrobatics';

export interface Challenge {
  id: string;
  name: string;
  icon: string;
  category: Category;
  difficulty: Difficulty;
  description: string;
  targetOpen: string; // Target for Open division
  targetWomens: string; // Target for Women's division
  proofType: ProofType;
}

export const challenges: Challenge[] = [
  // ==========================================
  // PULL-UPS (Calisthenics) - Beginner to Elite
  // ==========================================
  {
    id: '45',
    name: '5 Pull-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Beginner',
    description: 'Complete 5 strict pull-ups. Chin over bar.',
    targetOpen: '5 reps',
    targetWomens: '3 reps',
    proofType: 'video',
  },
  {
    id: '46',
    name: '10 Pull-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Beginner',
    description: 'Complete 10 strict pull-ups without dropping.',
    targetOpen: '10 reps',
    targetWomens: '7 reps',
    proofType: 'video',
  },
  {
    id: '44',
    name: '20 Pull-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Intermediate',
    description: 'Complete 20 strict pull-ups without dropping from the bar.',
    targetOpen: '20 reps',
    targetWomens: '12 reps',
    proofType: 'video',
  },
  {
    id: '47',
    name: '30 Pull-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete 30 strict pull-ups without dropping. Endurance grip.',
    targetOpen: '30 reps',
    targetWomens: '20 reps',
    proofType: 'video',
  },

  // ==========================================
  // RUNNING - SHORT DISTANCES (Endurance)
  // ==========================================
  {
    id: '7',
    name: '5K Finisher',
    icon: '🏃',
    category: 'Endurance',
    difficulty: 'Beginner',
    description: 'Complete a 5K race: 3.1 miles. Everyone starts somewhere.',
    targetOpen: 'Finisher',
    targetWomens: 'Finisher',
    proofType: 'screenshot',
  },
  {
    id: '8',
    name: '10K Finisher',
    icon: '🏃',
    category: 'Endurance',
    difficulty: 'Intermediate',
    description: 'Complete a 10K race: 6.2 miles.',
    targetOpen: 'Finisher',
    targetWomens: 'Finisher',
    proofType: 'screenshot',
  },
  {
    id: '5',
    name: 'Half Marathon Finisher',
    icon: '🏃',
    category: 'Endurance',
    difficulty: 'Intermediate',
    description: 'Complete a half marathon: 13.1 miles.',
    targetOpen: 'Finisher',
    targetWomens: 'Finisher',
    proofType: 'screenshot',
  },
  {
    id: '4',
    name: 'Marathon Finisher',
    icon: '🏃',
    category: 'Endurance',
    difficulty: 'Advanced',
    description: 'Complete a full marathon: 26.2 miles of grit.',
    targetOpen: 'Finisher',
    targetWomens: 'Finisher',
    proofType: 'screenshot',
  },

  // ==========================================
  // BENCH PRESS (Strength) - Beginner to Elite
  // ==========================================
  {
    id: '37',
    name: '135lb Bench Press',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Beginner',
    description: 'Bench press 135 lbs (1 plate per side) for one rep. Wrist wraps permitted.',
    targetOpen: '135 lbs',
    targetWomens: '85 lbs',
    proofType: 'video',
  },
  {
    id: '36',
    name: '225lb Bench Press',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Intermediate',
    description: 'Bench press 225 lbs (2 plates per side) for one rep. Wrist wraps permitted.',
    targetOpen: '225 lbs',
    targetWomens: '135 lbs',
    proofType: 'video',
  },
  {
    id: '35',
    name: '275lb Bench Press',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Bench press 275 lbs for one rep. Wrist wraps permitted.',
    targetOpen: '275 lbs',
    targetWomens: '165 lbs',
    proofType: 'video',
  },
  {
    id: '34',
    name: '315lb Bench Press',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Bench press 315 lbs (3 plates per side) for one rep. Wrist wraps permitted.',
    targetOpen: '315 lbs',
    targetWomens: '185 lbs',
    proofType: 'video',
  },
  {
    id: '33',
    name: '365lb Bench Press',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Bench press 365 lbs for one rep. Wrist wraps permitted.',
    targetOpen: '365 lbs',
    targetWomens: '225 lbs',
    proofType: 'video',
  },

  // ==========================================
  // PUSH-UPS (Calisthenics)
  // ==========================================
  {
    id: '55',
    name: '50 Push-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Beginner',
    description: 'Complete 50 push-ups in one set.',
    targetOpen: '50 reps',
    targetWomens: '30 reps',
    proofType: 'video',
  },
  {
    id: '54',
    name: '75 Push-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Intermediate',
    description: 'Complete 75 push-ups in one set.',
    targetOpen: '75 reps',
    targetWomens: '50 reps',
    proofType: 'video',
  },
  {
    id: '53',
    name: '100 Push-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete 100 push-ups in one set.',
    targetOpen: '100 reps',
    targetWomens: '75 reps',
    proofType: 'video',
  },
  {
    id: '56',
    name: 'One-Arm Push-up',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete one strict push-up on each arm.',
    targetOpen: '1 each arm',
    targetWomens: '1 each arm',
    proofType: 'video',
  },

  // ==========================================
  // BOX JUMPS (Explosive)
  // ==========================================
  {
    id: '64',
    name: '36-inch Box Jump',
    icon: '📦',
    category: 'Explosive',
    difficulty: 'Intermediate',
    description: 'Jump onto a 36-inch box from a standing position.',
    targetOpen: '36 inches',
    targetWomens: '30 inches',
    proofType: 'video',
  },
  {
    id: '63',
    name: '48-inch Box Jump',
    icon: '📦',
    category: 'Explosive',
    difficulty: 'Advanced',
    description: 'Jump onto a 48-inch box from a standing position.',
    targetOpen: '48 inches',
    targetWomens: '40 inches',
    proofType: 'video',
  },
  {
    id: '65',
    name: '60-inch Box Jump',
    icon: '📦',
    category: 'Explosive',
    difficulty: 'Elite',
    description: 'Jump onto a 60-inch box. 5 feet of explosion.',
    targetOpen: '60 inches',
    targetWomens: '48 inches',
    proofType: 'video',
  },

  // ==========================================
  // DIPS (Calisthenics)
  // ==========================================
  {
    id: '57',
    name: '25 Dips',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Beginner',
    description: 'Complete 25 dips on parallel bars without stopping.',
    targetOpen: '25 reps',
    targetWomens: '15 reps',
    proofType: 'video',
  },
  {
    id: '58',
    name: '50 Dips',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Intermediate',
    description: 'Complete 50 dips on parallel bars without stopping.',
    targetOpen: '50 reps',
    targetWomens: '30 reps',
    proofType: 'video',
  },
  {
    id: '59',
    name: '45lb Weighted Dip',
    icon: '🏋️',
    category: 'Calisthenics',
    difficulty: 'Intermediate',
    description: 'Complete one dip with 45 lbs added weight.',
    targetOpen: '+45 lbs',
    targetWomens: '+25 lbs',
    proofType: 'video',
  },
  {
    id: '60',
    name: '90lb Weighted Dip',
    icon: '🏋️',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete one dip with 90 lbs added weight.',
    targetOpen: '+90 lbs',
    targetWomens: '+50 lbs',
    proofType: 'video',
  },
  {
    id: '61',
    name: '135lb Weighted Dip',
    icon: '🏋️',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Complete one dip with 135 lbs added weight. Heavy.',
    targetOpen: '+135 lbs',
    targetWomens: '+75 lbs',
    proofType: 'video',
  },

  // ==========================================
  // MILE TIMES (Endurance)
  // ==========================================
  {
    id: '10',
    name: 'Sub-6:00 Mile',
    icon: '🔥',
    category: 'Endurance',
    difficulty: 'Intermediate',
    description: 'Run one mile in under 6 minutes. A classic benchmark.',
    targetOpen: '<6:00',
    targetWomens: '<7:00',
    proofType: 'screenshot',
  },
  {
    id: '11',
    name: 'Sub-5:30 Mile',
    icon: '🔥',
    category: 'Endurance',
    difficulty: 'Advanced',
    description: 'Run one mile in under 5 minutes 30 seconds.',
    targetOpen: '<5:30',
    targetWomens: '<6:30',
    proofType: 'screenshot',
  },
  {
    id: '12',
    name: 'Sub-5:00 Mile',
    icon: '💨',
    category: 'Endurance',
    difficulty: 'Elite',
    description: 'Run one mile in under 5 minutes. Rare speed.',
    targetOpen: '<5:00',
    targetWomens: '<5:45',
    proofType: 'screenshot',
  },

  // ==========================================
  // SQUAT (Strength)
  // ==========================================
  {
    id: '40',
    name: '315lb Squat',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Squat 315 lbs (3 plates per side) to parallel depth. Belt/wrist wraps/knee sleeves permitted.',
    targetOpen: '315 lbs',
    targetWomens: '185 lbs',
    proofType: 'video',
  },
  {
    id: '39',
    name: '405lb Squat',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Squat 405 lbs (4 plates per side) to parallel depth. Belt/wrist wraps/knee sleeves permitted.',
    targetOpen: '405 lbs',
    targetWomens: '245 lbs',
    proofType: 'video',
  },
  {
    id: '38',
    name: '500lb Squat',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Squat 500 lbs to parallel depth for one rep. Belt/wrist wraps/knee sleeves permitted. The legs feed the wolf.',
    targetOpen: '500 lbs',
    targetWomens: '315 lbs',
    proofType: 'video',
  },

  // ==========================================
  // DEAD HANGS (Calisthenics)
  // ==========================================
  {
    id: '77',
    name: '1-Minute Dead Hang',
    icon: '🤚',
    category: 'Calisthenics',
    difficulty: 'Beginner',
    description: 'Dead hang from a bar for 1 minute.',
    targetOpen: '1 min',
    targetWomens: '1 min',
    proofType: 'video',
  },
  {
    id: '76',
    name: '2-Minute Dead Hang',
    icon: '🤚',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Dead hang from a bar for 2 minutes. Grip endurance.',
    targetOpen: '2 min',
    targetWomens: '1:30 min',
    proofType: 'video',
  },
  {
    id: '78',
    name: '3-Minute Dead Hang',
    icon: '🤚',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Dead hang from a bar for 3 minutes. Iron grip.',
    targetOpen: '3 min',
    targetWomens: '2 min',
    proofType: 'video',
  },
  {
    id: '79',
    name: 'One-Arm Hang 30 Seconds',
    icon: '🤚',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Hang from a bar with one arm for 30 seconds.',
    targetOpen: '30 sec',
    targetWomens: '20 sec',
    proofType: 'video',
  },

  // ==========================================
  // BROAD JUMPS (Explosive)
  // ==========================================
  {
    id: '23',
    name: '8ft Broad Jump',
    icon: '🦘',
    category: 'Explosive',
    difficulty: 'Intermediate',
    description: 'Jump 8 feet from a standing position.',
    targetOpen: '8 feet',
    targetWomens: '7 feet',
    proofType: 'video',
  },
  {
    id: '22',
    name: '9ft Broad Jump',
    icon: '🦘',
    category: 'Explosive',
    difficulty: 'Advanced',
    description: 'Jump 9 feet from a standing position.',
    targetOpen: '9 feet',
    targetWomens: '7.5 feet',
    proofType: 'video',
  },
  {
    id: '21',
    name: '10ft Broad Jump',
    icon: '🦘',
    category: 'Explosive',
    difficulty: 'Elite',
    description: 'Jump 10 feet from a standing position. Mark your distance.',
    targetOpen: '10 feet',
    targetWomens: '8 feet',
    proofType: 'video',
  },

  // ==========================================
  // DEADLIFT (Strength)
  // ==========================================
  {
    id: '43',
    name: '405lb Deadlift',
    icon: '🔥',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Deadlift 405 lbs (4 plates per side) for one rep. Belt and straps permitted.',
    targetOpen: '405 lbs',
    targetWomens: '245 lbs',
    proofType: 'video',
  },
  {
    id: '42',
    name: '500lb Deadlift',
    icon: '🔥',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Deadlift 500 lbs for one rep. Belt and straps permitted.',
    targetOpen: '500 lbs',
    targetWomens: '315 lbs',
    proofType: 'video',
  },
  {
    id: '41',
    name: '600lb Deadlift',
    icon: '🔥',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Deadlift 600 lbs for one rep. Belt and straps permitted.',
    targetOpen: '600 lbs',
    targetWomens: '365 lbs',
    proofType: 'video',
  },

  // ==========================================
  // WEIGHTED PULL-UPS (Calisthenics)
  // ==========================================
  {
    id: '48',
    name: '45lb Weighted Pull-up',
    icon: '🏋️',
    category: 'Calisthenics',
    difficulty: 'Intermediate',
    description: 'Complete one pull-up with 45 lbs added weight.',
    targetOpen: '+45 lbs',
    targetWomens: '+25 lbs',
    proofType: 'video',
  },
  {
    id: '49',
    name: '90lb Weighted Pull-up',
    icon: '🏋️',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete one pull-up with 90 lbs added weight.',
    targetOpen: '+90 lbs',
    targetWomens: '+50 lbs',
    proofType: 'video',
  },
  {
    id: '50',
    name: '135lb Weighted Pull-up',
    icon: '🏋️',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Complete one pull-up with 135 lbs added weight.',
    targetOpen: '+135 lbs',
    targetWomens: '+75 lbs',
    proofType: 'video',
  },

  // ==========================================
  // FAST 5K/10K (Endurance)
  // ==========================================
  {
    id: '6',
    name: 'Sub-18:00 5K',
    icon: '⚡',
    category: 'Endurance',
    difficulty: 'Advanced',
    description: 'Run 5 kilometers in under 18 minutes. Pace: 5:48/mi.',
    targetOpen: '<18:00',
    targetWomens: '<20:00',
    proofType: 'screenshot',
  },
  {
    id: '9',
    name: 'Sub-38:00 10K',
    icon: '⚡',
    category: 'Endurance',
    difficulty: 'Advanced',
    description: 'Run 10 kilometers in under 38 minutes. Pace: 6:07/mi.',
    targetOpen: '<38:00',
    targetWomens: '<42:00',
    proofType: 'screenshot',
  },

  // ==========================================
  // HANDSTANDS (Calisthenics)
  // ==========================================
  {
    id: '30',
    name: 'Handstand 30 Seconds',
    icon: '🤸',
    category: 'Calisthenics',
    difficulty: 'Intermediate',
    description: 'Hold a freestanding handstand for 30 seconds. No wall.',
    targetOpen: '30 sec',
    targetWomens: '30 sec',
    proofType: 'video',
  },
  {
    id: '31',
    name: 'Handstand 60 Seconds',
    icon: '🤸',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Hold a freestanding handstand for 60 seconds. Balance mastery.',
    targetOpen: '60 sec',
    targetWomens: '60 sec',
    proofType: 'video',
  },
  {
    id: '32',
    name: '10 Wall Handstand Push-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete 10 handstand push-ups against a wall. Full range of motion.',
    targetOpen: '10 reps',
    targetWomens: '7 reps',
    proofType: 'video',
  },

  // ==========================================
  // BASKETBALL JUMPS (Explosive)
  // ==========================================
  {
    id: '25',
    name: 'Grab Rim with Both Hands',
    icon: '🏀',
    category: 'Explosive',
    difficulty: 'Intermediate',
    description: 'Jump and grab a regulation basketball rim with both hands.',
    targetOpen: 'Both hands',
    targetWomens: 'Both hands',
    proofType: 'video',
  },
  {
    id: '24',
    name: 'Dunk a Basketball',
    icon: '🏀',
    category: 'Explosive',
    difficulty: 'Advanced',
    description: 'Dunk a basketball on a regulation 10ft hoop.',
    targetOpen: 'Dunk',
    targetWomens: 'Dunk',
    proofType: 'video',
  },

  // ==========================================
  // CLEANS (Strength)
  // ==========================================
  {
    id: '66',
    name: '225lb Clean',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Intermediate',
    description: 'Clean 225 lbs for one rep.',
    targetOpen: '225 lbs',
    targetWomens: '135 lbs',
    proofType: 'video',
  },
  {
    id: '67',
    name: '275lb Clean',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Clean 275 lbs for one rep. Explosive strength.',
    targetOpen: '275 lbs',
    targetWomens: '165 lbs',
    proofType: 'video',
  },
  {
    id: '68',
    name: '315lb Clean',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Clean 315 lbs for one rep. 3 plates from floor to shoulders.',
    targetOpen: '315 lbs',
    targetWomens: '185 lbs',
    proofType: 'video',
  },

  // ==========================================
  // ACROBATICS
  // ==========================================
  {
    id: '100',
    name: 'Kip Up',
    icon: '🤸',
    category: 'Acrobatics',
    difficulty: 'Intermediate',
    description: 'Perform a kip-up: from lying flat on your back to standing in one motion.',
    targetOpen: 'Land it',
    targetWomens: 'Land it',
    proofType: 'video',
  },
  {
    id: '27',
    name: 'Wall Backflip',
    icon: '🤸',
    category: 'Acrobatics',
    difficulty: 'Intermediate',
    description: 'Perform a backflip off a wall and land on your feet.',
    targetOpen: 'Land it',
    targetWomens: 'Land it',
    proofType: 'video',
  },
  {
    id: '29',
    name: 'Front Flip',
    icon: '🤸',
    category: 'Acrobatics',
    difficulty: 'Advanced',
    description: 'Perform a front flip and land on your feet.',
    targetOpen: 'Land it',
    targetWomens: 'Land it',
    proofType: 'video',
  },
  {
    id: '26',
    name: 'Backflip',
    icon: '🤸',
    category: 'Acrobatics',
    difficulty: 'Advanced',
    description: 'Perform a standing backflip and land on your feet.',
    targetOpen: 'Land it',
    targetWomens: 'Land it',
    proofType: 'video',
  },
  {
    id: '28',
    name: 'Gainer',
    icon: '🤸',
    category: 'Acrobatics',
    difficulty: 'Elite',
    description: 'Perform a gainer: a backflip while moving forward. Land it.',
    targetOpen: 'Land it',
    targetWomens: 'Land it',
    proofType: 'video',
  },

  // ==========================================
  // MUSCLE-UPS (Calisthenics)
  // ==========================================
  {
    id: '73',
    name: '5 Muscle-ups',
    icon: '🔥',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete 5 strict muscle-ups without dropping.',
    targetOpen: '5 reps',
    targetWomens: '3 reps',
    proofType: 'video',
  },
  {
    id: '74',
    name: '10 Muscle-ups',
    icon: '🔥',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Complete 10 strict muscle-ups without dropping.',
    targetOpen: '10 reps',
    targetWomens: '5 reps',
    proofType: 'video',
  },
  {
    id: '75',
    name: '25lb Weighted Muscle-up',
    icon: '🔥',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Complete one muscle-up with 25 lbs added weight.',
    targetOpen: '+25 lbs',
    targetWomens: '+15 lbs',
    proofType: 'video',
  },

  // ==========================================
  // SPRINTS (Explosive)
  // ==========================================
  {
    id: '13',
    name: 'Sub-60 Second 400m',
    icon: '💨',
    category: 'Explosive',
    difficulty: 'Advanced',
    description: 'Sprint 400 meters in under 60 seconds. One lap of pain.',
    targetOpen: '<60s',
    targetWomens: '<70s',
    proofType: 'video',
  },
  {
    id: '14',
    name: 'Sub-12 Second 100m',
    icon: '⚡',
    category: 'Explosive',
    difficulty: 'Elite',
    description: 'Sprint 100 meters in under 12 seconds. Explosive speed.',
    targetOpen: '<12s',
    targetWomens: '<13.5s',
    proofType: 'video',
  },
  {
    id: '15',
    name: 'Sub-5 Second 40yd Dash',
    icon: '⚡',
    category: 'Explosive',
    difficulty: 'Elite',
    description: 'Sprint 40 yards in under 5 seconds.',
    targetOpen: '<5s',
    targetWomens: '<5.5s',
    proofType: 'video',
  },

  // ==========================================
  // OVERHEAD PRESS (Strength)
  // ==========================================
  {
    id: '70',
    name: '135lb Overhead Press',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Intermediate',
    description: 'Strict overhead press 135 lbs for one rep.',
    targetOpen: '135 lbs',
    targetWomens: '85 lbs',
    proofType: 'video',
  },
  {
    id: '69',
    name: '185lb Overhead Press',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Strict overhead press 185 lbs for one rep. No leg drive.',
    targetOpen: '185 lbs',
    targetWomens: '115 lbs',
    proofType: 'video',
  },

  // ==========================================
  // PISTOL SQUATS (Calisthenics)
  // ==========================================
  {
    id: '71',
    name: '10 Pistol Squats',
    icon: '🦵',
    category: 'Calisthenics',
    difficulty: 'Intermediate',
    description: 'Complete 10 pistol squats on one leg. Full depth.',
    targetOpen: '10 reps',
    targetWomens: '10 reps',
    proofType: 'video',
  },
  {
    id: '72',
    name: '50lb DB Pistol Squat',
    icon: '🦵',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete a pistol squat while holding a 50lb dumbbell.',
    targetOpen: '+50 lbs',
    targetWomens: '+25 lbs',
    proofType: 'video',
  },

  // ==========================================
  // HYROX (Endurance)
  // ==========================================
  {
    id: '19',
    name: 'HYROX Finisher',
    icon: '🏋️',
    category: 'Endurance',
    difficulty: 'Intermediate',
    description: 'Complete a HYROX race: 8 stations, 8km running.',
    targetOpen: 'Finisher',
    targetWomens: 'Finisher',
    proofType: 'screenshot',
  },
  {
    id: '20',
    name: 'HYROX Sub-1:15',
    icon: '🏋️',
    category: 'Endurance',
    difficulty: 'Elite',
    description: 'Complete HYROX in under 1 hour 15 minutes. Top-tier fitness.',
    targetOpen: '<1:15:00',
    targetWomens: '<1:25:00',
    proofType: 'screenshot',
  },

  // ==========================================
  // SNATCH (Strength)
  // ==========================================
  {
    id: '86',
    name: '135lb Snatch',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Intermediate',
    description: 'Snatch 135 lbs for one rep. Floor to overhead in one motion.',
    targetOpen: '135 lbs',
    targetWomens: '85 lbs',
    proofType: 'video',
  },
  {
    id: '87',
    name: '185lb Snatch',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Snatch 185 lbs for one rep. Technical and powerful.',
    targetOpen: '185 lbs',
    targetWomens: '115 lbs',
    proofType: 'video',
  },
  {
    id: '88',
    name: '225lb Snatch',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Snatch 225 lbs for one rep.',
    targetOpen: '225 lbs',
    targetWomens: '135 lbs',
    proofType: 'video',
  },

  // ==========================================
  // ADVANCED PULL-UP VARIATIONS (Calisthenics)
  // ==========================================
  {
    id: '51',
    name: '5 Clapping Pull-ups',
    icon: '👏',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete 5 clapping pull-ups. Explosive power.',
    targetOpen: '5 reps',
    targetWomens: '3 reps',
    proofType: 'video',
  },
  {
    id: '81',
    name: '5 L-Sit Pull-ups',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Complete 5 pull-ups while holding an L-sit position.',
    targetOpen: '5 reps',
    targetWomens: '3 reps',
    proofType: 'video',
  },
  {
    id: '52',
    name: '360 Pull-up',
    icon: '🌀',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Complete a 360-degree spinning pull-up. Full rotation.',
    targetOpen: '360°',
    targetWomens: '360°',
    proofType: 'video',
  },
  {
    id: '82',
    name: 'One-Arm Pull-up',
    icon: '💪',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Complete one strict one-arm pull-up. Dead hang to chin over bar.',
    targetOpen: '1 rep',
    targetWomens: '1 rep',
    proofType: 'video',
  },
  {
    id: '80',
    name: 'Index Finger Pull-up',
    icon: '☝️',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Complete a pull-up using only your index fingers.',
    targetOpen: '1 rep',
    targetWomens: '1 rep',
    proofType: 'video',
  },

  // ==========================================
  // OVERHEAD SQUAT (Strength)
  // ==========================================
  {
    id: '90',
    name: '135lb Overhead Squat',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Intermediate',
    description: 'Overhead squat 135 lbs for one rep.',
    targetOpen: '135 lbs',
    targetWomens: '85 lbs',
    proofType: 'video',
  },
  {
    id: '89',
    name: '185lb Overhead Squat',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Overhead squat 185 lbs for one rep. Mobility and stability.',
    targetOpen: '185 lbs',
    targetWomens: '115 lbs',
    proofType: 'video',
  },

  // ==========================================
  // LEVERS & PLANCHE (Calisthenics)
  // ==========================================
  {
    id: '62',
    name: 'L-Sit 30 Seconds (Hanging)',
    icon: '🤸',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Hold an L-sit from a hanging position for 30 seconds.',
    targetOpen: '30 sec',
    targetWomens: '30 sec',
    proofType: 'video',
  },
  {
    id: '84',
    name: 'Back Lever 5 Seconds',
    icon: '🤸',
    category: 'Calisthenics',
    difficulty: 'Advanced',
    description: 'Hold a back lever position for 5 seconds. Body horizontal, face up.',
    targetOpen: '5 sec',
    targetWomens: '5 sec',
    proofType: 'video',
  },
  {
    id: '85',
    name: 'Front Lever 5 Seconds',
    icon: '🤸',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Hold a front lever position for 5 seconds. Body horizontal, face down.',
    targetOpen: '5 sec',
    targetWomens: '5 sec',
    proofType: 'video',
  },
  {
    id: '83',
    name: 'Planche',
    icon: '🤸',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Hold a full planche for at least 3 seconds. Body horizontal, no feet.',
    targetOpen: '3 sec',
    targetWomens: '3 sec',
    proofType: 'video',
  },
  {
    id: '94',
    name: 'Human Flag 5 Seconds',
    icon: '🚩',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Hold a human flag for 5 seconds. Body horizontal on vertical pole.',
    targetOpen: '5 sec',
    targetWomens: '5 sec',
    proofType: 'video',
  },
  {
    id: '99',
    name: 'Freestanding Handstand Push-up',
    icon: '🤸',
    category: 'Calisthenics',
    difficulty: 'Elite',
    description: 'Complete one handstand push-up without wall support. The holy grail.',
    targetOpen: '1 rep',
    targetWomens: '1 rep',
    proofType: 'video',
  },

  // ==========================================
  // ZERCHER SQUATS (Strength)
  // ==========================================
  {
    id: '98',
    name: '135lb Zercher Squat',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Intermediate',
    description: 'Zercher squat 135 lbs for one rep. Bar cradled in elbows.',
    targetOpen: '135 lbs',
    targetWomens: '85 lbs',
    proofType: 'video',
  },
  {
    id: '96',
    name: '225lb Zercher Squat',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Zercher squat 225 lbs for one rep. Bar in elbow crease.',
    targetOpen: '225 lbs',
    targetWomens: '135 lbs',
    proofType: 'video',
  },
  {
    id: '97',
    name: '315lb Zercher Squat',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Zercher squat 315 lbs for one rep. Brutal and impressive.',
    targetOpen: '315 lbs',
    targetWomens: '185 lbs',
    proofType: 'video',
  },

  // ==========================================
  // REVERSE LUNGE & CURL (Strength)
  // ==========================================
  {
    id: '92',
    name: '135lb Reverse Lunge',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Intermediate',
    description: 'Complete reverse lunges with 135 lbs on your back (5 each leg).',
    targetOpen: '135 lbs',
    targetWomens: '85 lbs',
    proofType: 'video',
  },
  {
    id: '93',
    name: '225lb Reverse Lunge',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Complete reverse lunges with 225 lbs on your back (5 each leg).',
    targetOpen: '225 lbs',
    targetWomens: '135 lbs',
    proofType: 'video',
  },
  {
    id: '91',
    name: '135lb Barbell Curl',
    icon: '💪',
    category: 'Strength',
    difficulty: 'Advanced',
    description: 'Strict barbell curl 135 lbs for one rep. No swinging.',
    targetOpen: '135 lbs',
    targetWomens: '75 lbs',
    proofType: 'video',
  },

  // ==========================================
  // SWIMMING (Endurance)
  // ==========================================
  {
    id: '95',
    name: 'Swim 500m Under 10min',
    icon: '🏊',
    category: 'Endurance',
    difficulty: 'Intermediate',
    description: 'Swim 500 meters in under 10 minutes. Any stroke.',
    targetOpen: '<10:00',
    targetWomens: '<11:00',
    proofType: 'screenshot',
  },

  // ==========================================
  // ULTRA MARATHONS (Endurance)
  // ==========================================
  {
    id: '16',
    name: 'Complete 50 Miles',
    icon: '🏔️',
    category: 'Endurance',
    difficulty: 'Advanced',
    description: 'Run 50 miles in a single ultra event.',
    targetOpen: '50 miles',
    targetWomens: '50 miles',
    proofType: 'screenshot',
  },
  {
    id: '17',
    name: 'Complete 100 Miles',
    icon: '🏔️',
    category: 'Endurance',
    difficulty: 'Elite',
    description: 'Run 100 miles in a single ultra event. Mental fortress required.',
    targetOpen: '100 miles',
    targetWomens: '100 miles',
    proofType: 'screenshot',
  },
  {
    id: '18',
    name: '100 Miles Under 24hrs',
    icon: '👑',
    category: 'Endurance',
    difficulty: 'Elite',
    description: 'Complete 100 miles in under 24 hours. Legendary endurance.',
    targetOpen: '<24hrs',
    targetWomens: '<28hrs',
    proofType: 'screenshot',
  },
  {
    id: '3',
    name: 'Sub-3:00 Marathon',
    icon: '🏃',
    category: 'Endurance',
    difficulty: 'Elite',
    description: 'Run a full marathon in under 3 hours. Elite-level endurance.',
    targetOpen: '<3:00:00',
    targetWomens: '<3:20:00',
    proofType: 'screenshot',
  },

  // ==========================================
  // IRONMAN EVENTS (Endurance) - At the end
  // ==========================================
  {
    id: '2',
    name: 'Half Ironman',
    icon: '🏊',
    category: 'Endurance',
    difficulty: 'Advanced',
    description: 'Complete a half Ironman triathlon: 1.2mi swim, 56mi bike, 13.1mi run.',
    targetOpen: 'Finisher',
    targetWomens: 'Finisher',
    proofType: 'screenshot',
  },
  {
    id: '1',
    name: 'Full Ironman',
    icon: '🏅',
    category: 'Endurance',
    difficulty: 'Elite',
    description: 'Complete a full Ironman triathlon: 2.4mi swim, 112mi bike, 26.2mi run.',
    targetOpen: 'Finisher',
    targetWomens: 'Finisher',
    proofType: 'screenshot',
  },
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

export const getChallengesByCategory = (category: Category): Challenge[] => {
  return challenges.filter((c) => c.category === category);
};

export const getChallengesByDifficulty = (difficulty: Difficulty): Challenge[] => {
  return challenges.filter((c) => c.difficulty === difficulty);
};

export const getChallengesByProofType = (proofType: ProofType): Challenge[] => {
  return challenges.filter((c) => c.proofType === proofType);
};

export const getChallengeById = (id: string): Challenge | undefined => {
  return challenges.find((c) => c.id === id);
};

// Get the target for a challenge based on division
export const getChallengeTarget = (challenge: Challenge, division: 'open' | 'womens' = 'open'): string => {
  return division === 'womens' ? challenge.targetWomens : challenge.targetOpen;
};

// Stats
export const challengeStats = {
  total: challenges.length,
  byDifficulty: {
    Beginner: challenges.filter((c) => c.difficulty === 'Beginner').length,
    Intermediate: challenges.filter((c) => c.difficulty === 'Intermediate').length,
    Advanced: challenges.filter((c) => c.difficulty === 'Advanced').length,
    Elite: challenges.filter((c) => c.difficulty === 'Elite').length,
  },
  byCategory: {
    Strength: challenges.filter((c) => c.category === 'Strength').length,
    Endurance: challenges.filter((c) => c.category === 'Endurance').length,
    Calisthenics: challenges.filter((c) => c.category === 'Calisthenics').length,
    Explosive: challenges.filter((c) => c.category === 'Explosive').length,
    Acrobatics: challenges.filter((c) => c.category === 'Acrobatics').length,
  },
  byProofType: {
    video: challenges.filter((c) => c.proofType === 'video').length,
    screenshot: challenges.filter((c) => c.proofType === 'screenshot').length,
  },
};
