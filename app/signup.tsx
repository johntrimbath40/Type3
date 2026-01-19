// Sign Up Screen
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { CorduroyBackground } from '@/components/CorduroyBackground';
import { CorduroyTheme } from '@/constants/corduroy-theme';
import { useAuth } from '@/context/AuthContext';

export default function SignupScreen() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();

  const handleSignup = async () => {
    // Validate fields
    if (!displayName.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password should be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await signUp(email.trim(), password, displayName.trim());
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Sign Up Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <CorduroyBackground>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Logo / Title */}
          <View style={styles.header}>
            <Text style={styles.logo}>JOHNS</Text>
            <Text style={styles.tagline}>Join the Challenge</Text>
          </View>

          {/* Signup Form */}
          <View style={styles.formContainer}>
            <LinearGradient
              colors={CorduroyTheme.gradients.cardOverlay}
              style={styles.form}>
              <Text style={styles.formTitle}>Create Account</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Display Name</Text>
                <TextInput
                  style={styles.input}
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="What should we call you?"
                  placeholderTextColor={CorduroyTheme.colors.text.muted}
                  autoCapitalize="words"
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="your@email.com"
                  placeholderTextColor={CorduroyTheme.colors.text.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 6 characters"
                  placeholderTextColor={CorduroyTheme.colors.text.muted}
                  secureTextEntry
                  editable={!loading}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Confirm Password</Text>
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Enter password again"
                  placeholderTextColor={CorduroyTheme.colors.text.muted}
                  secureTextEntry
                  editable={!loading}
                />
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.signupButton,
                  pressed && styles.signupButtonPressed,
                  loading && styles.signupButtonDisabled,
                ]}
                onPress={handleSignup}
                disabled={loading}>
                <LinearGradient
                  colors={CorduroyTheme.gradients.goldButton}
                  style={styles.signupButtonGradient}>
                  {loading ? (
                    <ActivityIndicator color={CorduroyTheme.colors.navy.darkest} />
                  ) : (
                    <Text style={styles.signupButtonText}>CREATE ACCOUNT</Text>
                  )}
                </LinearGradient>
              </Pressable>

              <View style={styles.loginPrompt}>
                <Text style={styles.loginText}>Already have an account?</Text>
                <Pressable onPress={() => router.back()} disabled={loading}>
                  <Text style={styles.loginLink}>Log In</Text>
                </Pressable>
              </View>
            </LinearGradient>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </CorduroyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: CorduroyTheme.spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: CorduroyTheme.spacing.xl,
  },
  logo: {
    fontSize: 48,
    fontWeight: '800',
    color: CorduroyTheme.colors.gold.primary,
    letterSpacing: 8,
  },
  tagline: {
    fontSize: 14,
    color: CorduroyTheme.colors.text.secondary,
    letterSpacing: 4,
    textTransform: 'uppercase',
    marginTop: CorduroyTheme.spacing.sm,
  },
  formContainer: {
    borderRadius: CorduroyTheme.borderRadius.xl,
    overflow: 'hidden',
    ...CorduroyTheme.shadows.elevated,
  },
  form: {
    padding: CorduroyTheme.spacing.lg,
    ...CorduroyTheme.borders.gold,
    borderRadius: CorduroyTheme.borderRadius.xl,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: CorduroyTheme.colors.text.cream,
    textAlign: 'center',
    marginBottom: CorduroyTheme.spacing.lg,
    letterSpacing: 1,
  },
  inputGroup: {
    marginBottom: CorduroyTheme.spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: CorduroyTheme.colors.text.secondary,
    marginBottom: CorduroyTheme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  input: {
    backgroundColor: CorduroyTheme.colors.navy.light,
    borderRadius: CorduroyTheme.borderRadius.md,
    padding: CorduroyTheme.spacing.md,
    fontSize: 16,
    color: CorduroyTheme.colors.text.cream,
    ...CorduroyTheme.borders.subtle,
  },
  signupButton: {
    marginTop: CorduroyTheme.spacing.lg,
    borderRadius: CorduroyTheme.borderRadius.md,
    overflow: 'hidden',
    ...CorduroyTheme.shadows.button,
  },
  signupButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  signupButtonDisabled: {
    opacity: 0.7,
  },
  signupButtonGradient: {
    paddingVertical: CorduroyTheme.spacing.md,
    alignItems: 'center',
  },
  signupButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: CorduroyTheme.colors.navy.darkest,
    letterSpacing: 2,
  },
  loginPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: CorduroyTheme.spacing.lg,
    gap: CorduroyTheme.spacing.xs,
  },
  loginText: {
    color: CorduroyTheme.colors.text.secondary,
    fontSize: 14,
  },
  loginLink: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
