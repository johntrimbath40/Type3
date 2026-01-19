// Johns App - Corduroy Theme
// Premium navy corduroy visual identity

export const CorduroyTheme = {
  // Primary Colors
  colors: {
    // Navy blues
    navy: {
      darkest: '#0d1f2d',
      dark: '#152a3d',
      primary: '#1e3a5f',
      light: '#2a4a6f',
      lighter: '#3a5a7f',
    },
    // Gold/Bronze accents
    gold: {
      dark: '#b8962e',
      primary: '#d4af37',
      light: '#e8c84a',
      muted: 'rgba(212, 175, 55, 0.3)',
      subtle: 'rgba(212, 175, 55, 0.15)',
    },
    // Text colors
    text: {
      cream: '#f5f5dc',
      offWhite: '#e8e8d8',
      secondary: '#a8b2c1',
      muted: '#7a8599',
    },
    // Utility colors
    success: '#4a9f6e',
    warning: '#d4af37',
    error: '#c45c5c',
    // Card backgrounds
    card: {
      primary: 'rgba(30, 58, 95, 0.8)',
      secondary: 'rgba(21, 42, 61, 0.9)',
      elevated: 'rgba(42, 74, 111, 0.6)',
    },
  },

  // Shadows
  shadows: {
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    button: {
      shadowColor: '#d4af37',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.4,
      shadowRadius: 12,
      elevation: 10,
    },
    elevated: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.4,
      shadowRadius: 16,
      elevation: 12,
    },
  },

  // Border styles
  borders: {
    gold: {
      borderWidth: 1,
      borderColor: 'rgba(212, 175, 55, 0.4)',
    },
    subtle: {
      borderWidth: 1,
      borderColor: 'rgba(168, 178, 193, 0.2)',
    },
    goldStrong: {
      borderWidth: 2,
      borderColor: '#d4af37',
    },
  },

  // Gradients (as arrays for LinearGradient)
  gradients: {
    navyVertical: ['#0d1f2d', '#1e3a5f', '#152a3d'] as const,
    navyDark: ['#0d1f2d', '#152a3d', '#0d1f2d'] as const,
    goldButton: ['#d4af37', '#b8962e'] as const,
    goldSubtle: ['rgba(212, 175, 55, 0.2)', 'rgba(212, 175, 55, 0.1)'] as const,
    cardOverlay: ['rgba(30, 58, 95, 0.9)', 'rgba(21, 42, 61, 0.95)'] as const,
  },

  // Typography
  typography: {
    title: {
      fontSize: 48,
      fontWeight: '800' as const,
      letterSpacing: 4,
      color: '#f5f5dc',
    },
    heading: {
      fontSize: 24,
      fontWeight: '700' as const,
      letterSpacing: 2,
      color: '#f5f5dc',
    },
    subheading: {
      fontSize: 18,
      fontWeight: '600' as const,
      color: '#e8e8d8',
    },
    body: {
      fontSize: 16,
      fontWeight: '400' as const,
      color: '#a8b2c1',
    },
    caption: {
      fontSize: 12,
      fontWeight: '500' as const,
      color: '#7a8599',
    },
  },

  // Spacing
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  // Border radius
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
  },
};

// Corduroy line pattern parameters
export const CorduroyPattern = {
  lineSpacing: 4,
  lineWidth: 1,
  lineOpacity: 0.08,
  lineColor: '#f5f5dc',
};
