import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// No custom session storage adapter yet — there's no auth flow to persist a session for
// until build order step 6 adds sign-up/sign-in (see AGENTS.md). Add expo-secure-store /
// AsyncStorage-backed persistence there, not here.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
