import { View, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Line, Defs, Pattern, Rect } from 'react-native-svg';
import { CorduroyTheme, CorduroyPattern } from '@/constants/corduroy-theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface CorduroyBackgroundProps {
  children: React.ReactNode;
  variant?: 'default' | 'dark' | 'light';
  showPattern?: boolean;
}

export function CorduroyBackground({
  children,
  variant = 'default',
  showPattern = true
}: CorduroyBackgroundProps) {
  const gradientColors = variant === 'dark'
    ? CorduroyTheme.gradients.navyDark
    : variant === 'light'
    ? [CorduroyTheme.colors.navy.light, CorduroyTheme.colors.navy.primary, CorduroyTheme.colors.navy.dark]
    : CorduroyTheme.gradients.navyVertical;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={gradientColors as unknown as string[]}
        locations={[0, 0.5, 1]}
        style={styles.gradient}>

        {/* Corduroy ribbing pattern overlay */}
        {showPattern && (
          <View style={styles.patternOverlay} pointerEvents="none">
            <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT} style={StyleSheet.absoluteFill}>
              <Defs>
                <Pattern
                  id="corduroyPattern"
                  width={CorduroyPattern.lineSpacing}
                  height={SCREEN_HEIGHT}
                  patternUnits="userSpaceOnUse">
                  <Line
                    x1={CorduroyPattern.lineSpacing / 2}
                    y1="0"
                    x2={CorduroyPattern.lineSpacing / 2}
                    y2={SCREEN_HEIGHT}
                    stroke={CorduroyPattern.lineColor}
                    strokeWidth={CorduroyPattern.lineWidth}
                    opacity={CorduroyPattern.lineOpacity}
                  />
                </Pattern>
              </Defs>
              <Rect
                x="0"
                y="0"
                width={SCREEN_WIDTH}
                height={SCREEN_HEIGHT}
                fill="url(#corduroyPattern)"
              />
            </Svg>
          </View>
        )}

        {/* Content */}
        <View style={styles.content}>
          {children}
        </View>
      </LinearGradient>
    </View>
  );
}

// Card component with corduroy texture
interface CorduroyCardProps {
  children: React.ReactNode;
  style?: object;
  featured?: boolean;
  elevated?: boolean;
}

export function CorduroyCard({
  children,
  style,
  featured = false,
  elevated = false
}: CorduroyCardProps) {
  return (
    <View style={[
      styles.card,
      featured && styles.cardFeatured,
      elevated && styles.cardElevated,
      style
    ]}>
      {/* Card corduroy texture */}
      <View style={styles.cardTexture} pointerEvents="none">
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <Pattern
              id="cardCorduroyPattern"
              width={CorduroyPattern.lineSpacing}
              height={500}
              patternUnits="userSpaceOnUse">
              <Line
                x1={CorduroyPattern.lineSpacing / 2}
                y1="0"
                x2={CorduroyPattern.lineSpacing / 2}
                y2={500}
                stroke={CorduroyPattern.lineColor}
                strokeWidth={CorduroyPattern.lineWidth}
                opacity={0.05}
              />
            </Pattern>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="url(#cardCorduroyPattern)"
          />
        </Svg>
      </View>
      {children}
    </View>
  );
}

// Gold accent button
interface GoldButtonProps {
  children: React.ReactNode;
  style?: object;
  variant?: 'primary' | 'outline';
}

export function GoldButton({ children, style, variant = 'primary' }: GoldButtonProps) {
  if (variant === 'outline') {
    return (
      <View style={[styles.goldButtonOutline, style]}>
        {children}
      </View>
    );
  }

  return (
    <LinearGradient
      colors={CorduroyTheme.gradients.goldButton as unknown as string[]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.goldButton, style]}>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  patternOverlay: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
  },
  card: {
    backgroundColor: CorduroyTheme.colors.card.primary,
    borderRadius: CorduroyTheme.borderRadius.lg,
    overflow: 'hidden',
    ...CorduroyTheme.borders.subtle,
    ...CorduroyTheme.shadows.card,
  },
  cardFeatured: {
    ...CorduroyTheme.borders.gold,
  },
  cardElevated: {
    backgroundColor: CorduroyTheme.colors.card.elevated,
    ...CorduroyTheme.shadows.elevated,
  },
  cardTexture: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  goldButton: {
    borderRadius: CorduroyTheme.borderRadius.md,
    ...CorduroyTheme.shadows.button,
  },
  goldButtonOutline: {
    borderRadius: CorduroyTheme.borderRadius.md,
    borderWidth: 2,
    borderColor: CorduroyTheme.colors.gold.primary,
    backgroundColor: 'transparent',
  },
});
