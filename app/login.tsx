// Login Screen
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
  Keyboard,
  TouchableWithoutFeedback,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/config/firebase';
import { Theme } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/context/AlertContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [sendingReset, setSendingReset] = useState(false);
  const { signIn } = useAuth();
  const { showAlert, showError } = useAlert();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      showError('Missing Fields', 'Please enter both email and password');
      return;
    }

    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace('/(tabs)');
    } catch (error: any) {
      showError('Login Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!resetEmail.trim()) {
      showError('Missing Email', 'Please enter your email address');
      return;
    }

    setSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail.trim());
      showAlert({
        title: 'Email Sent',
        message: 'Password reset email sent. Check your inbox.',
        type: 'success',
        buttons: [{ text: 'OK', onPress: () => setShowForgotPassword(false) }],
      });
      setResetEmail('');
    } catch (error: any) {
      let message = 'Failed to send reset email';
      if (error.code === 'auth/user-not-found') {
        message = 'No account found with this email address';
      } else if (error.code === 'auth/invalid-email') {
        message = 'Please enter a valid email address';
      } else if (error.code === 'auth/too-many-requests') {
        message = 'Too many requests. Please try again later';
      }
      showError('Error', message);
    } finally {
      setSendingReset(false);
    }
  };

  const openForgotPassword = () => {
    setResetEmail(email); // Pre-fill with login email if entered
    setShowForgotPassword(true);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.content}>
            {/* Logo / Title */}
            <View style={styles.header}>
              <Text style={styles.logo}>TYPE3</Text>
              <View style={styles.logoUnderline} />
              <Text style={styles.tagline}>CHALLENGE YOURSELF</Text>
            </View>

            {/* Login Form */}
            <View style={styles.form}>
              <Text style={styles.formTitle}>Welcome Back</Text>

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
                    placeholder="Enter your password"
                    placeholderTextColor={Theme.colors.text.muted}
                    secureTextEntry
                    editable={!loading}
                  />
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.loginButton,
                  pressed && styles.loginButtonPressed,
                  loading && styles.loginButtonDisabled,
                ]}
                onPress={handleLogin}
                disabled={loading}>
                {loading ? (
                  <ActivityIndicator color={Theme.colors.text.inverse} />
                ) : (
                  <>
                    <Text style={styles.loginButtonText}>LOG IN</Text>
                    <Icon name="arrow-right" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
                  </>
                )}
              </Pressable>

              <Pressable
                onPress={openForgotPassword}
                disabled={loading}
                style={({ pressed }) => [styles.forgotPassword, pressed && { opacity: 0.7 }]}>
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </Pressable>

              <View style={styles.signupPrompt}>
                <Text style={styles.signupText}>Don't have an account?</Text>
                <Pressable onPress={() => router.push('/signup')} disabled={loading}>
                  <Text style={styles.signupLink}>Sign Up</Text>
                </Pressable>
              </View>
            </View>
          </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Forgot Password Modal */}
      <Modal
        visible={showForgotPassword}
        transparent
        animationType="fade"
        onRequestClose={() => setShowForgotPassword(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowForgotPassword(false)} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <Pressable
                onPress={() => setShowForgotPassword(false)}
                style={({ pressed }) => [styles.modalCloseButton, pressed && { opacity: 0.7 }]}>
                <Icon name="x" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
              </Pressable>
            </View>

            <Text style={styles.modalDescription}>
              Enter your email address and we'll send you a link to reset your password.
            </Text>

            <View style={styles.modalInputGroup}>
              <Text style={styles.label}>EMAIL</Text>
              <View style={styles.inputContainer}>
                <Icon name="mail" size={18} color={Theme.colors.text.muted} strokeWidth={1.5} />
                <TextInput
                  style={styles.input}
                  value={resetEmail}
                  onChangeText={setResetEmail}
                  placeholder="your@email.com"
                  placeholderTextColor={Theme.colors.text.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                  editable={!sendingReset}
                />
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.modalButton,
                pressed && { opacity: 0.9 },
                sendingReset && { opacity: 0.7 },
              ]}
              onPress={handleForgotPassword}
              disabled={sendingReset}>
              {sendingReset ? (
                <ActivityIndicator color={Theme.colors.text.inverse} />
              ) : (
                <Text style={styles.modalButtonText}>Send Reset Link</Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 56,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.logo,
  },
  logoUnderline: {
    width: 48,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginVertical: 16,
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
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    gap: 12,
  },
  loginButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.widest,
  },
  signupPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
  },
  signupText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.sm,
  },
  signupLink: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
  },
  forgotPassword: {
    alignItems: 'center',
    marginTop: 16,
  },
  forgotPasswordText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.sm,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
  },
  modalContent: {
    width: '85%',
    maxWidth: 400,
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 24,
    ...Theme.borders.thin,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  modalDescription: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
    marginBottom: 20,
  },
  modalInputGroup: {
    marginBottom: 20,
  },
  modalButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
  },
  modalButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.wide,
  },
});
