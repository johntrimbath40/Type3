// Challenge Progressions Map
// When a harder challenge is completed, easier challenges in the same progression are auto-completed

// Maps challenge ID to array of easier challenge IDs that should be auto-completed
export const challengeProgressions: Record<string, string[]> = {
  // ==================== STRENGTH ====================

  // Bench Press Progression (365 → 315 → 275 → 225 → 135)
  '33': ['34', '35', '36', '37'], // 365lb Bench → auto-completes 315, 275, 225, 135
  '34': ['35', '36', '37'],        // 315lb Bench → auto-completes 275, 225, 135
  '35': ['36', '37'],              // 275lb Bench → auto-completes 225, 135
  '36': ['37'],                    // 225lb Bench → auto-completes 135

  // Squat Progression (500 → 405 → 315)
  '38': ['39', '40'],              // 500lb Squat → auto-completes 405, 315
  '39': ['40'],                    // 405lb Squat → auto-completes 315

  // Deadlift Progression (600 → 500 → 405)
  '41': ['42', '43'],              // 600lb Deadlift → auto-completes 500, 405
  '42': ['43'],                    // 500lb Deadlift → auto-completes 405

  // Clean Progression (315 → 275 → 225)
  '68': ['67', '66'],              // 315lb Clean → auto-completes 275, 225
  '67': ['66'],                    // 275lb Clean → auto-completes 225

  // Overhead Press Progression (185 → 135)
  '69': ['70'],                    // 185lb OHP → auto-completes 135

  // Snatch Progression (225 → 185 → 135)
  '88': ['87', '86'],              // 225lb Snatch → auto-completes 185, 135
  '87': ['86'],                    // 185lb Snatch → auto-completes 135

  // Overhead Squat Progression (185 → 135)
  '89': ['90'],                    // 185lb OH Squat → auto-completes 135

  // Zercher Squat Progression (315 → 225 → 135)
  '97': ['96', '98'],              // 315lb Zercher → auto-completes 225, 135
  '96': ['98'],                    // 225lb Zercher → auto-completes 135

  // Reverse Lunge Progression (225 → 135)
  '93': ['92'],                    // 225lb Rev Lunge → auto-completes 135

  // ==================== CALISTHENICS ====================

  // Pull-ups Progression (30 → 20 → 10 → 5)
  '47': ['44', '46', '45'],        // 30 Pull-ups → auto-completes 20, 10, 5
  '44': ['46', '45'],              // 20 Pull-ups → auto-completes 10, 5
  '46': ['45'],                    // 10 Pull-ups → auto-completes 5

  // Weighted Pull-up Progression (135 → 90 → 45)
  '50': ['49', '48'],              // 135lb Weighted Pull-up → auto-completes 90, 45
  '49': ['48'],                    // 90lb Weighted Pull-up → auto-completes 45

  // Push-ups Progression (100 → 75 → 50)
  '53': ['54', '55'],              // 100 Push-ups → auto-completes 75, 50
  '54': ['55'],                    // 75 Push-ups → auto-completes 50

  // Dips Progression (50 → 25)
  '58': ['57'],                    // 50 Dips → auto-completes 25

  // Weighted Dip Progression (135 → 90 → 45)
  '61': ['60', '59'],              // 135lb Weighted Dip → auto-completes 90, 45
  '60': ['59'],                    // 90lb Weighted Dip → auto-completes 45

  // Muscle-ups Progression (10 → 5)
  '74': ['73'],                    // 10 Muscle-ups → auto-completes 5

  // Dead Hang Progression (3min → 2min → 1min)
  '78': ['76', '77'],              // 3min Dead Hang → auto-completes 2min, 1min
  '76': ['77'],                    // 2min Dead Hang → auto-completes 1min

  // Handstand Progression (60s → 30s)
  '31': ['30'],                    // 60s Handstand → auto-completes 30s

  // ==================== EXPLOSIVE ====================

  // Box Jump Progression (60" → 48" → 36")
  '65': ['63', '64'],              // 60" Box Jump → auto-completes 48", 36"
  '63': ['64'],                    // 48" Box Jump → auto-completes 36"

  // Broad Jump Progression (10ft → 9ft → 8ft)
  '21': ['22', '23'],              // 10ft Broad Jump → auto-completes 9ft, 8ft
  '22': ['23'],                    // 9ft Broad Jump → auto-completes 8ft

  // Dunk Progression (Dunk → Grab Rim)
  '24': ['25'],                    // Dunk → auto-completes Grab Rim

  // ==================== ENDURANCE ====================

  // Mile Progression (Sub-5:00 → Sub-5:30 → Sub-6:00)
  '12': ['11', '10'],              // Sub-5:00 Mile → auto-completes Sub-5:30, Sub-6:00
  '11': ['10'],                    // Sub-5:30 Mile → auto-completes Sub-6:00

  // Marathon Progression (Sub-3:00 → Finisher + distance progressions)
  '3': ['4', '5', '8', '7'],       // Sub-3:00 Marathon → auto-completes Marathon Finisher, Half Marathon, 10K, 5K

  // 5K Progression (Sub-18:00 → Finisher)
  '6': ['7'],                      // Sub-18:00 5K → auto-completes 5K Finisher

  // 10K Progression (Sub-38:00 → Finisher)
  '9': ['8'],                      // Sub-38:00 10K → auto-completes 10K Finisher

  // Distance-Based Progressions (longer distances auto-complete shorter distances)
  '17': ['16', '5', '8', '7'],     // 100 Miles → auto-completes 50 Miles, Half Marathon, 10K, 5K
  '16': ['5', '8', '7'],           // 50 Miles → auto-completes Half Marathon, 10K, 5K
  '4': ['5', '8', '7'],            // Marathon Finisher → auto-completes Half Marathon, 10K, 5K
  '5': ['8', '7'],                 // Half Marathon → auto-completes 10K, 5K
  '8': ['7'],                      // 10K Finisher → auto-completes 5K
};

// Get all challenge IDs that should be auto-completed when a given challenge is completed
export function getAutoCompleteChallenges(challengeId: string): string[] {
  return challengeProgressions[challengeId] || [];
}

// Check if a challenge has any progressions (can auto-complete other challenges)
export function hasProgressions(challengeId: string): boolean {
  return challengeId in challengeProgressions;
}
