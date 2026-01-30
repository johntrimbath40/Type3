// Authentication Context Provider
// Manages user authentication state throughout the app

import React, { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  deleteUser,
  updateProfile,
} from 'firebase/auth';
import { auth } from '@/config/firebase';
import { createUserProfile, getUserProfile, subscribeToSubmissionApprovals, updatePushToken, removeDuplicateSubmissions, deleteUserData } from '@/services/firestore';
import { UserProfile, Submission } from '@/types/firebase';
import {
  initializePushNotifications,
  setupNotificationResponseListener,
  sendApprovalNotification,
} from '@/services/notifications';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<{ uid: string } | undefined>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Track which submissions we've already notified about to prevent duplicates
  const notifiedSubmissions = useRef<Set<string>>(new Set());

  // Set up notification response listener on mount (handles taps)
  useEffect(() => {
    const unsubscribe = setupNotificationResponseListener();
    return unsubscribe;
  }, []);

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        // Fetch user profile from Firestore
        try {
          const profile = await getUserProfile(firebaseUser.uid);
          setUserProfile(profile);

          // Automatically clean up any duplicate submissions for this user
          // This runs silently in the background to ensure data consistency
          removeDuplicateSubmissions(firebaseUser.uid).then((removed) => {
            if (removed > 0) {
              console.log(`Auto-cleaned ${removed} duplicate submissions for user`);
              // Refresh profile after cleanup to get accurate count
              getUserProfile(firebaseUser.uid).then(setUserProfile);
            }
          }).catch((err) => {
            console.error('Error during auto-cleanup:', err);
          });
        } catch (error) {
          console.error('Error fetching user profile:', error);
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
        // Clear notified submissions when user logs out
        notifiedSubmissions.current.clear();
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // Initialize push notifications when user is authenticated
  useEffect(() => {
    if (!user) return;

    const setupPushNotifications = async () => {
      try {
        const token = await initializePushNotifications();
        if (token) {
          // Save token to user's Firestore profile
          await updatePushToken(user.uid, token);
        }
      } catch {
        // Silently fail - push notifications will be set up properly before launch
      }
    };

    setupPushNotifications();
  }, [user]);

  // Listen for submission approvals and update user profile
  useEffect(() => {
    if (!user) return;

    // Track when the subscription started - only notify for approvals after this time
    const subscriptionStartTime = Date.now();
    let isInitialLoad = true;

    const unsubscribe = subscribeToSubmissionApprovals(user.uid, async (submission: Submission) => {
      // Refresh user profile when a submission is approved
      try {
        const profile = await getUserProfile(user.uid);
        setUserProfile(profile);

        // Only send notifications for submissions approved AFTER the subscription started
        // This prevents notification spam when the app opens
        const reviewedAt = submission.reviewedAt?.toDate?.();
        const wasRecentlyApproved = reviewedAt && reviewedAt.getTime() > subscriptionStartTime - 5000; // 5 second buffer

        // Skip notifications during initial load or for old approvals
        if (isInitialLoad) {
          return;
        }

        // Send local notification if we haven't already notified about this submission
        // and it was recently approved
        if (wasRecentlyApproved && !notifiedSubmissions.current.has(submission.id)) {
          notifiedSubmissions.current.add(submission.id);
          await sendApprovalNotification(submission);
        }
      } catch (error) {
        console.error('Error refreshing profile after approval:', error);
      }
    });

    // After a short delay, mark initial load as complete
    // This allows the initial snapshot to process without triggering notifications
    const timer = setTimeout(() => {
      isInitialLoad = false;
    }, 2000);

    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [user]);

  // Sign in with email and password
  const signIn = async (email: string, password: string) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const profile = await getUserProfile(userCredential.user.uid);
      setUserProfile(profile);
    } catch (error: any) {
      // Re-throw with user-friendly message
      if (error.code === 'auth/user-not-found') {
        throw new Error('No account found with this email');
      } else if (error.code === 'auth/wrong-password') {
        throw new Error('Incorrect password');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Invalid email address');
      } else if (error.code === 'auth/too-many-requests') {
        throw new Error('Too many failed attempts. Please try again later');
      } else {
        throw new Error(error.message || 'Failed to sign in');
      }
    }
  };

  // Sign up with email, password, and display name
  const signUp = async (email: string, password: string, displayName: string): Promise<{ uid: string } | undefined> => {
    try {
      // Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);

      // Update the display name in Firebase Auth
      await updateProfile(userCredential.user, { displayName });

      // Create user profile in Firestore
      const profile = await createUserProfile(userCredential.user.uid, {
        email,
        displayName,
      });

      setUserProfile(profile);

      return { uid: userCredential.user.uid };
    } catch (error: any) {
      // Re-throw with user-friendly message
      if (error.code === 'auth/email-already-in-use') {
        throw new Error('An account with this email already exists');
      } else if (error.code === 'auth/weak-password') {
        throw new Error('Password should be at least 6 characters');
      } else if (error.code === 'auth/invalid-email') {
        throw new Error('Invalid email address');
      } else {
        throw new Error(error.message || 'Failed to create account');
      }
    }
  };

  // Sign out
  const signOut = async () => {
    try {
      // Clear push token from Firestore before signing out
      // This prevents notifications from being sent to this device for this user
      if (user) {
        try {
          await updatePushToken(user.uid, null);
        } catch (tokenError) {
          // Don't block sign out if token cleanup fails
          console.warn('Failed to clear push token:', tokenError);
        }
      }

      await firebaseSignOut(auth);
      setUserProfile(null);
    } catch (error: any) {
      throw new Error(error.message || 'Failed to sign out');
    }
  };

  // Refresh user profile from Firestore
  const refreshUserProfile = async () => {
    if (user) {
      try {
        const profile = await getUserProfile(user.uid);
        setUserProfile(profile);
      } catch (error) {
        console.error('Error refreshing user profile:', error);
      }
    }
  };

  // Delete user account and all associated data
  const deleteAccount = async () => {
    if (!user) {
      throw new Error('No user logged in');
    }

    try {
      // Clear push token first
      try {
        await updatePushToken(user.uid, null);
      } catch (tokenError) {
        console.warn('Failed to clear push token:', tokenError);
      }

      // Delete all user data from Firestore (profile, submissions)
      await deleteUserData(user.uid);

      // Delete the Firebase Auth user
      await deleteUser(user);

      // Clear local state
      setUserProfile(null);
    } catch (error: any) {
      // If the error is about requiring recent login, re-throw with helpful message
      if (error.code === 'auth/requires-recent-login') {
        throw new Error('For security, please log out and log back in before deleting your account');
      }
      throw new Error(error.message || 'Failed to delete account');
    }
  };

  const value: AuthContextType = {
    user,
    userProfile,
    loading,
    signIn,
    signUp,
    signOut,
    deleteAccount,
    refreshUserProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
