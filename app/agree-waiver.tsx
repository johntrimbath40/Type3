// Waiver Agreement Screen
// Shown to existing users who haven't agreed to the liability waiver

import { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Theme } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/context/AlertContext';
import { updateUserProfile } from '@/services/firestore';

const WAIVER_VERSION = '1.0';
const TERMS_VERSION = '1.0';
const PRIVACY_VERSION = '1.0';

export default function AgreeWaiverScreen() {
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreedToWaiver, setAgreedToWaiver] = useState(false);
  const [loading, setLoading] = useState(false);
  const { user, userProfile, refreshUserProfile, signOut } = useAuth();
  const { showError, showConfirm } = useAlert();

  // Check if user already has agreements
  const hasTerms = !!userProfile?.termsAgreement;
  const hasWaiver = !!userProfile?.waiverAgreement;

  const handleAgree = async () => {
    // Validate based on what's missing
    if (!hasTerms && !agreedToTerms) {
      showError('Agreement Required', 'You must agree to the Terms of Service and Privacy Policy to continue');
      return;
    }

    if (!hasWaiver && !agreedToWaiver) {
      showError('Waiver Required', 'You must agree to the Assumption of Risk and Liability Waiver to continue');
      return;
    }

    if (!user) return;

    setLoading(true);
    try {
      const agreementTimestamp = new Date().toISOString();
      const updates: any = {};

      if (!hasTerms) {
        updates.termsAgreement = {
          agreedAt: agreementTimestamp,
          version: TERMS_VERSION,
        };
        updates.privacyAgreement = {
          agreedAt: agreementTimestamp,
          version: PRIVACY_VERSION,
        };
      }

      if (!hasWaiver) {
        updates.waiverAgreement = {
          agreedAt: agreementTimestamp,
          version: WAIVER_VERSION,
        };
      }

      await updateUserProfile(user.uid, updates);
      await refreshUserProfile();

      // Navigation guard will handle routing
      router.replace('/(tabs)');
    } catch (error: any) {
      showError('Error', error.message || 'Failed to save agreement');
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = () => {
    showConfirm(
      'Decline Agreement',
      'You cannot use Type3 without agreeing to the Liability Waiver. Would you like to log out?',
      async () => {
        await signOut();
        router.replace('/login');
      },
      { confirmText: 'Log Out', destructive: true }
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Icon name="shield" size={40} color={Theme.colors.warning} strokeWidth={1.5} />
            </View>
            <Text style={styles.title}>AGREEMENT REQUIRED</Text>
            <View style={styles.titleUnderline} />
            <Text style={styles.subtitle}>
              Before you can continue using Type3, you must review and agree to the following:
            </Text>
          </View>

          {/* Agreement Cards */}
          <View style={styles.agreementCards}>
            {/* Terms & Privacy - only show if not already agreed */}
            {!hasTerms && (
              <View style={styles.agreementCard}>
                <View style={styles.cardHeader}>
                  <Icon name="file-text" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
                  <Text style={styles.cardTitle}>Terms & Privacy</Text>
                </View>
                <Text style={styles.cardDescription}>
                  Our Terms of Service and Privacy Policy outline how we operate and protect your data.
                </Text>
                <View style={styles.cardLinks}>
                  <Pressable
                    style={({ pressed }) => [styles.linkButton, pressed && { opacity: 0.7 }]}
                    onPress={() => Linking.openURL('https://www.type3app.com/terms.html')}>
                    <Text style={styles.linkButtonText}>Read Terms</Text>
                    <Icon name="external-link" size={14} color={Theme.colors.accent} strokeWidth={1.5} />
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [styles.linkButton, pressed && { opacity: 0.7 }]}
                    onPress={() => Linking.openURL('https://www.type3app.com/privacy.html')}>
                    <Text style={styles.linkButtonText}>Read Privacy Policy</Text>
                    <Icon name="external-link" size={14} color={Theme.colors.accent} strokeWidth={1.5} />
                  </Pressable>
                </View>
                <Pressable
                  style={styles.checkboxRow}
                  onPress={() => setAgreedToTerms(!agreedToTerms)}
                  disabled={loading}>
                  <View style={[styles.checkbox, agreedToTerms && styles.checkboxChecked]}>
                    {agreedToTerms && (
                      <Icon name="check" size={14} color={Theme.colors.text.inverse} strokeWidth={2} />
                    )}
                  </View>
                  <Text style={styles.checkboxText}>
                    I am at least 18 years old and agree to the Terms of Service and Privacy Policy
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Waiver - only show if not already agreed */}
            {!hasWaiver && (
              <View style={[styles.agreementCard, styles.waiverCard]}>
                <View style={styles.cardHeader}>
                  <Icon name="alert-triangle" size={20} color={Theme.colors.warning} strokeWidth={1.5} />
                  <Text style={styles.cardTitle}>Liability Waiver</Text>
                </View>
                <Text style={styles.cardDescription}>
                  Type3 challenges involve physical activities that carry inherent risks. Please read the full waiver carefully before agreeing.
                </Text>
                <View style={styles.warningBox}>
                  <Icon name="alert-circle" size={16} color={Theme.colors.warning} strokeWidth={1.5} />
                  <Text style={styles.warningText}>
                    By agreeing, you assume all risks associated with participating in physical challenges.
                  </Text>
                </View>
                <Pressable
                  style={({ pressed }) => [styles.readWaiverButton, pressed && { opacity: 0.8 }]}
                  onPress={() => Linking.openURL('https://www.type3app.com/waiver.html')}>
                  <Icon name="file-text" size={18} color={Theme.colors.text.inverse} strokeWidth={1.5} />
                  <Text style={styles.readWaiverButtonText}>READ FULL WAIVER</Text>
                  <Icon name="external-link" size={16} color={Theme.colors.text.inverse} strokeWidth={1.5} />
                </Pressable>
                <Pressable
                  style={styles.checkboxRow}
                  onPress={() => setAgreedToWaiver(!agreedToWaiver)}
                  disabled={loading}>
                  <View style={[styles.checkbox, agreedToWaiver && styles.checkboxChecked]}>
                    {agreedToWaiver && (
                      <Icon name="check" size={14} color={Theme.colors.text.inverse} strokeWidth={2} />
                    )}
                  </View>
                  <Text style={styles.checkboxText}>
                    I have read and agree to the Assumption of Risk and Liability Waiver
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [
                styles.agreeButton,
                pressed && styles.agreeButtonPressed,
                loading && styles.agreeButtonDisabled,
                ((!hasTerms && !agreedToTerms) || (!hasWaiver && !agreedToWaiver)) && styles.agreeButtonDisabled,
              ]}
              onPress={handleAgree}
              disabled={loading || ((!hasTerms && !agreedToTerms) || (!hasWaiver && !agreedToWaiver))}>
              {loading ? (
                <ActivityIndicator color={Theme.colors.text.inverse} />
              ) : (
                <>
                  <Text style={styles.agreeButtonText}>I AGREE - CONTINUE</Text>
                  <Icon name="arrow-right" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
                </>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.declineButton, pressed && { opacity: 0.7 }]}
              onPress={handleDecline}
              disabled={loading}>
              <Text style={styles.declineButtonText}>I do not agree</Text>
            </Pressable>
          </View>
        </ScrollView>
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
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${Theme.colors.warning}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: `${Theme.colors.warning}30`,
  },
  title: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['2xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
    textAlign: 'center',
  },
  titleUnderline: {
    width: 48,
    height: 1,
    backgroundColor: Theme.colors.warning,
    marginVertical: 16,
  },
  subtitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 16,
  },
  agreementCards: {
    gap: 20,
    marginBottom: 32,
  },
  agreementCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 20,
    ...Theme.borders.thin,
  },
  waiverCard: {
    borderColor: `${Theme.colors.warning}40`,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  cardTitle: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
  },
  cardDescription: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  cardLinks: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
  },
  linkButtonText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.accent,
    letterSpacing: Theme.typography.tracking.wide,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: `${Theme.colors.warning}10`,
    borderRadius: Theme.radius.md,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${Theme.colors.warning}30`,
  },
  warningText: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.warning,
    lineHeight: 20,
  },
  readWaiverButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.warning,
    paddingVertical: 14,
    borderRadius: Theme.radius.md,
    gap: 10,
    marginBottom: 16,
  },
  readWaiverButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.wider,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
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
  checkboxText: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
  },
  actions: {
    gap: 16,
    marginTop: 'auto',
  },
  agreeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.success,
    paddingVertical: 18,
    borderRadius: Theme.radius.md,
    gap: 12,
  },
  agreeButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  agreeButtonDisabled: {
    opacity: 0.5,
  },
  agreeButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.widest,
  },
  declineButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  declineButtonText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
});
