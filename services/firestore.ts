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
  deleteDoc,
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
    division: data.division || 'open',
    createdAt: serverTimestamp() as Timestamp,
    completedChallenges: 0,
    streak: 0,
    lastActiveAt: serverTimestamp() as Timestamp,
  };

  const userDoc = doc(usersCollection, userId);
  await setDoc(userDoc, userProfile);

  return {
    id: userId,
    ...userProfile,
  };
}

// Get user profile by ID (also syncs completedChallenges count for consistency)
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const userDoc = doc(usersCollection, userId);
  const snapshot = await getDoc(userDoc);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  // Auto-sync: Count actual approved submissions
  const approvedQuery = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );
  const approvedSnapshot = await getDocs(approvedQuery);
  const actualCount = approvedSnapshot.size;

  // If counts don't match, update the stored count
  if (data.completedChallenges !== actualCount) {
    await updateDoc(userDoc, {
      completedChallenges: actualCount,
    });
    data.completedChallenges = actualCount;
  }

  return {
    id: snapshot.id,
    ...data,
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

// Check if a username is available
export async function isUsernameAvailable(username: string, excludeUserId?: string): Promise<boolean> {
  const normalizedUsername = username.toLowerCase();
  const q = query(usersCollection, where('username', '==', normalizedUsername));
  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return true;
  }

  // If excluding a user (for updates), check if the only match is that user
  if (excludeUserId && snapshot.size === 1) {
    return snapshot.docs[0].id === excludeUserId;
  }

  return false;
}

// Set username for a user (with uniqueness check)
export async function setUsername(userId: string, username: string): Promise<{ success: boolean; error?: string }> {
  const normalizedUsername = username.toLowerCase();

  // Use a transaction to ensure atomicity
  try {
    await runTransaction(db, async (transaction) => {
      // Check if username is already taken
      const q = query(usersCollection, where('username', '==', normalizedUsername));
      const snapshot = await getDocs(q);

      // Check if taken by someone else
      const takenByOther = snapshot.docs.some(doc => doc.id !== userId);
      if (takenByOther) {
        throw new Error('Username is already taken');
      }

      // Set the username
      const userRef = doc(usersCollection, userId);
      transaction.update(userRef, {
        username: normalizedUsername,
        lastActiveAt: serverTimestamp(),
      });
    });

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to set username' };
  }
}

// Admin function to change a user's username
export async function adminChangeUsername(
  userId: string,
  newUsername: string
): Promise<{ success: boolean; error?: string }> {
  return setUsername(userId, newUsername);
}

// Delete all user data (profile and submissions) - required for App Store compliance
export async function deleteUserData(userId: string): Promise<void> {
  const batch = writeBatch(db);

  // Delete user profile
  const userDoc = doc(usersCollection, userId);
  batch.delete(userDoc);

  // Get all user's submissions
  const submissionsQuery = query(
    submissionsCollection,
    where('userId', '==', userId)
  );
  const submissionsSnapshot = await getDocs(submissionsQuery);

  // Delete each submission
  submissionsSnapshot.docs.forEach((submissionDoc) => {
    batch.delete(submissionDoc.ref);
  });

  // Commit the batch delete
  await batch.commit();
}

// Increment user stats after approved submission
export async function incrementUserStats(userId: string): Promise<void> {
  const userDoc = doc(usersCollection, userId);
  await updateDoc(userDoc, {
    completedChallenges: increment(1),
    lastActiveAt: serverTimestamp(),
  });
}

// Search users by display name (case-insensitive partial match)
export async function searchUsersByName(searchTerm: string): Promise<Array<{ id: string; displayName: string; completedChallenges: number }>> {
  const snapshot = await getDocs(usersCollection);
  const searchLower = searchTerm.toLowerCase();

  return snapshot.docs
    .map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        displayName: data.displayName || 'Unknown',
        completedChallenges: data.completedChallenges || 0,
      };
    })
    .filter((user) => user.displayName.toLowerCase().includes(searchLower));
}

// Sync user's completedChallenges count with actual approved submissions
// Useful for fixing discrepancies
export async function syncUserCompletedChallenges(userId: string): Promise<number> {
  // Count all approved submissions for this user
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );

  const snapshot = await getDocs(q);
  const actualCount = snapshot.size;

  // Update the user's completedChallenges to match
  const userDoc = doc(usersCollection, userId);
  await updateDoc(userDoc, {
    completedChallenges: actualCount,
    lastActiveAt: serverTimestamp(),
  });

  return actualCount;
}

