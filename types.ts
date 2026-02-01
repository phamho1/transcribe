
export type UserRole = 'user' | 'admin';
export type SubscriptionStatus = 'free' | 'pending' | 'pro' | 'expired' | 'disapproved';
export type PlanTier = 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'none';

export interface User {
  id: string;
  email: string;
  name: string;
  password?: string; // Added for mock authentication
  role: UserRole;
  subscription: SubscriptionStatus;
  planTier: PlanTier;
  expiryDate?: string;
  isActivated: boolean;
}

export interface TranscriptionRecord {
  id: string;
  userId: string;
  fileName: string;
  language: string;
  content: string;
  timestamp: number;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

export enum TranscriptionLanguage {
  English = 'en',
  Vietnamese = 'vi',
  Spanish = 'es',
  French = 'fr',
  Korean = 'ko',
  Japanese = 'ja',
  Thai = 'th',
  Chinese = 'zh'
}

export const LANGUAGE_LABELS: Record<TranscriptionLanguage, string> = {
  [TranscriptionLanguage.English]: 'English',
  [TranscriptionLanguage.Vietnamese]: 'Vietnamese',
  [TranscriptionLanguage.Spanish]: 'Spanish',
  [TranscriptionLanguage.French]: 'French',
  [TranscriptionLanguage.Korean]: 'Korean',
  [TranscriptionLanguage.Japanese]: 'Japanese',
  [TranscriptionLanguage.Thai]: 'Thai',
  [TranscriptionLanguage.Chinese]: 'Chinese'
};

export const PLAN_DETAILS = {
  monthly: { label: '1 Month', price: 15, duration: 1, discount: 0 },
  quarterly: { label: '3 Months', price: 40, duration: 3, discount: 11 },
  'semi-annual': { label: '6 Months', price: 75, duration: 6, discount: 16 },
  annual: { label: '1 Year', price: 140, duration: 12, discount: 22 },
  none: { label: 'Free', price: 0, duration: 0, discount: 0 }
};
