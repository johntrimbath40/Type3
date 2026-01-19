import { Pressable, StyleSheet, Text, View, Dimensions } from 'react-native';
import { Link, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { CorduroyBackground, CorduroyCard, GoldButton } from '@/components/CorduroyBackground';
import { CorduroyTheme } from '@/constants/corduroy-theme';

const { width } = Dimensions.get('window');

function AnimatedGoldButton() {
  const glow = useSharedValue(0.4);

  useEffect(() => {
    glow.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.4, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  return (
    <Link href="/challenges" asChild>
      <Pressable style={({ pressed }) => [pressed && styles.buttonPressed]}>
        <View style={styles.buttonWrapper}>
          <Animated.View style={[styles.buttonGlow, glowStyle]} />
          <GoldButton style={styles.mainButton}>
            <Text style={styles.buttonText}>START CHALLENGE</Text>
          </GoldButton>
        </View>
      </Pressable>
    </Link>
  );
}

export default function HomeScreen() {
  return (
    <CorduroyBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header Navigation */}
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}
            onPress={() => router.push('/leaderboard')}>
            <View style={styles.headerButtonInner}>
              <Text style={styles.headerButtonIcon}>🏆</Text>
            </View>
            <Text style={styles.headerButtonLabel}>Ranks</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}
            onPress={() => router.push('/profile')}>
            <View style={[styles.headerButtonInner, styles.headerButtonGold]}>
              <Text style={styles.headerButtonIcon}>👤</Text>
            </View>
            <Text style={styles.headerButtonLabel}>Profile</Text>
          </Pressable>
        </View>

        <View style={styles.content}>
          {/* Title Section */}
          <View style={styles.titleContainer}>
            <Text style={styles.title}>JOHNS APP</Text>
            <View style={styles.titleUnderline} />
            <Text style={styles.tagline}>PROVE YOUR STRENGTH</Text>
          </View>

          {/* Stats Card */}
          <CorduroyCard style={styles.statsCard} featured>
            <View style={styles.statsContent}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>100</Text>
                <Text style={styles.statLabel}>Challenges</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>4</Text>
                <Text style={styles.statLabel}>Levels</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>∞</Text>
                <Text style={styles.statLabel}>Potential</Text>
              </View>
            </View>
          </CorduroyCard>

          {/* Main CTA Button */}
          <AnimatedGoldButton />

          {/* Training Programs Card */}
          <Pressable
            style={({ pressed }) => [pressed && styles.programsCardPressed]}
            onPress={() => router.push('/training-programs')}>
            <CorduroyCard style={styles.programsCard} elevated>
              <View style={styles.programsCardInner}>
                <View style={styles.programsCardContent}>
                  <Text style={styles.programsCardIcon}>📚</Text>
                  <View style={styles.programsCardText}>
                    <Text style={styles.programsCardTitle}>Training Programs</Text>
                    <Text style={styles.programsCardSubtitle}>Expert 12-week programs</Text>
                  </View>
                </View>
                <View style={styles.programsCardBadge}>
                  <Text style={styles.programsCardBadgeText}>NEW</Text>
                </View>
              </View>
            </CorduroyCard>
          </Pressable>
        </View>

        {/* Bottom branding */}
        <View style={styles.bottomBranding}>
          <View style={styles.brandLine} />
          <Text style={styles.brandText}>EST. 2024</Text>
          <View style={styles.brandLine} />
        </View>
      </SafeAreaView>
    </CorduroyBackground>
  );
}

const styles = StyleSheet.create({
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
  },
  headerButtonPressed: {
    opacity: 0.7,
  },
  headerButtonInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: CorduroyTheme.colors.card.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...CorduroyTheme.borders.subtle,
  },
  headerButtonGold: {
    ...CorduroyTheme.borders.gold,
  },
  headerButtonIcon: {
    fontSize: 24,
  },
  headerButtonLabel: {
    fontSize: 11,
    color: CorduroyTheme.colors.text.secondary,
    marginTop: 6,
    fontWeight: '600',
    letterSpacing: 1,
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
    fontSize: 52,
    fontFamily: 'BebasNeue_400Regular',
    letterSpacing: 8,
    color: CorduroyTheme.colors.text.cream,
    textShadowColor: 'rgba(212, 175, 55, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  titleUnderline: {
    width: 60,
    height: 3,
    backgroundColor: CorduroyTheme.colors.gold.primary,
    marginVertical: 12,
    borderRadius: 2,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    color: CorduroyTheme.colors.text.secondary,
    letterSpacing: 6,
  },
  statsCard: {
    width: '100%',
    marginBottom: 40,
  },
  statsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: '800',
    color: CorduroyTheme.colors.gold.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: CorduroyTheme.colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 2,
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: CorduroyTheme.colors.gold.muted,
  },
  buttonWrapper: {
    position: 'relative',
  },
  buttonGlow: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    backgroundColor: CorduroyTheme.colors.gold.primary,
    borderRadius: 20,
  },
  mainButton: {
    paddingVertical: 20,
    paddingHorizontal: 52,
  },
  buttonPressed: {
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    color: CorduroyTheme.colors.navy.darkest,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 3,
    textAlign: 'center',
  },
  programsCard: {
    width: '100%',
    marginTop: 32,
  },
  programsCardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  programsCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
  },
  programsCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  programsCardIcon: {
    fontSize: 28,
  },
  programsCardText: {},
  programsCardTitle: {
    color: CorduroyTheme.colors.text.cream,
    fontSize: 16,
    fontWeight: '700',
  },
  programsCardSubtitle: {
    color: CorduroyTheme.colors.text.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  programsCardBadge: {
    backgroundColor: CorduroyTheme.colors.gold.primary,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  programsCardBadgeText: {
    color: CorduroyTheme.colors.navy.darkest,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  bottomBranding: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 20,
    gap: 16,
  },
  brandLine: {
    width: 40,
    height: 1,
    backgroundColor: CorduroyTheme.colors.gold.muted,
  },
  brandText: {
    fontSize: 10,
    color: CorduroyTheme.colors.text.muted,
    letterSpacing: 3,
    fontWeight: '600',
  },
});
