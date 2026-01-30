// Onboarding Context
// Manages onboarding state and survey data across the app

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Division } from '@/types/firebase';

export const ONBOARDING_COMPLETE_KEY = '@type3_onboarding_complete';
export const ONBOARDING_DATA_KEY = '@type3_onboarding_data';

// Survey data collected during onboarding (before signup)
export interface OnboardingSurveyData {
  experienceLevel: 'beginner' | 'intermediate' | 'advanced' | 'elite';
  goals: string[];
  categories: string[];
  country: string;
  state?: string; // Only for US users
  division: Division;
}

interface OnboardingContextType {
  isComplete: boolean | null;
  surveyData: OnboardingSurveyData | null;
  completeOnboarding: () => Promise<void>;
  setSurveyData: (data: OnboardingSurveyData) => Promise<void>;
  clearSurveyData: () => Promise<void>;
  getSurveyData: () => Promise<OnboardingSurveyData | null>;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

interface OnboardingProviderProps {
  children: ReactNode;
}

export function OnboardingProvider({ children }: OnboardingProviderProps) {
  const [isComplete, setIsComplete] = useState<boolean | null>(null);
  const [surveyData, setSurveyDataState] = useState<OnboardingSurveyData | null>(null);

  useEffect(() => {
    const initialize = async () => {
      try {
        // Check onboarding completion status
        const completeValue = await AsyncStorage.getItem(ONBOARDING_COMPLETE_KEY);
        setIsComplete(completeValue === 'true');

        // Load any saved survey data
        const dataValue = await AsyncStorage.getItem(ONBOARDING_DATA_KEY);
        if (dataValue) {
          setSurveyDataState(JSON.parse(dataValue));
        }
      } catch {
        setIsComplete(true); // Default to complete on error
      }
    };
    initialize();
  }, []);

  const completeOnboarding = async () => {
    try {
      await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, 'true');
      setIsComplete(true);
    } catch (error) {
      console.error('Failed to save onboarding status:', error);
    }
  };

  const setSurveyData = async (data: OnboardingSurveyData) => {
    try {
      await AsyncStorage.setItem(ONBOARDING_DATA_KEY, JSON.stringify(data));
      setSurveyDataState(data);
    } catch (error) {
      console.error('Failed to save survey data:', error);
    }
  };

  const clearSurveyData = async () => {
    try {
      await AsyncStorage.removeItem(ONBOARDING_DATA_KEY);
      setSurveyDataState(null);
    } catch (error) {
      console.error('Failed to clear survey data:', error);
    }
  };

  const getSurveyData = async (): Promise<OnboardingSurveyData | null> => {
    try {
      const dataValue = await AsyncStorage.getItem(ONBOARDING_DATA_KEY);
      return dataValue ? JSON.parse(dataValue) : null;
    } catch {
      return null;
    }
  };

  return (
    <OnboardingContext.Provider
      value={{
        isComplete,
        surveyData,
        completeOnboarding,
        setSurveyData,
        clearSurveyData,
        getSurveyData,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
}
