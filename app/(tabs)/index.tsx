import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { Icon } from '@/components/Icon';

const TOTAL_CHALLENGES = 100;

function ProgressRing({ progress, size, strokeWidth }: {
  progress: number;
  size: number;
  strokeWidth: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={Theme.colors.border}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={Theme.colors.accent}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function HomeScreen() {
  const { userProfile } = useAuth();

  const completedChallenges = userProfile?.completedChallenges || 0;
  const progressPercent = (completedChallenges / TOTAL_CHALLENGES) * 100;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header Navigation */}
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}
            onPress={() => router.push('/leaderboard')}>
            <Icon name="trophy" size={20} color={Theme.colors.text.secondary} strokeWidth={1.5} />
            <Text style={styles.headerButtonLabel}>Ranks</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}
            onPress={() => router.push('/profile')}>
            <Icon name="user" size={20} color={Theme.colors.accent} strokeWidth={1.5} />
            <Text style={[styles.headerButtonLabel, styles.headerButtonLabelActive]}>Profile</Text>
          </Pressable>
        </View>

        <View style={styles.content}>
          {/* Title Section */}
          <View style={styles.titleContainer}>
            <Text style={styles.title}>TYPE3</Text>
            <View style={styles.titleUnderline} />
            <Text style={styles.tagline}>CLIMB THE LEADERBOARD</Text>
          </View>

          {/* Main CTA Button */}
          <Pressable
            style={({ pressed }) => [styles.mainButton, pressed && styles.buttonPressed]}
            onPress={() => router.push('/challenges')}>
            <Text style={styles.buttonText}>START CHALLENGE</Text>
            <Icon name="arrow-right" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
          </Pressable>

          {/* Progress Card - Compact */}
          <View style={styles.statsCard}>
            <View style={styles.progressContent}>
              <View style={styles.progressRingContainer}>
                <ProgressRing progress={progressPercent} size={48} strokeWidth={2} />
                <View style={styles.progressRingInner}>
                  <Text style={styles.progressPercent}>{Math.round(progressPercent)}%</Text>
                </View>
              </View>
              <View style={styles.progressInfo}>
                <Text style={styles.progressCount}>
                  <Text style={styles.progressCountHighlight}>{completedChallenges}</Text>
                  /{TOTAL_CHALLENGES}
                </Text>
                <Text style={styles.progressLabel}>COMPLETED</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Bottom branding */}
        <View style={styles.bottomBranding}>
          <View style={styles.brandLine} />
          <Text style={styles.brandText}>EST. 2024</Text>
          <View style={styles.brandLine} />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  headerButton: {
    alignItems: 'center',
    gap: 6,
  },
  headerButtonPressed: {
    opacity: 0.6,
  },
  headerButtonLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wider,
    textTransform: 'uppercase',
  },
  headerButtonLabelActive: {
    color: Theme.colors.text.secondary,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 56,
    letterSpacing: Theme.typography.tracking.logo,
    color: Theme.colors.text.primary,
  },
  titleUnderline: {
    width: 48,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginVertical: 16,
  },
  tagline: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
  },
  statsCard: {
    width: '100%',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.md,
    marginTop: 32,
    ...Theme.borders.thin,
  },
  progressContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  progressRingContainer: {
    position: 'relative',
    width: 48,
    height: 48,
  },
  progressRingInner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressPercent: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.primary,
  },
  progressInfo: {
    flex: 1,
  },
  progressCount: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.muted,
  },
  progressCountHighlight: {
    color: Theme.colors.text.primary,
  },
  progressLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wider,
  },
  mainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 18,
    paddingHorizontal: 48,
    borderRadius: Theme.radius.md,
    gap: 12,
  },
  buttonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.widest,
  },
  bottomBranding: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 20,
    gap: 16,
  },
  brandLine: {
    width: 32,
    height: 1,
    backgroundColor: Theme.colors.border,
  },
  brandText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
  },
});
