// Profanity filter for usernames
// This list covers common slurs and vulgar terms
// Also checks for leetspeak variations

const BANNED_WORDS = [
  // Common profanity
  'fuck', 'shit', 'ass', 'bitch', 'dick', 'cock', 'pussy', 'cunt',
  'damn', 'bastard', 'whore', 'slut', 'piss', 'crap',
  // Slurs (abbreviated for sensitivity)
  'nigger', 'nigga', 'faggot', 'fag', 'retard', 'retarded',
  'spic', 'chink', 'gook', 'kike', 'dyke', 'tranny',
  // Sexual terms
  'penis', 'vagina', 'porn', 'xxx', 'sex', 'anal', 'dildo',
  'orgasm', 'erection', 'masturbat', 'ejaculat',
  // Drugs
  'cocaine', 'heroin', 'meth',
  // Violence
  'kill', 'murder', 'rape',
  // Other offensive
  'nazi', 'hitler', 'kkk', 'terrorist',
];

// Leetspeak substitutions
const LEETSPEAK_MAP: Record<string, string[]> = {
  'a': ['4', '@', '^'],
  'b': ['8', '6'],
  'e': ['3'],
  'g': ['9', '6'],
  'i': ['1', '!', '|'],
  'l': ['1', '|'],
  'o': ['0'],
  's': ['5', '$'],
  't': ['7', '+'],
  'z': ['2'],
};

// Convert leetspeak to regular letters
function decodeLeetspeak(text: string): string {
  let decoded = text.toLowerCase();

  for (const [letter, substitutes] of Object.entries(LEETSPEAK_MAP)) {
    for (const sub of substitutes) {
      decoded = decoded.split(sub).join(letter);
    }
  }

  return decoded;
}

// Remove repeated characters (e.g., "fuuuck" -> "fuck")
function removeRepeatedChars(text: string): string {
  return text.replace(/(.)\1{2,}/g, '$1$1');
}

// Check if username contains profanity
export function containsProfanity(username: string): boolean {
  const normalized = username.toLowerCase();
  const decoded = decodeLeetspeak(normalized);
  const deRepeated = removeRepeatedChars(decoded);

  // Check all variations
  const variations = [normalized, decoded, deRepeated];

  for (const variation of variations) {
    for (const word of BANNED_WORDS) {
      if (variation.includes(word)) {
        return true;
      }
    }
  }

  return false;
}

// Validate username format
export function validateUsernameFormat(username: string): { valid: boolean; error?: string } {
  // Length check
  if (username.length < 3) {
    return { valid: false, error: 'Username must be at least 3 characters' };
  }

  if (username.length > 20) {
    return { valid: false, error: 'Username must be 20 characters or less' };
  }

  // Format check - only lowercase letters, numbers, underscores
  if (!/^[a-z0-9_]+$/.test(username)) {
    return { valid: false, error: 'Username can only contain lowercase letters, numbers, and underscores' };
  }

  // Can't start with number or underscore
  if (/^[0-9_]/.test(username)) {
    return { valid: false, error: 'Username must start with a letter' };
  }

  // Can't end with underscore
  if (/_$/.test(username)) {
    return { valid: false, error: 'Username cannot end with an underscore' };
  }

  // No consecutive underscores
  if (/__/.test(username)) {
    return { valid: false, error: 'Username cannot have consecutive underscores' };
  }

  // Profanity check
  if (containsProfanity(username)) {
    return { valid: false, error: 'This username is not allowed' };
  }

  return { valid: true };
}