// Remove duplicate approved submissions for a user (keeps the earliest one)
export async function removeDuplicateSubmissions(userId: string): Promise<number> {
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );

  const snapshot = await getDocs(q);

  // Group by challengeId
  const challengeSubmissions: Record<string, Array<{ id: string; createdAt: any }>> = {};

  snapshot.docs.forEach((doc) => {
    const data = doc.data();
    const challengeId = data.challengeId;

    if (!challengeSubmissions[challengeId]) {
      challengeSubmissions[challengeId] = [];
    }

    challengeSubmissions[challengeId].push({
      id: doc.id,
      createdAt: data.createdAt?.toMillis?.() || data.reviewedAt?.toMillis?.() || 0,
    });
  });

  // Find duplicates and delete them (keep the earliest)
  const batch = writeBatch(db);
  let deletedCount = 0;

  for (const challengeId in challengeSubmissions) {
    const submissions = challengeSubmissions[challengeId];

    if (submissions.length > 1) {
      // Sort by createdAt ascending (earliest first)
      submissions.sort((a, b) => a.createdAt - b.createdAt);

      // Delete all except the first (earliest)
      for (let i = 1; i < submissions.length; i++) {
        batch.delete(doc(submissionsCollection, submissions[i].id));
        deletedCount++;
      }
    }
  }

  if (deletedCount > 0) {
    await batch.commit();

    // Sync the user's completed challenges count
    await syncUserCompletedChallenges(userId);
  }

  return deletedCount;
}

// Remove duplicates for ALL users (admin function)
export async function removeAllDuplicateSubmissions(): Promise<{ usersFixed: number; duplicatesRemoved: number }> {
  const usersSnapshot = await getDocs(usersCollection);
  let totalDuplicates = 0;
  let usersFixed = 0;

  for (const userDoc of usersSnapshot.docs) {
    const removed = await removeDuplicateSubmissions(userDoc.id);
    if (removed > 0) {
      totalDuplicates += removed;
      usersFixed++;
    }
  }

  return { usersFixed, duplicatesRemoved: totalDuplicates };
}

// Sync ALL users' completedChallenges counts (admin function)
export async function syncAllUsersCompletedChallenges(): Promise<{ synced: number; total: number }> {
  // Get all users
  const usersSnapshot = await getDocs(usersCollection);
  let syncedCount = 0;

  for (const userDoc of usersSnapshot.docs) {
    const userId = userDoc.id;
    const userData = userDoc.data();

    // Count actual approved submissions
    const approvedQuery = query(
      submissionsCollection,
      where('userId', '==', userId),
      where('status', '==', 'approved')
    );
    const approvedSnapshot = await getDocs(approvedQuery);
    const actualCount = approvedSnapshot.size;

    // Update if different
    if (userData.completedChallenges !== actualCount) {
      await updateDoc(doc(usersCollection, userId), {
        completedChallenges: actualCount,
      });
      syncedCount++;
    }
  }

  return { synced: syncedCount, total: usersSnapshot.size };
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
  // Check if user already has an approved submission for this challenge
  const existingApprovedQuery = query(
    submissionsCollection,
    where('userId', '==', data.userId),
    where('challengeId', '==', data.challengeId),
    where('status', '==', 'approved')
  );
  const existingApproved = await getDocs(existingApprovedQuery);

  if (!existingApproved.empty) {
    throw new Error('You have already completed this challenge');
  }

  // Check if user already has a pending submission for this challenge
  const existingPendingQuery = query(
    submissionsCollection,
    where('userId', '==', data.userId),
    where('challengeId', '==', data.challengeId),
    where('status', '==', 'pending')
  );
  const existingPending = await getDocs(existingPendingQuery);

  if (!existingPending.empty) {
    throw new Error('You already have a pending submission for this challenge');
  }

  const submissionData = {
    ...data,
    status: 'pending' as const,
    isPublic: true, // Default to public, user can change later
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
  limitCount: number = 100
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

// Subscribe to user's completed challenges with full submission data (for sharing)
export function subscribeToCompletedChallengesWithData(
  userId: string,
  callback: (completedChallenges: Map<string, Submission>) => void
): () => void {
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );

  return onSnapshot(q, (snapshot) => {
    const completedMap = new Map<string, Submission>();
    snapshot.docs.forEach((doc) => {
      const data = { id: doc.id, ...doc.data() } as Submission;
      completedMap.set(data.challengeId, data);
    });
    callback(completedMap);
  });
}

// Approve a submission and update user stats (atomic transaction)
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
  const approvedQuery = query(
    submissionsCollection,
    where('userId', '==', submission.userId),
    where('status', '==', 'approved')
  );
  const approvedSnapshot = await getDocs(approvedQuery);
  const existingApprovedChallengeIds = new Set(
    approvedSnapshot.docs.map((doc) => (doc.data() as Submission).challengeId)
  );

  // Check if this challenge is already approved (prevent duplicates)
  if (existingApprovedChallengeIds.has(submission.challengeId)) {
    throw new Error('This challenge has already been approved for this user');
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

    // Skip if already approved
    if (currentSubmission.status === 'approved') {
      return;
    }

    // Update submission status
    transaction.update(submissionRef, {
      status: 'approved',
      isPublic: true, // Default to public when approved
      reviewedAt: serverTimestamp(),
      reviewedBy: reviewerId || null,
    });

    // Calculate total challenges completed (1 for main + auto-completed)
    const totalNewChallenges = 1 + challengesToAutoComplete.length;

    // Increment user stats (includes auto-completed challenges)
    const userRef = doc(usersCollection, currentSubmission.userId);
    transaction.update(userRef, {
      completedChallenges: increment(totalNewChallenges),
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
        challengeIcon: challenge.icon,
        videoUrl: null,
        proofType: challenge.proofType || 'video',
        resultValue: `Via ${parentChallengeName}`,
        notes: `Auto-completed via ${parentChallengeName}`,
        status: 'approved',
        isPublic: true, // Make auto-completed submissions public
        createdAt: serverTimestamp(),
        reviewedAt: serverTimestamp(),
        reviewedBy: 'system',
        autoCompleted: true,
      });
    }
  });
}

