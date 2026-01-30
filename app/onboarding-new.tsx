import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Dimensions,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  FadeIn,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useOnboarding } from '@/context/OnboardingContext';
import { Division } from '@/types/firebase';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Experience levels
const EXPERIENCE_LEVELS = [
  { id: 'beginner', label: 'BEGINNER', subtext: 'UNDER 1 YEAR' },
  { id: 'intermediate', label: 'INTERMEDIATE', subtext: '1-3 YEARS' },
  { id: 'advanced', label: 'ADVANCED', subtext: '3+ YEARS' },
  { id: 'elite', label: 'ELITE', subtext: 'COMPETING / PRO' },
];

// Goals
const GOALS = [
  { id: 'compete', label: 'COMPETE FOR #1', featured: true },
  { id: 'build_muscle', label: 'BUILD MUSCLE' },
  { id: 'lose_fat', label: 'LOSE FAT' },
  { id: 'get_stronger', label: 'GET STRONGER' },
  { id: 'improve_cardio', label: 'IMPROVE CARDIO' },
  { id: 'learn_skills', label: 'LEARN SKILLS' },
];

// Categories
const CATEGORIES = [
  { id: 'strength', label: 'STRENGTH' },
  { id: 'endurance', label: 'ENDURANCE' },
  { id: 'calisthenics', label: 'CALISTHENICS' },
  { id: 'explosive', label: 'EXPLOSIVENESS' },
  { id: 'acrobatics', label: 'ACROBATICS' },
];

// Divisions
const DIVISIONS = [
  { id: 'open', label: 'OPEN' },
  { id: 'womens', label: "WOMEN'S" },
];

// US States
const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
  'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
  'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
  'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
  'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
  'Wisconsin', 'Wyoming',
];

// Countries (common ones first, then alphabetical)
const COUNTRIES = [
  'United States', 'Canada', 'United Kingdom', 'Australia', 'Germany', 'France', 'Brazil',
  'Mexico', 'Spain', 'Italy', 'Netherlands', 'Sweden', 'Norway', 'Denmark', 'Japan',
  'South Korea', 'India', 'Other',
];

const TOTAL_SLIDES = 7;

