import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { CorduroyBackground, CorduroyCard, GoldButton } from '@/components/CorduroyBackground';
import { CorduroyTheme } from '@/constants/corduroy-theme';
import { useAlert } from '@/context/AlertContext';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 48;

type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Elite';
type Category = 'powerlifting' | 'running' | 'calisthenics';

interface Program {
  id: string;
  name: string;
  subtitle: string;
  duration: string;
  workoutsPerWeek: number;
  difficulty: Difficulty;
  icon: string;
  features: string[];
  isPremium: boolean;
}

interface ProgramCategory {
  id: Category;
  title: string;
  icon: string;
  description: string;
  programs: Program[];
}

const programCategories: ProgramCategory[] = [
  {
    id: 'powerlifting',
    title: 'POWERLIFTING',
    icon: '🏋️',
    description: 'Build raw strength with proven programs',
    programs: [
      {
        id: 'bench-315',
        name: '315 Bench Press',
        subtitle: 'In 12 Weeks',
        duration: '12 weeks',
        workoutsPerWeek: 4,
        difficulty: 'Advanced',
        icon: '🔩',
        features: ['Progressive overload protocol', 'Accessory work included', 'Deload weeks built-in'],
        isPremium: true,
      },
      {
        id: 'squat-405',
        name: '405 Squat Protocol',
        subtitle: 'Build Monster Legs',
        duration: '16 weeks',
        workoutsPerWeek: 4,
        difficulty: 'Elite',
        icon: '🦵',
        features: ['Squat specialization', 'Mobility work', 'Peak week programming'],
        isPremium: true,
      },
      {
        id: 'deadlift-500',
        name: '500 Deadlift Builder',
        subtitle: 'Ultimate Back Power',
        duration: '20 weeks',
        workoutsPerWeek: 3,
        difficulty: 'Elite',
        icon: '💀',
        features: ['Conventional & sumo variations', 'Grip strength focus', 'Competition prep ready'],
        isPremium: true,
      },
    ],
  },
  {
    id: 'running',
    title: 'RUNNING',
    icon: '🏃',
    description: 'From beginner to elite runner',
    programs: [
      {
        id: '5k-sub20',
        name: 'Sub-20 Minute 5K',
        subtitle: 'Speed Development',
        duration: '10 weeks',
        workoutsPerWeek: 5,
        difficulty: 'Advanced',
        icon: '⚡',
        features: ['Interval training', 'Tempo runs', 'Race day strategy'],
        isPremium: true,
      },
      {
        id: 'marathon-sub3',
        name: 'Sub-3 Hour Marathon',
        subtitle: 'Elite Endurance',
        duration: '18 weeks',
        workoutsPerWeek: 6,
        difficulty: 'Elite',
        icon: '🏅',
        features: ['Long run progressions', 'Nutrition guidance', 'Taper protocol'],
        isPremium: true,
      },
      {
        id: 'mile-sub6',
        name: 'Mile Under 6 Minutes',
        subtitle: 'Pure Speed',
        duration: '8 weeks',
        workoutsPerWeek: 4,
        difficulty: 'Intermediate',
        icon: '🔥',
        features: ['Track workouts', 'Speed drills', 'Race pacing'],
        isPremium: true,
      },
    ],
  },
  {
    id: 'calisthenics',
    title: 'CALISTHENICS',
    icon: '💪',
    description: 'Master your bodyweight',
    programs: [
      {
        id: 'pullups-20',
        name: '20 Pull-ups Program',
        subtitle: 'Build a Strong Back',
        duration: '8 weeks',
        workoutsPerWeek: 3,
        difficulty: 'Intermediate',
        icon: '🦍',
        features: ['Greasing the groove', 'Weighted progressions', 'Grip variations'],
        isPremium: true,
      },
      {
        id: 'pushups-100',
        name: '100 Push-ups Straight',
        subtitle: 'Endless Endurance',
        duration: '6 weeks',
        workoutsPerWeek: 4,
        difficulty: 'Advanced',
        icon: '💯',
        features: ['Volume building', 'Form perfection', 'Mental toughness'],
        isPremium: true,
      },
      {
        id: 'muscleup',
        name: 'Muscle-up Mastery',
        subtitle: 'The Ultimate Skill',
        duration: '12 weeks',
        workoutsPerWeek: 4,
        difficulty: 'Elite',
        icon: '🎯',
        features: ['Progression exercises', 'Explosive training', 'Technique drills'],
        isPremium: true,
      },
    ],
  },
];

