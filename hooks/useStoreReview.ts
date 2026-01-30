// Store Review Hook
// Prompts users to leave a review at milestone completions

import { useCallback } from 'react';
import * as StoreReview from 'expo-store-review';
import AsyncStorage from '@react-native-async-storage/async-storage';

const REVIEW_PROMPT_KEY = '@type3_review_prompt';
const MILESTONES = [3, 10, 25, 50, 75, 100]; // Challenge completion milestones
const MIN_DAYS_BETWEEN_PROMPTS = 60; // Don't prompt more than once every 60 days

interface ReviewPromptData {
  lastPromptDate: string | null;
  promptCount: number;
  lastMilestonePrompted: number;
}

export function useStoreReview() {
  // Get stored review prompt data
  const getPromptData = async (): Promise<ReviewPromptData> => {
    try {
      const data = await AsyncStorage.getItem(REVIEW_PROMPT_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Error reading review prompt data:', error);
    }
    return {
      lastPromptDate: null,
      promptCount: 0,
      lastMilestonePrompted: 0,
    };
  };

  // Save review prompt data
  const savePromptData = async (data: ReviewPromptData) => {
    try {
      await AsyncStorage.setItem(REVIEW_PROMPT_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Error saving review prompt data:', error);
    }
  };

  // Check if enough time has passed since last prompt
  const canPrompt = (lastPromptDate: string | null): boolean => {
    if (!lastPromptDate) return true;

    const lastDate = new Date(lastPromptDate);
    const now = new Date();
    const daysSinceLastPrompt = Math.floor(
      (now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    return daysSinceLastPrompt >= MIN_DAYS_BETWEEN_PROMPTS;
  };

  // Check if we should prompt based on completed challenges
  const checkMilestoneAndPrompt = useCallback(async (completedChallenges: number) => {
    try {
      // Check if StoreReview is available
      const isAvailable = await StoreReview.isAvailableAsync();
      if (!isAvailable) {
        console.log('Store review not available on this device');
        return false;
      }

      const promptData = await getPromptData();

      // Check if this is a milestone
      const milestone = MILESTONES.find(m => m === completedChallenges);
      if (!milestone) return false;

      // Check if we already prompted for this milestone
      if (milestone <= promptData.lastMilestonePrompted) return false;

      // Check if enough time has passed
      if (!canPrompt(promptData.lastPromptDate)) return false;

      // Request review
      console.log(`Requesting store review at milestone: ${milestone}`);
      await StoreReview.requestReview();

      // Update prompt data
      await savePromptData({
        lastPromptDate: new Date().toISOString(),
        promptCount: promptData.promptCount + 1,
        lastMilestonePrompted: milestone,
      });

      return true;
    } catch (error) {
      console.error('Error checking/prompting for review:', error);
      return false;
    }
  }, []);

  // Force prompt (for testing or manual trigger)
  const forcePrompt = useCallback(async () => {
    try {
      const isAvailable = await StoreReview.isAvailableAsync();
      if (!isAvailable) {
        console.log('Store review not available');
        return false;
      }

      await StoreReview.requestReview();
      return true;
    } catch (error) {
      console.error('Error forcing review prompt:', error);
      return false;
    }
  }, []);

  // Check if store review is available
  const isAvailable = useCallback(async () => {
    return await StoreReview.isAvailableAsync();
  }, []);

  // Reset prompt data (for testing)
  const resetPromptData = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(REVIEW_PROMPT_KEY);
      console.log('Review prompt data reset');
    } catch (error) {
      console.error('Error resetting review prompt data:', error);
    }
  }, []);

  return {
    checkMilestoneAndPrompt,
    forcePrompt,
    isAvailable,
    resetPromptData,
  };
}
