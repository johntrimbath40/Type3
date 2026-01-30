// Sign Up Screen
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Theme } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/context/AlertContext';
import { useOnboarding } from '@/context/OnboardingContext';
import { updateUserProfile } from '@/services/firestore';

const WAIVER_VERSION = '1.0';
const TERMS_VERSION = '1.0';
const PRIVACY_VERSION = '1.0';

export default function SignupScreen() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreedToWaiver, setAgreedToWaiver] = useState(false);
  const { signUp, user } = useAuth();
  const { showError } = useAlert();
  const { getSurveyData, clearSurveyData } = useOnboarding();

  const handleSignup = async () => {
    if (!displayName.trim() || !email.trim() || !password.trim()) {
      showError('Missing Fields', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      showError('Password Mismatch', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      showError('Weak Password', 'Password should be at least 6 characters');
      return;
    }

    if (!agreedToTerms) {
      showError('Agreement Required', 'You must agree to the Terms of Service and Privacy Policy to create an account');
      return;
    }

    if (!agreedToWaiver) {
      showError('Waiver Required', 'You must agree to the Assumption of Risk and Liability Waiver to create an account');
      return;
    }

    setLoading(true);
    try {
      const userCredential = await signUp(email.trim(), password, displayName.trim());

      // Create agreement records
      const agreementTimestamp = new Date().toISOString();
      const termsAgreement = {
        agreedAt: agreementTimestamp,
        version: TERMS_VERSION,
      };
      const privacyAgreement = {
        agreedAt: agreementTimestamp,
        version: PRIVACY_VERSION,
      };
      const waiverAgreement = {
        agreedAt: agreementTimestamp,
        version: WAIVER_VERSION,
      };

      // Apply survey data and legal agreements
      const surveyData = await getSurveyData();
      if (userCredential?.uid) {
        await updateUserProfile(userCredential.uid, {
          division: surveyData?.division,
          termsAgreement,
          privacyAgreement,
          waiverAgreement,
          onboardingData: surveyData ? {
            experienceLevel: surveyData.experienceLevel,
            categories: surveyData.categories,
            goals: surveyData.goals,
            country: surveyData.country,
            state: surveyData.state,
            completedAt: agreementTimestamp,
          } : undefined,
        });
        await clearSurveyData();
      }

      // Navigation guard will handle routing to select-username
    } catch (error: any) {
      showError('Sign Up Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}>
            {/* Logo / Title */}
            <View style={styles.header}>
              <Text style={styles.logo}>TYPE3</Text>
              <View style={styles.logoUnderline} />
              <Text style={styles.tagline}>JOIN THE CHALLENGE</Text>
            </View>

            {/* Signup Form */}
            <View style={styles.form}>
              <Text style={styles.formTitle}>Create Account</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>DISPLAY NAME</Text>
                <View style={styles.inputContainer}>
                  <Icon name="user" size={18} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  <TextInput
                    style={styles.input}
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="What should we call you?"
                    placeholderTextColor={Theme.colors.text.muted}
                    autoCapitalize="words"
                    editable={!loading}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>EMAIL</Text>
                <View style={styles.inputContainer}>
                  <Icon name="mail" size={18} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="your@email.com"
                    placeholderTextColor={Theme.colors.text.muted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>PASSWORD</Text>
                <View style={styles.inputContainer}>
                  <Icon name="lock" size={18} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  <TextInput
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="At least 6 characters"
                    placeholderTextColor={Theme.colors.text.muted}
                    secureTextEntry
                    editable={!loading}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>CONFIRM PASSWORD</Text>
                <View style={styles.inputContainer}>
                  <Icon name="lock" size={18} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  <TextInput
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Enter password again"
                    placeholderTextColor={Theme.colors.text.muted}
                    secureTextEntry
                    editable={!loading}
                  />
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.signupButton,
                  pressed && styles.signupButtonPressed,
                  loading && styles.signupButtonDisabled,
                ]}
                onPress={handleSignup}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator color={Theme.colors.text.inverse} />
                ) : (
                  <>
                    <Text style={styles.signupButtonText}>CREATE ACCOUNT</Text>
                    <Icon name="arrow-right" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
                  </>
                )}
              </Pressable>

              {/* Legal Agreements */}
              <View style={styles.agreementSection}>
                {/* Terms & Privacy Checkbox */}
                <Pressable
                  style={styles.agreementRow}
                  onPress={() => setAgreedToTerms(!agreedToTerms)}
                  disabled={loading}>
                  <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]}>
                    {agreedToTerms && (
                      <Icon name="check" size={14} color={Theme.colors.text.inverse} strokeWidth={2} />
                    )}
                  </View>
                  <Text style={styles.agreementText}>
                    I am at least 18 years old and agree to the{' '}
                    <Text
                      style={styles.termsLink}
                      onPress={() => Linking.openURL('https://www.type3app.com/terms.html')}>
                      Terms of Service
                    </Text>
                    {' '}and{' '}
                    <Text
                      style={styles.termsLink}
                      onPress={() => Linking.openURL('https://www.type3app.com/privacy.html')}>
                      Privacy Policy
                    </Text>
                  </Text>
                </Pressable>

                {/* Waiver Checkbox */}
                <Pressable
                  style={styles.agreementRow}
                  onPress={() => setAgreedToWaiver(!agreedToWaiver)}
                  disabled={loading}>
                  <View style={[styles.checkbox, agreedToWaiver && styles.checkboxChecked]}>
                    {agreedToWaiver && (
                      <Icon name="check" size={14} color={Theme.colors.text.inverse} strokeWidth={2} />
                    )}
                  </View>
                  <Text style={styles.agreementText}>
                    I have read and agree to the{' '}
                    <Text
                      style={styles.termsLink}
                      onPress={() => Linking.openURL('https://www.type3app.com/waiver.html')}>
                      Assumption of Risk and Liability Waiver
                    </Text>
                  </Text>
                </Pressable>
              </View>

              <View style={styles.loginPrompt}>
                <Text style={styles.loginText}>Already have an account?</Text>
                <Pressable onPress={() => router.back()} disabled={loading}>
                  <Text style={styles.loginLink}>Log In</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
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
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 48,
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
  form: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 24,
    ...Theme.borders.thin,
  },
  formTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: 24,
    letterSpacing: Theme.typography.tracking.wider,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginBottom: 8,
    letterSpacing: Theme.typography.tracking.widest,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 16,
    gap: 12,
    ...Theme.borders.thin,
  },
  input: {
    flex: 1,
    height: 48,
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
  },
  signupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    gap: 12,
  },
  signupButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  signupButtonDisabled: {
    opacity: 0.7,
  },
  signupButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.widest,
  },
  loginPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
  },
  loginText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.sm,
  },
  loginLink: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
  },
  agreementSection: {
    marginTop: 20,
    gap: 16,
  },
  agreementRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent,
  },
  agreementText: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
  },
  termsLink: {
    color: Theme.colors.text.primary,
    textDecorationLine: 'underline',
  },
});
