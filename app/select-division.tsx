// Division Selection Screen
// Shown after signup or for existing users without a division set
import { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Theme } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/context/AlertContext';
import { updateUserProfile } from '@/services/firestore';
import { Division } from '@/types/firebase';

export default function SelectDivisionScreen() {
  const [selectedDivision, setSelectedDivision] = useState<Division | null>(null);
  const [loading, setLoading] = useState(false);
  const { user, refreshUserProfile } = useAuth();
  const { showError } = useAlert();

  const handleConfirm = async () => {
    if (!selectedDivision || !user) return;

    setLoading(true);
    try {
      await updateUserProfile(user.uid, { division: selectedDivision });
      await refreshUserProfile();
      router.replace('/(tabs)');
    } catch (error: any) {
      showError('Error', 'Failed to save division. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
          <Text style={styles.logo}>TYPE3</Text>
          <View style={styles.logoUnderline} />
          <Text style={styles.tagline}>SELECT YOUR DIVISION</Text>
        </Animated.View>

        {/* Description */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.descriptionContainer}>
          <Text style={styles.description}>
            Choose your division to see appropriate challenge targets. You can change this later in your profile settings.
          </Text>
        </Animated.View>

        {/* Division Options */}
        <View style={styles.optionsContainer}>
          {/* Open Division */}
          <Animated.View entering={FadeInUp.delay(200).duration(400)}>
            <Pressable
              style={({ pressed }) => [
                styles.optionCard,
                selectedDivision === 'open' && styles.optionCardSelected,
                pressed && styles.optionCardPressed,
              ]}
              onPress={() => setSelectedDivision('open')}
              disabled={loading}
            >
              <View style={[styles.optionIconContainer, selectedDivision === 'open' && styles.optionIconContainerSelected]}>
                <Icon
                  name="users"
                  size={28}
                  color={selectedDivision === 'open' ? Theme.colors.text.inverse : Theme.colors.text.primary}
                  strokeWidth={1.5}
                />
              </View>
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, selectedDivision === 'open' && styles.optionTitleSelected]}>
                  Open Division
                </Text>
                <Text style={styles.optionDescription}>
                  Standard targets for all athletes. These are the traditional benchmark standards used in fitness communities.
                </Text>
              </View>
              {selectedDivision === 'open' && (
                <View style={styles.checkmark}>
                  <Icon name="check" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
                </View>
              )}
            </Pressable>
          </Animated.View>

          {/* Women's Division */}
          <Animated.View entering={FadeInUp.delay(300).duration(400)}>
            <Pressable
              style={({ pressed }) => [
                styles.optionCard,
                selectedDivision === 'womens' && styles.optionCardSelected,
                pressed && styles.optionCardPressed,
              ]}
              onPress={() => setSelectedDivision('womens')}
              disabled={loading}
            >
              <View style={[styles.optionIconContainer, selectedDivision === 'womens' && styles.optionIconContainerSelected]}>
                <Icon
                  name="sparkles"
                  size={28}
                  color={selectedDivision === 'womens' ? Theme.colors.text.inverse : Theme.colors.text.primary}
                  strokeWidth={1.5}
                />
              </View>
              <View style={styles.optionContent}>
                <Text style={[styles.optionTitle, selectedDivision === 'womens' && styles.optionTitleSelected]}>
                  Women's Division
                </Text>
                <Text style={styles.optionDescription}>
                  Adjusted targets based on physiological differences. Compete on a level playing field with other women.
                </Text>
              </View>
              {selectedDivision === 'womens' && (
                <View style={styles.checkmark}>
                  <Icon name="check" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
                </View>
              )}
            </Pressable>
          </Animated.View>
        </View>

        {/* Info Note */}
        <Animated.View entering={FadeInUp.delay(400).duration(400)} style={styles.infoContainer}>
          <Icon name="circle-dot" size={16} color={Theme.colors.text.muted} strokeWidth={1.5} />
          <Text style={styles.infoText}>
            Both divisions complete the same 100 challenges with division-specific targets.
          </Text>
        </Animated.View>

        {/* Confirm Button */}
        <Animated.View entering={FadeInUp.delay(500).duration(400)} style={styles.buttonContainer}>
          <Pressable
            style={({ pressed }) => [
              styles.confirmButton,
              !selectedDivision && styles.confirmButtonDisabled,
              pressed && selectedDivision && styles.confirmButtonPressed,
            ]}
            onPress={handleConfirm}
            disabled={!selectedDivision || loading}
          >
            {loading ? (
              <ActivityIndicator color={Theme.colors.text.inverse} />
            ) : (
              <>
                <Text style={styles.confirmButtonText}>CONTINUE</Text>
                <Icon name="arrow-right" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
              </>
            )}
          </Pressable>
        </Animated.View>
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
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 20,
  },
  logo: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 36,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.logo,
  },
  logoUnderline: {
    width: 40,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginVertical: 12,
  },
  tagline: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
  },
  descriptionContainer: {
    marginBottom: 32,
  },
  description: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  optionsContainer: {
    gap: 16,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 20,
    ...Theme.borders.thin,
  },
  optionCardSelected: {
    borderColor: Theme.colors.accent,
    backgroundColor: Theme.colors.cardElevated,
  },
  optionCardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  optionIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    ...Theme.borders.thin,
  },
  optionIconContainerSelected: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent,
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontFamily: Theme.typography.fontFamily.medium,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    marginBottom: 6,
    letterSpacing: Theme.typography.tracking.wide,
  },
  optionTitleSelected: {
    color: Theme.colors.accent,
  },
  optionDescription: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 18,
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.md,
    padding: 16,
    marginTop: 24,
    gap: 12,
    ...Theme.borders.thin,
  },
  infoText: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 18,
  },
  buttonContainer: {
    marginTop: 'auto',
    paddingTop: 24,
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    gap: 12,
  },
  confirmButtonDisabled: {
    backgroundColor: Theme.colors.card,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  confirmButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  confirmButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.widest,
  },
});
