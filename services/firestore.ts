// Firestore Service
// Handles all database operations for users, submissions, and leaderboard

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
  onSnapshot,
  increment,
  runTransaction,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  UserProfile,
  Submission,
  LeaderboardEntry,
  CreateUserProfileInput,
  CreateSubmissionInput,
  UpdateUserProfileInput,
} from '@/types/firebase';

// Collection references
const usersCollection = collection(db, 'users');
const submissionsCollection = collection(db, 'submissions');

// =====================
// USER PROFILE FUNCTIONS
// =====================

// Create a new user profile
export async function createUserProfile(
  userId: string,
  data: CreateUserProfileInput
): Promise<UserProfile> {
  const avatarEmojis = ['💪', '🏃', '🏋️', '⚡', '🔥', '🎯', '🏆', '💎'];
  const randomAvatar = avatarEmojis[Math.floor(Math.random() * avatarEmojis.length)];

  const userProfile: Omit<UserProfile, 'id'> = {
    email: data.email,
    displayName: data.displayName,
    avatar: data.avatar || randomAvatar,
    createdAt: serverTimestamp() as Timestamp,
    completedChallenges: 0,
    totalXP: 0,
    streak: 0,
    level: 1,
    lastActiveAt: serverTimestamp() as Timestamp,
  };

  const userDoc = doc(usersCollection, userId);
  await setDoc(userDoc, userProfile);

  return {
    id: userId,
    ...userProfile,
  };
}

// Get user profile by ID
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const userDoc = doc(usersCollection, userId);
  const snapshot = await getDoc(userDoc);

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as UserProfile;
}

// Update user profile
export async function updateUserProfile(
  userId: string,
  data: UpdateUserProfileInput
): Promise<void> {
  const userDoc = doc(usersCollection, userId);
  await updateDoc(userDoc, {
    ...data,
    lastActiveAt: serverTimestamp(),
  });
}

// Increment user stats after approved submission
export async function incrementUserStats(
  userId: string,
  xpEarned: number
): Promise<void> {
  const userDoc = doc(usersCollection, userId);
  await updateDoc(userDoc, {
    completedChallenges: increment(1),
    totalXP: increment(xpEarned),
    lastActiveAt: serverTimestamp(),
  });
}

// =====================
// SUBMISSION FUNCTIONS
// =====================

// Create a new submission
export async function createSubmission(
  data: CreateSubmissionInput
): Promise<Submission> {
  const submissionData = {
    ...data,
    status: 'pending' as const,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(submissionsCollection, submissionData);

  return {
    id: docRef.id,
    ...submissionData,
    createdAt: Timestamp.now(), // Approximate for immediate return
  } as Submission;
}

// Get submissions for a user
export async function getUserSubmissions(
  userId: string,
  limitCount: number = 20
): Promise<Submission[]> {
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Submission[];
}

// Get pending submissions for a user
export async function getPendingSubmissions(userId: string): Promise<Submission[]> {
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'pending'),
    orderBy('createdAt', 'desc')
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Submission[];
}

// Subscribe to user submissions (real-time updates)
export function subscribeToUserSubmissions(
  userId: string,
  callback: (submissions: Submission[]) => void
): () => void {
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(20)
  );

  return onSnapshot(q, (snapshot) => {
    const submissions = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Submission[];
    callback(submissions);
  });
}

// XP reward for completing a challenge
const CHALLENGE_XP_REWARD = 100;

// Approve a submission and award XP to the user (atomic transaction)
export async function approveSubmission(
  submissionId: string,
  reviewerId?: string
): Promise<void> {
  const submissionRef = doc(submissionsCollection, submissionId);

  await runTransaction(db, async (transaction) => {
    const submissionDoc = await transaction.get(submissionRef);

    if (!submissionDoc.exists()) {
      throw new Error('Submission not found');
    }

    const submission = submissionDoc.data() as Submission;

    // Only award XP if not already awarded
    if (submission.xpAwarded) {
      // Already processed, just update status if needed
      if (submission.status !== 'approved') {
        transaction.update(submissionRef, {
          status: 'approved',
          reviewedAt: serverTimestamp(),
          reviewedBy: reviewerId || null,
        });
      }
      return;
    }

    // Update submission status and mark XP as awarded
    transaction.update(submissionRef, {
      status: 'approved',
      reviewedAt: serverTimestamp(),
      reviewedBy: reviewerId || null,
      xpAwarded: true,
    });

    // Increment user stats
    const userRef = doc(usersCollection, submission.userId);
    transaction.update(userRef, {
      completedChallenges: increment(1),
      totalXP: increment(CHALLENGE_XP_REWARD),
      lastActiveAt: serverTimestamp(),
    });
  });
}

