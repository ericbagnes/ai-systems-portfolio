import { TestIds } from 'react-native-google-mobile-ads';

/**
 * `EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID` is unset in every environment right now — there is
 * no production AdMob account yet. Falls back to Google's official test rewarded unit ID
 * (`TestIds.REWARDED`, resolves per-platform), same fallback pattern as `MOCK_LLM` in the
 * `recommend-hustle` edge function: safe default now, swap to a real ID before store
 * submission by setting the env var (see .env.example).
 */
export const REWARDED_AD_UNIT_ID = process.env.EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID || TestIds.REWARDED;

export const USING_TEST_ADS = !process.env.EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID;