// Get public approved submissions for a user (for profile viewing)
export async function getPublicSubmissions(userId: string): Promise<Submission[]> {
  // First try to get all approved submissions for the user
  // Then filter for public ones client-side (more reliable than compound query)
  const q = query(
    submissionsCollection,
    where('userId', '==', userId),
    where('status', '==', 'approved')
  );

  const snapshot = await getDocs(q);

  const submissions = snapshot.docs
    .map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Submission[];

  // Filter for public submissions (default to public if isPublic is undefined)
  // Sort by reviewedAt or createdAt descending
  return submissions
    .filter((s) => s.isPublic !== false)
    .sort((a, b) => {
      const dateA = a.reviewedAt?.toMillis?.() || a.createdAt?.toMillis?.() || 0;
      const dateB = b.reviewedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;
      return dateB - dateA;
    });
}

// Toggle submission visibility (public/private)
export async function toggleSubmissionVisibility(
  submissionId: string,
  isPublic: boolean
): Promise<void> {
  const submissionRef = doc(submissionsCollection, submissionId);
  await updateDoc(submissionRef, { isPublic });
}

// Subscribe to submission approvals
// This watches for submissions that become approved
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

  // Get the submission to check if it was previously approved
  const submissionSnapshot = await getDoc(submissionRef);
  if (!submissionSnapshot.exists()) {
    throw new Error('Submission not found');
  }

  const submission = submissionSnapshot.data() as Submission;
  const wasApproved = submission.status === 'approved';

  await updateDoc(submissionRef, {
    status: 'rejected',
    reviewedAt: serverTimestamp(),
    reviewedBy: reviewerId,
    rejectionReason: rejectionReason || 'Submission did not meet requirements',
  });

  // If the submission was previously approved, decrement the user's count
  if (wasApproved) {
    const userRef = doc(usersCollection, submission.userId);
    await updateDoc(userRef, {
      completedChallenges: increment(-1),
      lastActiveAt: serverTimestamp(),
    });
  }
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

// Get leaderboard (top users by completed challenges)
export async function getLeaderboard(limitCount: number = 50): Promise<LeaderboardEntry[]> {
  const q = query(
    usersCollection,
    orderBy('completedChallenges', 'desc'),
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
      streak: data.streak,
      division: data.division,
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
    orderBy('completedChallenges', 'desc'),
    limit(limitCount)
  );

  console.log('Leaderboard: Setting up subscription with orderBy completedChallenges desc');

  return onSnapshot(
    q,
    (snapshot) => {
      console.log('Leaderboard snapshot received, docs:', snapshot.docs.length);
      const leaderboard = snapshot.docs.map((doc, index) => {
        const data = doc.data();
        console.log('Leaderboard user:', doc.id, 'completedChallenges:', data.completedChallenges);
        return {
          id: doc.id,
          displayName: data.displayName || 'Unknown',
          username: data.username || undefined,
          avatar: data.avatar || '💪',
          photoURL: data.photoURL || undefined,
          completedChallenges: data.completedChallenges || 0,
          streak: data.streak || 0,
          division: data.division,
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

