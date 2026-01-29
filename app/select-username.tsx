import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Theme } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/context/AlertContext';
import { isUsernameAvailable, setUsername } from '@/services/firestore';
import { validateUsernameFormat } from '@/utils/profanityFilter';

export default function SelectUsernameScreen() {
  const { user, userProfile, refreshUserProfile } = useAuth();
  const { showError } = useAlert();
  const [username, setUsernameInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [formatError, setFormatError] = useState<string | null>(null);
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);

  // Generate username suggestion from display name
  useEffect(() => {
    if (userProfile?.displayName && !username) {
      const suggested = userProfile.displayName
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_|_$/g, '')
        .substring(0, 15);

      if (suggested.length >= 3 && /^[a-z]/.test(suggested)) {
        setUsernameInput(suggested);
      }
    }
  }, [userProfile?.displayName]);

  // Check username availability with debounce
  useEffect(() => {
    // Clear previous timer
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    // Reset states
    setIsAvailable(null);
    setFormatError(null);

    if (!username || username.length < 3) {
      return;
    }

    // Validate format first
    const validation = validateUsernameFormat(username);
    if (!validation.valid) {
      setFormatError(validation.error || 'Invalid username');
      return;
    }

    // Debounce the availability check
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const available = await isUsernameAvailable(username, user?.uid);
        setIsAvailable(available);
      } catch (error) {
        console.error('Error checking username:', error);
      } finally {
        setChecking(false);
      }
    }, 500);

    setDebounceTimer(timer);

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [username, user?.uid]);

  const handleSave = async () => {
    if (!user || !username || !isAvailable || formatError) return;

    setSaving(true);
    try {
      const result = await setUsername(user.uid, username);

      if (result.success) {
        await refreshUserProfile();
        // Navigate back or to home
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(tabs)');
        }
      } else {
        showError('Error', result.error || 'Failed to set username');
      }
    } catch (error: any) {
      showError('Error', error.message || 'Failed to set username');
    } finally {
      setSaving(false);
    }
  };

  const canSave = username.length >= 3 && isAvailable === true && !formatError && !checking;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {/* Header */}
              <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.header}>
                <Text style={styles.title}>CHOOSE YOUR USERNAME</Text>
                <View style={styles.titleUnderline} />
                <Text style={styles.subtitle}>
                  This is how other athletes will find and identify you
                </Text>
              </Animated.View>

              {/* Input Section */}
              <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.inputSection}>
                <View style={styles.inputContainer}>
                  <Text style={styles.atSymbol}>@</Text>
                  <TextInput
                    style={styles.input}
                    value={username}
                    onChangeText={(text) => setUsernameInput(text.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    placeholder="username"
                    placeholderTextColor={Theme.colors.text.muted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    maxLength={20}
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                  />
                  {checking && (
                    <ActivityIndicator size="small" color={Theme.colors.accent} />
                  )}
                  {!checking && isAvailable === true && !formatError && (
                    <Icon name="check-circle" size={20} color={Theme.colors.success} strokeWidth={2} />
                  )}
                  {!checking && (isAvailable === false || formatError) && username.length >= 3 && (
                    <Icon name="x" size={20} color={Theme.colors.error} strokeWidth={2} />
                  )}
            </View>

            {/* Status Message */}
            {formatError && (
              <Text style={styles.errorText}>{formatError}</Text>
            )}
            {!formatError && isAvailable === false && (
              <Text style={styles.errorText}>This username is already taken</Text>
            )}
            {!formatError && isAvailable === true && (
              <Text style={styles.successText}>Username is available!</Text>
            )}

            {/* Rules */}
            <View style={styles.rules}>
              <Text style={styles.ruleText}>• 3-20 characters</Text>
              <Text style={styles.ruleText}>• Lowercase letters, numbers, underscores</Text>
              <Text style={styles.ruleText}>• Must start with a letter</Text>
            </View>
          </Animated.View>

              {/* Save Button */}
              <Animated.View entering={FadeInDown.delay(300).duration(500)} style={styles.buttonSection}>
                <Pressable
                  style={({ pressed }) => [
                    styles.saveButton,
                    !canSave && styles.saveButtonDisabled,
                    pressed && canSave && styles.saveButtonPressed,
                  ]}
                  onPress={handleSave}
                  disabled={!canSave || saving}>
                  {saving ? (
                    <ActivityIndicator size="small" color={Theme.colors.text.inverse} />
                  ) : (
                    <>
                      <Text style={[styles.saveButtonText, !canSave && styles.saveButtonTextDisabled]}>
                        CONTINUE
                      </Text>
                      <Icon
                        name="arrow-right"
                        size={18}
                        color={canSave ? Theme.colors.text.inverse : Theme.colors.text.muted}
                        strokeWidth={2}
                      />
                    </>
                  )}
                </Pressable>
              </Animated.View>
            </ScrollView>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
    textAlign: 'center',
  },
  titleUnderline: {
    width: 48,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginVertical: 16,
  },
  subtitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    letterSpacing: Theme.typography.tracking.wide,
  },
  inputSection: {
    marginBottom: 40,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: 20,
    paddingVertical: 16,
    ...Theme.borders.thin,
  },
  atSymbol: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.accent,
    marginRight: 4,
  },
  input: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    padding: 0,
  },
  errorText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.error,
    marginTop: 12,
    textAlign: 'center',
  },
  successText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.success,
    marginTop: 12,
    textAlign: 'center',
  },
  rules: {
    marginTop: 20,
    paddingHorizontal: 8,
  },
  ruleText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginBottom: 4,
  },
  buttonSection: {
    alignItems: 'center',
    marginTop: 20,
    paddingBottom: 20,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: Theme.radius.lg,
    gap: 8,
    width: '100%',
  },
  saveButtonDisabled: {
    backgroundColor: Theme.colors.card,
    ...Theme.borders.thin,
  },
  saveButtonPressed: {
    opacity: 0.8,
  },
  saveButtonText: {
    fontFamily: Theme.typography.fontFamily.medium,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.wider,
  },
  saveButtonTextDisabled: {
    color: Theme.colors.text.muted,
  },
});
