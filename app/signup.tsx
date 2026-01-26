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

export default function SignupScreen() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const { showError } = useAlert();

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

    setLoading(true);
    try {
      await signUp(email.trim(), password, displayName.trim());
      // Navigate to division selection after signup
      router.replace('/select-division');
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

              <Text style={styles.termsText}>
                By creating an account, you confirm you are at least 18 years old and agree to our{' '}
                <Text
                  style={styles.termsLink}
                  onPress={() => Linking.openURL('https://type3.app/terms.html')}>
                  Terms of Service
                </Text>
                ,{' '}
                <Text
                  style={styles.termsLink}
                  onPress={() => Linking.openURL('https://type3.app/privacy.html')}>
                  Privacy Policy
                </Text>
                , and{' '}
                <Text
                  style={styles.termsLink}
                  onPress={() => Linking.openURL('https://type3.app/waiver.html')}>
                  Liability Waiver
                </Text>
                .
              </Text>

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
  termsText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 18,
  },
  termsLink: {
    color: Theme.colors.text.secondary,
    textDecorationLine: 'underline',
  },
});