// Selection button component
function SelectionButton({
  label,
  subtext,
  isSelected,
  onPress,
  style,
  featured,
}: {
  label: string;
  subtext?: string;
  isSelected: boolean;
  onPress: () => void;
  style?: any;
  featured?: boolean;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15 });
  };

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        style={[
          styles.selectionButton,
          isSelected && styles.selectionButtonSelected,
        ]}
      >
        <Text style={[
          styles.selectionLabel,
          isSelected && styles.selectionLabelSelected,
          featured && styles.selectionLabelFeatured,
        ]}>
          {label}
        </Text>
        {subtext && (
          <Text style={styles.selectionSubtext}>{subtext}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

// Slide 1: Hook
function HookSlide() {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <View style={styles.hookSection}>
          <View style={styles.hookContainer}>
            <Text style={styles.hookNumber}>100</Text>
            <Text style={styles.hookLabelSmall}>CHALLENGES</Text>
          </View>

          <View style={styles.hookDivider} />

          <View style={styles.hookContainer}>
            <Text style={styles.hookNumberDark}>0</Text>
            <Text style={styles.hookLabelSmall}>FINISHERS</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// Slide 2: Rules
function RulesSlide() {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <View style={styles.rulesContainer}>
          <Text style={styles.rulesTextLarge}>VIDEO</Text>
          <Text style={styles.rulesTextLarge}>PROOF</Text>
          <Text style={styles.rulesTextDark}>OR IT</Text>
          <Text style={styles.rulesTextLarge}>DIDN'T</Text>
          <Text style={styles.rulesTextLarge}>HAPPEN</Text>
        </View>

        <Text style={styles.rulesSubtext}>
          EVERY SUBMISSION IS HUMAN VERIFIED FOR AUTHENTICITY.
        </Text>
      </View>
    </View>
  );
}

// Slide 3: Experience
function ExperienceSlide({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.questionText}>HOW LONG HAVE</Text>
        <Text style={styles.questionText}>YOU BEEN</Text>
        <Text style={styles.questionTextBold}>TRAINING?</Text>

        <View style={styles.optionsContainer}>
          {EXPERIENCE_LEVELS.map((level) => (
            <SelectionButton
              key={level.id}
              label={level.label}
              subtext={level.subtext}
              isSelected={selected === level.id}
              onPress={() => onSelect(level.id)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

// Slide 4: Goals
function GoalsSlide({
  selected,
  onToggle,
}: {
  selected: Set<string>;
  onToggle: (id: string) => void;
}) {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.questionText}>WHAT ARE YOUR</Text>
        <Text style={styles.questionTextBold}>GOALS?</Text>
        <Text style={styles.selectMultipleText}>SELECT ALL THAT APPLY</Text>

        <View style={styles.optionsContainerGrid}>
          {GOALS.map((goal) => (
            <SelectionButton
              key={goal.id}
              label={goal.label}
              isSelected={selected.has(goal.id)}
              onPress={() => onToggle(goal.id)}
              style={goal.featured ? styles.gridItemFeatured : styles.gridItem}
              featured={goal.featured}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

// Slide 5: Categories
function CategoriesSlide({
  selected,
  onToggle,
}: {
  selected: Set<string>;
  onToggle: (id: string) => void;
}) {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.questionText}>WHAT DO YOU</Text>
        <Text style={styles.questionText}>NEED TO</Text>
        <Text style={styles.questionTextBold}>IMPROVE?</Text>
        <Text style={styles.selectMultipleText}>SELECT ALL THAT APPLY</Text>

        <View style={styles.optionsContainer}>
          {CATEGORIES.map((category) => (
            <SelectionButton
              key={category.id}
              label={category.label}
              isSelected={selected.has(category.id)}
              onPress={() => onToggle(category.id)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

// Slide 6: Location
function LocationSlide({
  country,
  usState,
  onSelectCountry,
  onSelectState,
}: {
  country: string | null;
  usState: string | null;
  onSelectCountry: (country: string) => void;
  onSelectState: (state: string) => void;
}) {
  const showStates = country === 'United States';

  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.questionText}>WHERE ARE YOU</Text>
        <Text style={styles.questionTextBold}>LOCATED?</Text>

        {!showStates ? (
          <ScrollView
            style={styles.locationScroll}
            contentContainerStyle={styles.locationScrollContent}
            showsVerticalScrollIndicator={false}
          >
            {COUNTRIES.map((c) => (
              <Pressable
                key={c}
                onPress={() => onSelectCountry(c)}
                style={[
                  styles.locationOption,
                  country === c && styles.locationOptionSelected,
                ]}
              >
                <Text
                  style={[
                    styles.locationOptionText,
                    country === c && styles.locationOptionTextSelected,
                  ]}
                >
                  {c.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <>
            <Pressable
              onPress={() => onSelectCountry('')}
              style={styles.changeCountryButton}
            >
              <Text style={styles.changeCountryText}>← CHANGE COUNTRY</Text>
            </Pressable>
            <ScrollView
              style={styles.locationScroll}
              contentContainerStyle={styles.locationScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {US_STATES.map((s) => (
                <Pressable
                  key={s}
                  onPress={() => onSelectState(s)}
                  style={[
                    styles.locationOption,
                    usState === s && styles.locationOptionSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.locationOptionText,
                      usState === s && styles.locationOptionTextSelected,
                    ]}
                  >
                    {s.toUpperCase()}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </>
        )}
      </View>
    </View>
  );
}

// Slide 7: Division
function DivisionSlide({
  selected,
  onSelect,
}: {
  selected: Division | null;
  onSelect: (id: Division) => void;
}) {
  return (
    <View style={styles.slide}>
      <View style={styles.slideContent}>
        <Text style={styles.questionText}>SELECT YOUR</Text>
        <Text style={styles.questionTextBold}>DIVISION</Text>

        <View style={styles.divisionContainer}>
          {DIVISIONS.map((division) => (
            <Pressable
              key={division.id}
              onPress={() => onSelect(division.id as Division)}
              style={[
                styles.divisionButton,
                selected === division.id && styles.divisionButtonSelected,
              ]}
            >
              <Text style={[
                styles.divisionLabel,
                selected === division.id && styles.divisionLabelSelected,
              ]}>
                {division.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

export default function OnboardingNewScreen() {
  const { setSurveyData, completeOnboarding } = useOnboarding();
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [saving, setSaving] = useState(false);

  // Selection states
  const [experience, setExperience] = useState<string | null>(null);
  const [goals, setGoals] = useState<Set<string>>(new Set());
  const [categories, setCategories] = useState<Set<string>>(new Set());
  const [country, setCountry] = useState<string | null>(null);
  const [usState, setUsState] = useState<string | null>(null);
  const [division, setDivision] = useState<Division | null>(null);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (slideIndex !== currentSlide) {
      setCurrentSlide(slideIndex);
      Haptics.selectionAsync();
    }
  };

  const goToSlide = (index: number) => {
    scrollViewRef.current?.scrollTo({ x: index * SCREEN_WIDTH, animated: true });
  };

  const handleNext = () => {
    if (currentSlide < TOTAL_SLIDES - 1) {
      goToSlide(currentSlide + 1);
    } else {
      handleFinish();
    }
  };

  const toggleGoal = (id: string) => {
    Haptics.selectionAsync();
    setGoals((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleCategory = (id: string) => {
    Haptics.selectionAsync();
    setCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectExperience = (id: string) => {
    Haptics.selectionAsync();
    setExperience(id);
  };

  const selectDivision = (id: Division) => {
    Haptics.selectionAsync();
    setDivision(id);
  };

  const selectCountry = (c: string) => {
    Haptics.selectionAsync();
    setCountry(c || null);
    if (c !== 'United States') {
      setUsState(null);
    }
  };

  const selectState = (s: string) => {
    Haptics.selectionAsync();
    setUsState(s);
  };

  const canProceed = () => {
    switch (currentSlide) {
      case 0: // Hook
      case 1: // Rules
        return true;
      case 2: // Experience
        return experience !== null;
      case 3: // Goals
        return goals.size > 0;
      case 4: // Categories
        return categories.size > 0;
      case 5: // Location
        // Need country, and if US, need state
        if (!country) return false;
        if (country === 'United States' && !usState) return false;
        return true;
      case 6: // Division
        return division !== null;
      default:
        return false;
    }
  };

  const handleFinish = async () => {
    if (!division || !experience) return;

    setSaving(true);
    try {
      // Save survey data to AsyncStorage (will be applied after signup)
      await setSurveyData({
        experienceLevel: experience as 'beginner' | 'intermediate' | 'advanced' | 'elite',
        categories: Array.from(categories),
        goals: Array.from(goals),
        country: country!,
        state: usState || undefined,
        division,
      });

      // Mark onboarding as complete
      await completeOnboarding();

      // Go to signup
      router.replace('/signup');
    } catch (error) {
      console.error('Error saving onboarding data:', error);
      router.replace('/signup');
    } finally {
      setSaving(false);
    }
  };

  const getButtonText = () => {
    if (currentSlide === TOTAL_SLIDES - 1) {
      return 'CONTINUE';
    }
    if (currentSlide <= 1) {
      return 'SWIPE →';
    }
    return canProceed() ? 'NEXT →' : 'SELECT TO CONTINUE';
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Slides */}
        <ScrollView
          ref={scrollViewRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          scrollEnabled={canProceed()}
        >
          <HookSlide />
          <RulesSlide />
          <ExperienceSlide selected={experience} onSelect={selectExperience} />
          <GoalsSlide selected={goals} onToggle={toggleGoal} />
          <CategoriesSlide selected={categories} onToggle={toggleCategory} />
          <LocationSlide
            country={country}
            usState={usState}
            onSelectCountry={selectCountry}
            onSelectState={selectState}
          />
          <DivisionSlide selected={division} onSelect={selectDivision} />
        </ScrollView>

        {/* Bottom navigation */}
        <View style={styles.bottomNav}>
          {/* Dot pagination */}
          <View style={styles.pagination}>
            {Array.from({ length: TOTAL_SLIDES }).map((_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  currentSlide === index && styles.dotActive,
                ]}
              />
            ))}
          </View>

          {/* Next button */}
          <Pressable
            style={[
              styles.nextButton,
              !canProceed() && styles.nextButtonDisabled,
            ]}
            onPress={handleNext}
            disabled={!canProceed() || saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <Text style={[
                styles.nextButtonText,
                !canProceed() && styles.nextButtonTextDisabled,
              ]}>
                {getButtonText()}
              </Text>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  safeArea: {
    flex: 1,
  },
  slide: {
    width: SCREEN_WIDTH,
    flex: 1,
  },
  slideContent: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
  },

  // Logo
  logoText: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 24,
    color: '#fff',
    letterSpacing: 8,
    textAlign: 'center',
    marginBottom: 60,
  },

  // Hook slide
  hookSection: {
    alignItems: 'center',
  },
  hookContainer: {
    alignItems: 'center',
  },
  hookNumber: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 140,
    color: '#fff',
    lineHeight: 140,
  },
  hookNumberDark: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 100,
    color: '#333',
    lineHeight: 100,
  },
  hookLabel: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 36,
    color: '#fff',
    letterSpacing: 8,
    marginTop: -10,
  },
  hookLabelSmall: {
    fontFamily: 'SpaceMono_400Regular',
    fontSize: 10,
    color: '#555',
    letterSpacing: 4,
    marginTop: 8,
  },
  hookDivider: {
    width: 40,
    height: 1,
    backgroundColor: '#333',
    alignSelf: 'center',
    marginVertical: 30,
  },

  // Rules slide
  rulesContainer: {
    alignItems: 'center',
  },
  rulesTextLarge: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 52,
    color: '#fff',
    letterSpacing: 4,
    lineHeight: 56,
  },
  rulesTextDark: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 52,
    color: '#333',
    letterSpacing: 4,
    lineHeight: 56,
  },
  rulesSubtext: {
    fontFamily: 'SpaceMono_400Regular',
    fontSize: 9,
    color: '#555',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 40,
    lineHeight: 16,
  },

  // Question slides
  questionText: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 32,
    color: '#555',
    letterSpacing: 2,
    textAlign: 'center',
    lineHeight: 36,
  },
  questionTextBold: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 48,
    color: '#fff',
    letterSpacing: 4,
    textAlign: 'center',
    marginBottom: 8,
  },
  selectMultipleText: {
    fontFamily: 'SpaceMono_400Regular',
    fontSize: 9,
    color: '#555',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
  },

  // Options
  optionsContainer: {
    marginTop: 24,
    gap: 12,
  },
  optionsContainerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 24,
  },
  gridItem: {
    width: '47%',
  },
  gridItemFeatured: {
    width: '100%',
  },

  // Selection button
  selectionButton: {
    borderWidth: 1,
    borderColor: '#333',
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  selectionButtonSelected: {
    borderColor: '#fff',
    backgroundColor: '#fff',
  },
  selectionLabel: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 20,
    color: '#fff',
    letterSpacing: 2,
  },
  selectionLabelSelected: {
    color: '#000',
  },
  selectionLabelFeatured: {
    fontSize: 24,
    letterSpacing: 3,
  },
  selectionSubtext: {
    fontFamily: 'SpaceMono_400Regular',
    fontSize: 9,
    color: '#555',
    letterSpacing: 1,
    marginTop: 4,
  },

  // Location slide
  locationScroll: {
    maxHeight: 320,
    marginTop: 24,
  },
  locationScrollContent: {
    gap: 8,
    paddingBottom: 20,
  },
  locationOption: {
    borderWidth: 1,
    borderColor: '#333',
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  locationOptionSelected: {
    borderColor: '#fff',
    backgroundColor: '#fff',
  },
  locationOptionText: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 18,
    color: '#fff',
    letterSpacing: 2,
  },
  locationOptionTextSelected: {
    color: '#000',
  },
  changeCountryButton: {
    alignSelf: 'center',
    paddingVertical: 12,
    marginBottom: 8,
  },
  changeCountryText: {
    fontFamily: 'SpaceMono_400Regular',
    fontSize: 10,
    color: '#555',
    letterSpacing: 2,
  },

  // Division buttons
  divisionContainer: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 40,
    justifyContent: 'center',
  },
  divisionButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#333',
    paddingVertical: 32,
    alignItems: 'center',
  },
  divisionButtonSelected: {
    borderColor: '#fff',
    backgroundColor: '#fff',
  },
  divisionLabel: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 24,
    color: '#fff',
    letterSpacing: 4,
  },
  divisionLabelSelected: {
    color: '#000',
  },

  // Bottom navigation
  bottomNav: {
    paddingHorizontal: 32,
    paddingBottom: 20,
    gap: 20,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#333',
  },
  dotActive: {
    width: 24,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  nextButton: {
    backgroundColor: '#fff',
    paddingVertical: 18,
    alignItems: 'center',
  },
  nextButtonDisabled: {
    backgroundColor: '#1a1a1a',
  },
  nextButtonText: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 18,
    color: '#000',
    letterSpacing: 4,
  },
  nextButtonTextDisabled: {
    color: '#555',
  },
});
