import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Inter_300Light,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter';
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { OnboardingProvider, useOnboarding } from '@/context/OnboardingContext';
import { AlertProvider } from '@/context/AlertContext';
import { Theme } from '@/constants/theme';
import { getLastNotificationResponse } from '@/services/notifications';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

// Custom dark theme for navigation
const ObsidianTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: Theme.colors.background,
    card: Theme.colors.card,
    border: Theme.colors.border,
    primary: Theme.colors.accent,
    text: Theme.colors.text.primary,
  },
};

// Navigation guard component
function NavigationGuard({ children }: { children: React.ReactNode }) {
  const { user, userProfile, loading } = useAuth();
  const { isComplete: onboardingComplete } = useOnboarding();
  const segments = useSegments();
  const router = useRouter();

  // Handle app opened from notification (killed state)
  useEffect(() => {
    if (loading || !user) return;

    const handleInitialNotification = async () => {
      const response = await getLastNotificationResponse();
      if (response) {
        const data = response.notification.request.content.data;
        if (data?.screen === 'profile' || data?.type === 'submission_approved') {
          // Delay navigation slightly to ensure the app is ready
          setTimeout(() => {
            router.push('/profile');
          }, 100);
        }
      }
    };

    handleInitialNotification();
  }, [user, loading]);

  useEffect(() => {
    if (loading || onboardingComplete === null) return;

    const inAuthGroup = segments[0] === 'login' || segments[0] === 'signup';
    const inOnboarding = segments[0] === 'onboarding-new';
    const inUsernameSelection = segments[0] === 'select-username';
    const inWaiverAgreement = segments[0] === 'agree-waiver';

    // If onboarding not complete, redirect to onboarding
    if (!onboardingComplete && !inOnboarding) {
      router.replace('/onboarding-new');
      return;
    }

    // If onboarding complete but no user and not on auth screen
    if (onboardingComplete && !user && !inAuthGroup && !inOnboarding) {
      router.replace('/login');
    } else if (user && inAuthGroup) {
      // User is signed in but on auth screen - check waiver first, then username
      if (userProfile && !userProfile.waiverAgreement) {
        router.replace('/agree-waiver');
      } else if (userProfile && !userProfile.username) {
        router.replace('/select-username');
      } else {
        router.replace('/(tabs)');
      }
    } else if (user && userProfile && !userProfile.waiverAgreement && !inWaiverAgreement && !inAuthGroup) {
      // User is signed in but hasn't agreed to waiver - MUST agree first
      router.replace('/agree-waiver');
    } else if (user && userProfile && userProfile.waiverAgreement && !userProfile.username && !inUsernameSelection && !inAuthGroup && !inWaiverAgreement) {
      // User is signed in, agreed to waiver, but no username
      router.replace('/select-username');
    }
  }, [user, userProfile, loading, segments, onboardingComplete]);

  if (loading || onboardingComplete === null) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.accent} />
      </View>
    );
  }

  return <>{children}</>;
}

function RootLayoutContent() {
  const [fontsLoaded] = useFonts({
    Inter_300Light,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    BebasNeue_400Regular,
    SpaceMono_400Regular,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <ThemeProvider value={ObsidianTheme}>
      <NavigationGuard>
        <Stack>
          <Stack.Screen name="onboarding-new" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="signup" options={{ headerShown: false }} />
          <Stack.Screen name="select-username" options={{ headerShown: false }} />
          <Stack.Screen name="agree-waiver" options={{ headerShown: false }} />
          <Stack.Screen name="challenges" options={{ headerShown: false }} />
          <Stack.Screen name="leaderboard" options={{ headerShown: false }} />
          <Stack.Screen name="profile" options={{ headerShown: false }} />
          <Stack.Screen name="record-challenge" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
          <Stack.Screen name="training-programs" options={{ headerShown: false }} />
          <Stack.Screen name="admin" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        </Stack>
      </NavigationGuard>
      <StatusBar style="light" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <OnboardingProvider>
      <AuthProvider>
        <AlertProvider>
          <RootLayoutContent />
        </AlertProvider>
      </AuthProvider>
    </OnboardingProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background,
  },
});
