// Onboarding Screen
// First-time user experience with swipeable slides

import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Pressable,
  FlatList,
  ViewToken,
} from 'react-native';
import { router } from 'expo-router';
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
} from 'react-native-reanimated';
import { Theme } from '@/constants/theme';
import { Icon, IconName } from '@/components/Icon';
import { useOnboarding } from '@/context/OnboardingContext';

const { width, height } = Dimensions.get('window');

interface Slide {
  id: string;
  icon: IconName;
  title: string;
  subtitle?: string;
  description: string;
}

const slides: Slide[] = [
  {
    id: '1',
    icon: 'target',
    title: 'TYPE3',
    subtitle: 'WELCOME',
    description: 'The ultimate fitness challenge platform for those who demand more.',
  },
  {
    id: '2',
    icon: 'trophy',
    title: '100 CHALLENGES',
    description: 'From beginner to elite. Strength, endurance, calisthenics, and more. Complete them all.',
  },
  {
    id: '3',
    icon: 'video',
    title: 'VIDEO PROOF',
    description: 'Submit video evidence of your achievements. Every challenge is verified for authenticity.',
  },
  {
    id: '4',
    icon: 'trending-up',
    title: 'CLIMB THE RANKS',
    description: 'Compete with others. Rise through the leaderboard. Prove you belong among the elite.',
  },
];

export default function OnboardingScreen() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useSharedValue(0);
  const { completeOnboarding } = useOnboarding();

  const handleSkip = async () => {
    await completeOnboarding();
    router.replace('/login');
  };

  const handleGetStarted = async () => {
    await completeOnboarding();
    router.replace('/login');
  };

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    }
  };

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const renderSlide = ({ item, index }: { item: Slide; index: number }) => (
    <View style={styles.slide}>
      <Animated.View
        entering={FadeInDown.delay(200).duration(600)}
        style={styles.slideContent}>
        {/* Icon */}
        <View style={styles.iconContainer}>
          <Icon
            name={item.icon}
            size={item.id === '1' ? 80 : 64}
            color={Theme.colors.text.primary}
            strokeWidth={1}
          />
        </View>

        {/* Title */}
        <Text style={[styles.title, item.id === '1' && styles.logoTitle]}>
          {item.title}
        </Text>

        {/* Subtitle (for first slide) */}
        {item.subtitle && (
          <Text style={styles.subtitle}>{item.subtitle}</Text>
        )}

        {/* Description */}
        <Text style={styles.description}>{item.description}</Text>
      </Animated.View>
    </View>
  );

  const isLastSlide = currentIndex === slides.length - 1;

  return (
    <View style={styles.container}>
      {/* Skip Button */}
      {!isLastSlide && (
        <Animated.View entering={FadeIn.delay(400)} style={styles.skipContainer}>
          <Pressable
            onPress={handleSkip}
            style={({ pressed }) => [styles.skipButton, pressed && { opacity: 0.6 }]}>
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        </Animated.View>
      )}

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        bounces={false}
        onScroll={(event) => {
          scrollX.value = event.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={16}
      />

      {/* Bottom Section */}
      <View style={styles.bottomSection}>
        {/* Pagination Dots */}
        <View style={styles.pagination}>
          {slides.map((_, index) => (
            <Pressable
              key={index}
              onPress={() => flatListRef.current?.scrollToIndex({ index })}
              style={styles.dotPressable}>
              <View
                style={[
                  styles.dot,
                  currentIndex === index && styles.dotActive,
                ]}
              />
            </Pressable>
          ))}
        </View>

        {/* Action Button */}
        {isLastSlide ? (
          <Animated.View entering={FadeInDown.duration(400)}>
            <Pressable
              onPress={handleGetStarted}
              style={({ pressed }) => [
                styles.getStartedButton,
                pressed && { opacity: 0.8 },
              ]}>
              <Text style={styles.getStartedText}>Get Started</Text>
              <Icon name="arrow-right" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
            </Pressable>
          </Animated.View>
        ) : (
          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextButton,
              pressed && { opacity: 0.6 },
            ]}>
            <Text style={styles.nextText}>Next</Text>
            <Icon name="chevron-right" size={18} color={Theme.colors.text.primary} strokeWidth={1.5} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  skipContainer: {
    position: 'absolute',
    top: 60,
    right: 24,
    zIndex: 10,
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skipText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  slide: {
    width,
    height,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  slideContent: {
    alignItems: 'center',
    marginTop: -60,
  },
  iconContainer: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['3xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
    textAlign: 'center',
    marginBottom: 8,
  },
  logoTitle: {
    fontSize: Theme.typography.size['4xl'],
    letterSpacing: Theme.typography.tracking.logo,
  },
  subtitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 24,
  },
  description: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 300,
    marginTop: 16,
  },
  bottomSection: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 32,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dotPressable: {
    padding: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Theme.colors.text.muted,
  },
  dotActive: {
    backgroundColor: Theme.colors.text.primary,
    width: 24,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    gap: 8,
  },
  nextText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  getStartedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: Theme.radius.md,
    gap: 10,
  },
  getStartedText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.wide,
  },
});