// Subscribe to submission approvals and automatically award XP
// This watches for submissions that become approved but haven't had XP awarded yet
export function subscribeToSubmissionApprovals(
  userId: string,
  onApprovalProcessed?: (submission: Submission) => void
): () => void {
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );

  return onSnapshot(q, async (snapshot) => {
    for (const change of snapshot.docChanges()) {
      if (change.type === 'added' || change.type === 'modified') {
        const submission = {
          id: change.doc.id,
          ...change.doc.data(),
        } as Submission;

        // If approved but XP not yet awarded, process it
        if (submission.status === 'approved' && !submission.xpAwarded) {
          try {
            await awardXPForApprovedSubmission(submission.id, submission.userId);
            if (onApprovalProcessed) {
              onApprovalProcessed(submission);
            }
          } catch (error) {
            console.error('Failed to award XP for submission:', submission.id, error);
          }
        }
      }
    }
  });
}

// Award XP for an already-approved submission (used by the listener)
async function awardXPForApprovedSubmission(
  submissionId: string,
  userId: string
): Promise<void> {
  const submissionRef = doc(submissionsCollection, submissionId);
  const userRef = doc(usersCollection, userId);

  await runTransaction(db, async (transaction) => {
    const submissionDoc = await transaction.get(submissionRef);

    if (!submissionDoc.exists()) {
      return;
    }

    const submission = submissionDoc.data() as Submission;

    // Double-check: only award if not already awarded
    if (submission.xpAwarded) {
      return;
    }

    // Mark XP as awarded on submission
    transaction.update(submissionRef, {
      xpAwarded: true,
    });

    // Increment user stats
    transaction.update(userRef, {
      completedChallenges: increment(1),
      totalXP: increment(CHALLENGE_XP_REWARD),
      lastActiveAt: serverTimestamp(),
    });
  });
}

// =====================
// LEADERBOARD FUNCTIONS
// =====================

// Get leaderboard (top users by XP)
export async function getLeaderboard(limitCount: number = 50): Promise<LeaderboardEntry[]> {
  const q = query(
    usersCollection,
    orderBy('totalXP', 'desc'),
    limit(limitCount)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc, index) => {
    const data = doc.data();
    return {
      id: doc.id,
      displayName: data.displayName,
      avatar: data.avatar,
      completedChallenges: data.completedChallenges,
      totalXP: data.totalXP,
      streak: data.streak,
      level: data.level,
      rank: index + 1,
    };
  }) as LeaderboardEntry[];
}

// Debug: Fetch all users without ordering (to test if collection is readable)
export async function debugFetchAllUsers(): Promise<void> {
  try {
    console.log('DEBUG: Fetching all users without ordering...');
    const snapshot = await getDocs(usersCollection);
    console.log('DEBUG: Total users found:', snapshot.docs.length);
    snapshot.docs.forEach((doc) => {
      const data = doc.data();
      console.log('DEBUG: User:', doc.id, {
        displayName: data.displayName,
        totalXP: data.totalXP,
        completedChallenges: data.completedChallenges,
      });
    });
  } catch (error) {
    console.error('DEBUG: Error fetching users:', error);
  }
}

// Subscribe to leaderboard (real-time updates)
export function subscribeToLeaderboard(
  callback: (leaderboard: LeaderboardEntry[]) => void,
  limitCount: number = 50
): () => void {
  // First, run debug fetch to see if we can read the collection at all
  debugFetchAllUsers();

  const q = query(
    usersCollection,
    orderBy('totalXP', 'desc'),
    limit(limitCount)
  );

  console.log('Leaderboard: Setting up subscription with orderBy totalXP desc');

  return onSnapshot(
    q,
    (snapshot) => {
      console.log('Leaderboard snapshot received, docs:', snapshot.docs.length);
      const leaderboard = snapshot.docs.map((doc, index) => {
        const data = doc.data();
        console.log('Leaderboard user:', doc.id, 'totalXP:', data.totalXP);
        return {
          id: doc.id,
          displayName: data.displayName || 'Unknown',
          avatar: data.avatar || '💪',
          completedChallenges: data.completedChallenges || 0,
          totalXP: data.totalXP || 0,
          streak: data.streak || 0,
          level: data.level || 1,
          rank: index + 1,
        };
      }) as LeaderboardEntry[];
      callback(leaderboard);
    },
    (error) => {
      console.error('Leaderboard subscription error:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      // Return empty array on error so UI doesn't break
      callback([]);
    }
  );
}

// Get user rank
export async function getUserRank(userId: string): Promise<number | null> {
  const leaderboard = await getLeaderboard(100);
  const userEntry = leaderboard.find((entry) => entry.id === userId);
  return userEntry ? userEntry.rank : null;
}

// =====================
// UTILITY FUNCTIONS
// =====================

// Calculate level from XP
export function calculateLevel(xp: number): number {
  // Simple level formula: level = floor(sqrt(xp / 100)) + 1
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

// Calculate XP for next level
export function xpForNextLevel(level: number): number {
  return level * level * 100;
}

// Calculate XP progress percentage
export function calculateXPProgress(xp: number): number {
  const currentLevel = calculateLevel(xp);
  const currentLevelXP = xpForNextLevel(currentLevel - 1);
  const nextLevelXP = xpForNextLevel(currentLevel);
  const progressXP = xp - currentLevelXP;
  const requiredXP = nextLevelXP - currentLevelXP;
  return Math.min(100, Math.round((progressXP / requiredXP) * 100));
}