const difficultyColors: Record<Difficulty, { bg: string; text: string; border: string }> = {
  Beginner: {
    bg: 'rgba(74, 159, 110, 0.2)',
    text: '#4a9f6e',
    border: 'rgba(74, 159, 110, 0.4)',
  },
  Intermediate: {
    bg: 'rgba(212, 175, 55, 0.2)',
    text: CorduroyTheme.colors.gold.primary,
    border: 'rgba(212, 175, 55, 0.4)',
  },
  Advanced: {
    bg: 'rgba(232, 135, 68, 0.2)',
    text: '#e88744',
    border: 'rgba(232, 135, 68, 0.4)',
  },
  Elite: {
    bg: 'rgba(196, 92, 92, 0.2)',
    text: '#c45c5c',
    border: 'rgba(196, 92, 92, 0.4)',
  },
};

function ProgramCard({ program, index }: { program: Program; index: number }) {
  const { showAlert } = useAlert();

  const handlePress = () => {
    showAlert({
      title: 'Premium Program',
      message: `"${program.name}" is a premium program.\n\nUnlock all training programs with Type3 Premium for:\n\n✓ Unlimited program access\n✓ Video tutorials\n✓ Progress tracking\n✓ Coach support`,
      type: 'info',
      icon: 'lock',
      buttons: [
        { text: 'Maybe Later', style: 'cancel' },
        { text: 'Learn More', onPress: () => console.log('Premium upsell') },
      ],
    });
  };

  const colors = difficultyColors[program.difficulty];
  const isElite = program.difficulty === 'Elite';

  return (
    <Animated.View entering={FadeInRight.delay(index * 100).duration(400)}>
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [pressed && styles.cardPressed]}>
        <CorduroyCard style={styles.programCard} featured={isElite} elevated>
          {/* Premium Badge */}
          {program.isPremium && (
            <View style={styles.premiumBadge}>
              <Text style={styles.premiumIcon}>🔒</Text>
              <Text style={styles.premiumText}>PREMIUM</Text>
            </View>
          )}

          {/* Card Content */}
          <View style={styles.cardContent}>
            <View style={[styles.iconContainer, isElite && styles.iconContainerElite]}>
              <Text style={styles.programIcon}>{program.icon}</Text>
            </View>

            <View style={styles.programInfo}>
              <Text style={styles.programName}>{program.name}</Text>
              <Text style={styles.programSubtitle}>{program.subtitle}</Text>

              <View style={styles.programMeta}>
                <View style={styles.metaItem}>
                  <Text style={styles.metaIcon}>📅</Text>
                  <Text style={styles.metaText}>{program.duration}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaIcon}>💪</Text>
                  <Text style={styles.metaText}>{program.workoutsPerWeek}x/week</Text>
                </View>
              </View>
            </View>

            <View style={[styles.difficultyBadge, { backgroundColor: colors.bg, borderColor: colors.border }]}>
              <Text style={[styles.difficultyText, { color: colors.text }]}>{program.difficulty}</Text>
            </View>
          </View>

          {/* Features */}
          <View style={styles.featuresContainer}>
            {program.features.map((feature, i) => (
              <View key={i} style={styles.featureItem}>
                <Text style={styles.featureCheck}>✓</Text>
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>

          {/* CTA */}
          <View style={styles.ctaContainer}>
            <GoldButton style={styles.ctaButton} variant="outline">
              <View style={styles.ctaInner}>
                <Text style={styles.ctaIcon}>🔓</Text>
                <Text style={styles.ctaText}>Unlock Program</Text>
              </View>
            </GoldButton>
          </View>
        </CorduroyCard>
      </Pressable>
    </Animated.View>
  );
}

function CategorySection({ category, index }: { category: ProgramCategory; index: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 150).duration(500)} style={styles.categorySection}>
      {/* Category Header */}
      <View style={styles.categoryHeader}>
        <View style={styles.categoryTitleRow}>
          <Text style={styles.categoryIcon}>{category.icon}</Text>
          <Text style={styles.categoryTitle}>{category.title}</Text>
        </View>
        <Text style={styles.categoryDescription}>{category.description}</Text>
      </View>

      {/* Programs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.programsScroll}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + 16}>
        {category.programs.map((program, i) => (
          <ProgramCard key={program.id} program={program} index={i} />
        ))}
      </ScrollView>
    </Animated.View>
  );
}

export default function TrainingProgramsScreen() {
  return (
    <CorduroyBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}>
            <View style={styles.backButtonInner}>
              <Text style={styles.backText}>←</Text>
            </View>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>TRAINING PROGRAMS</Text>
            <View style={styles.headerUnderline} />
            <Text style={styles.headerSubtitle}>EXPERT-DESIGNED PROGRAMS</Text>
          </View>
          <View style={styles.headerRight} />
        </Animated.View>

        {/* Premium Banner */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <Pressable style={styles.premiumBanner}>
            <CorduroyCard style={styles.premiumBannerCard} featured>
              <View style={styles.premiumBannerContent}>
                <Text style={styles.premiumBannerIcon}>👑</Text>
                <View style={styles.premiumBannerText}>
                  <Text style={styles.premiumBannerTitle}>Unlock All Programs</Text>
                  <Text style={styles.premiumBannerSubtitle}>Get unlimited access with Premium</Text>
                </View>
              </View>
              <View style={styles.premiumBannerCta}>
                <Text style={styles.premiumBannerCtaText}>$9.99/mo</Text>
              </View>
            </CorduroyCard>
          </Pressable>
        </Animated.View>

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.scrollContent}>

          {programCategories.map((category, index) => (
            <CategorySection key={category.id} category={category} index={index} />
          ))}

          {/* Bottom CTA */}
          <Animated.View entering={FadeInDown.delay(600).duration(400)} style={styles.bottomCta}>
            <CorduroyCard style={styles.bottomCtaCard} featured>
              <View style={styles.bottomCtaContent}>
                <Text style={styles.bottomCtaIcon}>🚀</Text>
                <Text style={styles.bottomCtaTitle}>Ready to Transform?</Text>
                <Text style={styles.bottomCtaText}>
                  Join thousands of athletes who've achieved their goals with our programs.
                </Text>
                <Pressable style={({ pressed }) => [pressed && styles.bottomCtaButtonPressed]}>
                  <GoldButton style={styles.bottomCtaButton}>
                    <Text style={styles.bottomCtaButtonText}>Start Free Trial</Text>
                  </GoldButton>
                </Pressable>
              </View>
            </CorduroyCard>
          </Animated.View>

          <View style={{ height: 40 }} />
        </ScrollView>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 48,
    height: 48,
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  backButtonInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: CorduroyTheme.colors.card.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...CorduroyTheme.borders.subtle,
  },
  backText: {
    color: CorduroyTheme.colors.text.cream,
    fontSize: 22,
    fontWeight: '600',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    letterSpacing: 3,
  },
  headerUnderline: {
    width: 40,
    height: 2,
    backgroundColor: CorduroyTheme.colors.gold.primary,
    marginVertical: 8,
    borderRadius: 1,
  },
  headerSubtitle: {
    fontSize: 10,
    color: CorduroyTheme.colors.text.secondary,
    fontWeight: '600',
    letterSpacing: 2,
  },
  headerRight: {
    width: 48,
  },
  premiumBanner: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  premiumBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  premiumBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  premiumBannerIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  premiumBannerText: {
    flex: 1,
  },
  premiumBannerTitle: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  premiumBannerSubtitle: {
    color: CorduroyTheme.colors.text.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  premiumBannerCta: {
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    ...CorduroyTheme.borders.gold,
  },
  premiumBannerCtaText: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  categorySection: {
    marginBottom: 32,
  },
  categoryHeader: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  categoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  categoryIcon: {
    fontSize: 24,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    letterSpacing: 3,
  },
  categoryDescription: {
    fontSize: 13,
    color: CorduroyTheme.colors.text.secondary,
  },
  programsScroll: {
    paddingHorizontal: 20,
    gap: 16,
  },
  programCard: {
    width: CARD_WIDTH,
    padding: 20,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  premiumBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CorduroyTheme.colors.navy.darkest,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
    zIndex: 10,
    ...CorduroyTheme.borders.gold,
  },
  premiumIcon: {
    fontSize: 12,
  },
  premiumText: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    marginTop: 8,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: CorduroyTheme.colors.navy.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...CorduroyTheme.borders.subtle,
  },
  iconContainerElite: {
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    ...CorduroyTheme.borders.gold,
  },
  programIcon: {
    fontSize: 32,
  },
  programInfo: {
    flex: 1,
  },
  programName: {
    fontSize: 20,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 4,
  },
  programSubtitle: {
    fontSize: 13,
    color: CorduroyTheme.colors.text.secondary,
    marginBottom: 12,
  },
  programMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaIcon: {
    fontSize: 12,
  },
  metaText: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.offWhite,
    fontWeight: '600',
  },
  difficultyBadge: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
    borderWidth: 1,
  },
  difficultyText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  featuresContainer: {
    backgroundColor: CorduroyTheme.colors.navy.dark,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    gap: 8,
    ...CorduroyTheme.borders.subtle,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureCheck: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  featureText: {
    color: CorduroyTheme.colors.text.offWhite,
    fontSize: 13,
  },
  ctaContainer: {
    alignItems: 'center',
  },
  ctaButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  ctaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctaIcon: {
    fontSize: 16,
  },
  ctaText: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  bottomCta: {
    marginHorizontal: 20,
  },
  bottomCtaCard: {
    padding: 0,
  },
  bottomCtaContent: {
    padding: 24,
    alignItems: 'center',
  },
  bottomCtaIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  bottomCtaTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 8,
  },
  bottomCtaText: {
    fontSize: 14,
    color: CorduroyTheme.colors.text.secondary,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  bottomCtaButton: {
    paddingVertical: 16,
    paddingHorizontal: 40,
  },
  bottomCtaButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  bottomCtaButtonText: {
    color: CorduroyTheme.colors.navy.darkest,
    fontSize: 16,
    fontWeight: '700',
  },
});
