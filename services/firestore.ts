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
  writeBatch,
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
import { getAutoCompleteChallenges } from '@/constants/challenge-progressions';
import { getChallengeById } from '@/constants/challenges-2';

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

// Update user's push notification token
export async function updatePushToken(
  userId: string,
  pushToken: string | null
): Promise<void> {
  const userDoc = doc(usersCollection, userId);
  await updateDoc(userDoc, {
    pushToken: pushToken || null,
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

// Subscribe to user's completed (approved) challenge IDs
export function subscribeToCompletedChallenges(
  userId: string,
  callback: (completedChallengeIds: Set<string>) => void
): () => void {
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );

  return onSnapshot(q, (snapshot) => {
    const completedIds = new Set<string>();
    snapshot.docs.forEach((doc) => {
      const data = doc.data() as Submission;
      completedIds.add(data.challengeId);
    });
    callback(completedIds);
  });
}

// XP reward for completing a challenge
const CHALLENGE_XP_REWARD = 100;

// Approve a submission and award XP to the user (atomic transaction)
// Also auto-completes easier challenges in the same progression
export async function approveSubmission(
  submissionId: string,
  reviewerId?: string
): Promise<void> {
  const submissionRef = doc(submissionsCollection, submissionId);

  // First, get the submission data outside the transaction
  const submissionSnapshot = await getDoc(submissionRef);
  if (!submissionSnapshot.exists()) {
    throw new Error('Submission not found');
  }
  const submission = submissionSnapshot.data() as Submission;

  // Get auto-complete challenges for this challenge
  const autoCompleteChallengeIds = getAutoCompleteChallenges(submission.challengeId);

  // Get existing approved submissions for this user to avoid duplicates
  let existingApprovedChallengeIds: Set<string> = new Set();
  if (autoCompleteChallengeIds.length > 0) {
    const approvedQuery = query(
      submissionsCollection,
      where('userId', '==', submission.userId),
      where('status', '==', 'approved')
    );
    const approvedSnapshot = await getDocs(approvedQuery);
    existingApprovedChallengeIds = new Set(
      approvedSnapshot.docs.map((doc) => (doc.data() as Submission).challengeId)
    );
  }

  // Filter to only challenges not already completed
  const challengesToAutoComplete = autoCompleteChallengeIds.filter(
    (id) => !existingApprovedChallengeIds.has(id)
  );

  // Get the parent challenge name for the auto-complete note
  const parentChallenge = getChallengeById(submission.challengeId);
  const parentChallengeName = parentChallenge?.name || submission.challengeName;

  await runTransaction(db, async (transaction) => {
    const submissionDoc = await transaction.get(submissionRef);

    if (!submissionDoc.exists()) {
      throw new Error('Submission not found');
    }

    const currentSubmission = submissionDoc.data() as Submission;

    // Only award XP if not already awarded
    if (currentSubmission.xpAwarded) {
      // Already processed, just update status if needed
      if (currentSubmission.status !== 'approved') {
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

    // Calculate total challenges completed (1 for main + auto-completed)
    const totalNewChallenges = 1 + challengesToAutoComplete.length;
    const totalXP = CHALLENGE_XP_REWARD * totalNewChallenges;

    // Increment user stats (includes auto-completed challenges)
    const userRef = doc(usersCollection, currentSubmission.userId);
    transaction.update(userRef, {
      completedChallenges: increment(totalNewChallenges),
      totalXP: increment(totalXP),
      lastActiveAt: serverTimestamp(),
    });

    // Create auto-completed submissions for easier challenges
    for (const challengeId of challengesToAutoComplete) {
      const challenge = getChallengeById(challengeId);
      if (!challenge) continue;

      const autoSubmissionRef = doc(submissionsCollection);
      transaction.set(autoSubmissionRef, {
        userId: currentSubmission.userId,
        challengeId: challengeId,
        challengeName: challenge.name,
        videoUrl: null, // No video required for auto-completed
        notes: `Auto-completed via ${parentChallengeName}`,
        status: 'approved',
        createdAt: serverTimestamp(),
        reviewedAt: serverTimestamp(),
        reviewedBy: 'system',
        xpAwarded: true,
        autoCompleted: true, // Flag to identify auto-completed submissions
      });
    }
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
      // Trigger callback when a new approved submission is detected
      if (change.type === 'added') {
        const submission = {
          id: change.doc.id,
          ...change.doc.data(),
        } as Submission;

        if (onApprovalProcessed) {
          onApprovalProcessed(submission);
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
// ADMIN FUNCTIONS
// =====================

// Admin email for access control
export const ADMIN_EMAIL = 'johntrimbath40@gmail.com';

// Get all pending submissions (for admin review)
export async function getAllPendingSubmissions(): Promise<Submission[]> {
  const q = query(
    submissionsCollection,
    where('status', '==', 'pending'),
    orderBy('createdAt', 'asc')
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Submission[];
}

// Subscribe to all pending submissions (real-time updates for admin)
export function subscribeToAllPendingSubmissions(
  callback: (submissions: Submission[]) => void,
  onError?: (error: Error) => void
): () => void {
  // Simple query without orderBy to avoid requiring a composite index
  const q = query(
    submissionsCollection,
    where('status', '==', 'pending')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const submissions = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Submission[];
      // Sort client-side by createdAt ascending (oldest first)
      submissions.sort((a, b) => {
        const aTime = a.createdAt?.toDate?.() || new Date(0);
        const bTime = b.createdAt?.toDate?.() || new Date(0);
        return aTime.getTime() - bTime.getTime();
      });
      callback(submissions);
    },
    (error) => {
      console.error('Error subscribing to pending submissions:', error);
      if (onError) {
        onError(error);
      } else {
        // Call callback with empty array so UI doesn't stay stuck on loading
        callback([]);
      }
    }
  );
}

// Reject a submission
export async function rejectSubmission(
  submissionId: string,
  reviewerId: string,
  rejectionReason?: string
): Promise<void> {
  const submissionRef = doc(submissionsCollection, submissionId);

  await updateDoc(submissionRef, {
    status: 'rejected',
    reviewedAt: serverTimestamp(),
    reviewedBy: reviewerId,
    rejectionReason: rejectionReason || 'Submission did not meet requirements',
  });
}

// Get user display name by ID (for admin view)
export async function getUserDisplayName(userId: string): Promise<string> {
  const profile = await getUserProfile(userId);
  return profile?.displayName || 'Unknown User';
}

// Sync missing progressions for a user
// Checks all approved submissions and creates any missing auto-completed challenges
export async function syncUserProgressions(userId: string): Promise<number> {
  // Get all approved submissions for this user
  const approvedQuery = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );
  const approvedSnapshot = await getDocs(approvedQuery);

  // Build set of already completed challenge IDs
  const completedChallengeIds = new Set<string>();
  approvedSnapshot.docs.forEach((doc) => {
    const data = doc.data() as Submission;
    completedChallengeIds.add(data.challengeId);
  });

  // Find all challenges that should be auto-completed based on progressions
  const missingChallenges: { challengeId: string; parentChallengeName: string }[] = [];

  approvedSnapshot.docs.forEach((doc) => {
    const data = doc.data() as Submission;
    const progressions = getAutoCompleteChallenges(data.challengeId);

    for (const progressionId of progressions) {
      if (!completedChallengeIds.has(progressionId)) {
        const parentChallenge = getChallengeById(data.challengeId);
        missingChallenges.push({
          challengeId: progressionId,
          parentChallengeName: parentChallenge?.name || data.challengeName,
        });
        // Add to set to avoid duplicates within this sync
        completedChallengeIds.add(progressionId);
      }
    }
  });

  if (missingChallenges.length === 0) {
    return 0;
  }

  // Create missing auto-completed submissions
  const batch = writeBatch(db);

  for (const missing of missingChallenges) {
    const challenge = getChallengeById(missing.challengeId);
    if (!challenge) continue;

    const autoSubmissionRef = doc(submissionsCollection);
    batch.set(autoSubmissionRef, {
      userId: userId,
      challengeId: missing.challengeId,
      challengeName: challenge.name,
      videoUrl: null,
      notes: `Auto-completed via ${missing.parentChallengeName}`,
      status: 'approved',
      createdAt: serverTimestamp(),
      reviewedAt: serverTimestamp(),
      reviewedBy: 'system',
      xpAwarded: true,
      autoCompleted: true,
    });
  }

  // Update user's completedChallenges count
  const userRef = doc(usersCollection, userId);
  batch.update(userRef, {
    completedChallenges: increment(missingChallenges.length),
  });

  await batch.commit();

  return missingChallenges.length;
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
