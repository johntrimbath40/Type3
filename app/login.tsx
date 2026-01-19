// Login Screen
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
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { CorduroyBackground } from '@/components/CorduroyBackground';
import { CorduroyTheme } from '@/constants/corduroy-theme';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing Fields', 'Please enter both email and password');
      return;
    }

    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <CorduroyBackground>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}>
        <View style={styles.content}>
          {/* Logo / Title */}
          <View style={styles.header}>
            <Text style={styles.logo}>JOHNS</Text>
            <Text style={styles.tagline}>Challenge Yourself</Text>
          </View>

          {/* Login Form */}
          <View style={styles.formContainer}>
            <LinearGradient
              colors={CorduroyTheme.gradients.cardOverlay}
              style={styles.form}>
              <Text style={styles.formTitle}>Welcome Back</Text>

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
                  placeholder="Enter your password"
                  placeholderTextColor={CorduroyTheme.colors.text.muted}
                  secureTextEntry
                  editable={!loading}
                />
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.loginButton,
                  pressed && styles.loginButtonPressed,
                  loading && styles.loginButtonDisabled,
                ]}
                onPress={handleLogin}
                disabled={loading}>
                <LinearGradient
                  colors={CorduroyTheme.gradients.goldButton}
                  style={styles.loginButtonGradient}>
                  {loading ? (
                    <ActivityIndicator color={CorduroyTheme.colors.navy.darkest} />
                  ) : (
                    <Text style={styles.loginButtonText}>LOG IN</Text>
                  )}
                </LinearGradient>
              </Pressable>

              <View style={styles.signupPrompt}>
                <Text style={styles.signupText}>Don't have an account?</Text>
                <Pressable onPress={() => router.push('/signup')} disabled={loading}>
                  <Text style={styles.signupLink}>Sign Up</Text>
                </Pressable>
              </View>
            </LinearGradient>
          </View>
        </View>
      </KeyboardAvoidingView>
    </CorduroyBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: CorduroyTheme.spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: CorduroyTheme.spacing.xxl,
  },
  logo: {
    fontSize: 56,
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
  loginButton: {
    marginTop: CorduroyTheme.spacing.lg,
    borderRadius: CorduroyTheme.borderRadius.md,
    overflow: 'hidden',
    ...CorduroyTheme.shadows.button,
  },
  loginButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonGradient: {
    paddingVertical: CorduroyTheme.spacing.md,
    alignItems: 'center',
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: CorduroyTheme.colors.navy.darkest,
    letterSpacing: 2,
  },
  signupPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: CorduroyTheme.spacing.lg,
    gap: CorduroyTheme.spacing.xs,
  },
  signupText: {
    color: CorduroyTheme.colors.text.secondary,
    fontSize: 14,
  },
  signupLink: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
