// Obsidian Theme - Minimal, clean, premium
// Pure black background with white accents

export const Theme = {
  colors: {
    // Backgrounds
    background: '#000000',
    card: '#0a0a0a',
    cardElevated: '#0f0f0f',

    // Borders
    border: '#1a1a1a',
    borderLight: '#252525',

    // Accent
    accent: '#ffffff',
    accentMuted: 'rgba(255, 255, 255, 0.1)',
    accentSubtle: 'rgba(255, 255, 255, 0.05)',

    // Text
    text: {
      primary: '#ffffff',
      secondary: '#737373',
      muted: '#404040',
      inverse: '#000000',
    },

    // Status colors (minimal, desaturated)
    success: '#22c55e',
    error: '#ef4444',
    warning: '#f59e0b',
    info: '#3b82f6',

    // Difficulty colors (subtle, muted versions)
    difficulty: {
      beginner: '#22c55e',
      intermediate: '#eab308',
      advanced: '#f97316',
      elite: '#ef4444',
    },
  },

  // Typography
  typography: {
    // Font families
    fontFamily: {
      light: 'Inter_300Light',
      regular: 'Inter_400Regular',
      medium: 'Inter_500Medium',
      semibold: 'Inter_600SemiBold',
    },

    // Font sizes
    size: {
      xs: 10,
      sm: 12,
      base: 14,
      md: 16,
      lg: 18,
      xl: 20,
      '2xl': 24,
      '3xl': 32,
      '4xl': 40,
      '5xl': 48,
    },

    // Letter spacing
    tracking: {
      tight: -0.5,
      normal: 0,
      wide: 1,
      wider: 2,
      widest: 4,
      logo: 8,
    },

    // Line heights
    leading: {
      tight: 1.1,
      normal: 1.4,
      relaxed: 1.6,
    },
  },

  // Spacing
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    base: 16,
    lg: 20,
    xl: 24,
    '2xl': 32,
    '3xl': 40,
    '4xl': 48,
  },

  // Border radius
  radius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    '2xl': 20,
    full: 9999,
  },

  // Borders
  borders: {
    thin: {
      borderWidth: 1,
      borderColor: '#1a1a1a',
    },
    accent: {
      borderWidth: 1,
      borderColor: '#ffffff',
    },
  },
};

// Helper function to create card styles
export const cardStyle = (elevated = false) => ({
  backgroundColor: elevated ? Theme.colors.cardElevated : Theme.colors.card,
  borderRadius: Theme.radius.lg,
  ...Theme.borders.thin,
});

// Helper function to create button styles
export const buttonStyle = (variant: 'primary' | 'secondary' | 'ghost' = 'primary') => {
  switch (variant) {
    case 'primary':
      return {
        backgroundColor: Theme.colors.accent,
        borderRadius: Theme.radius.md,
      };
    case 'secondary':
      return {
        backgroundColor: 'transparent',
        borderRadius: Theme.radius.md,
        ...Theme.borders.accent,
      };
    case 'ghost':
      return {
        backgroundColor: 'transparent',
        borderRadius: Theme.radius.md,
      };
  }
};

export default Theme;
