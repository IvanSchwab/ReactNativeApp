/**
 * Supabase Client Configuration
 *
 * Initializes and exports the Supabase client for use across the app.
 * Uses AsyncStorage for session persistence.
 */

import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_DEBUG, isSupabaseConfigured } from '../../config/supabase';
import { Database } from './database.types';

// Storage key for Supabase auth session
const SUPABASE_AUTH_STORAGE_KEY = '@QuickNotes:supabase_auth';

/**
 * Custom storage adapter for Supabase using AsyncStorage
 * This allows the auth session to persist across app restarts
 */
const asyncStorageAdapter = {
    getItem: async (key: string): Promise<string | null> => {
        try {
            return await AsyncStorage.getItem(`${SUPABASE_AUTH_STORAGE_KEY}:${key}`);
        } catch (error) {
            if (SUPABASE_DEBUG) {
                console.error('[Supabase] Storage getItem error:', error);
            }
            return null;
        }
    },
    setItem: async (key: string, value: string): Promise<void> => {
        try {
            await AsyncStorage.setItem(`${SUPABASE_AUTH_STORAGE_KEY}:${key}`, value);
        } catch (error) {
            if (SUPABASE_DEBUG) {
                console.error('[Supabase] Storage setItem error:', error);
            }
        }
    },
    removeItem: async (key: string): Promise<void> => {
        try {
            await AsyncStorage.removeItem(`${SUPABASE_AUTH_STORAGE_KEY}:${key}`);
        } catch (error) {
            if (SUPABASE_DEBUG) {
                console.error('[Supabase] Storage removeItem error:', error);
            }
        }
    },
};

/**
 * Create and configure the Supabase client
 */
function createSupabaseClient(): SupabaseClient<Database> | null {
    if (!isSupabaseConfigured()) {
        console.warn('[Supabase] Not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env');
        return null;
    }

    const client = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
            storage: asyncStorageAdapter,
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: false, // Not needed for React Native
        },
        global: {
            headers: {
                'x-client-info': 'quicknotes-react-native',
            },
        },
    });

    if (SUPABASE_DEBUG) {
        console.log('[Supabase] Client initialized with URL:', SUPABASE_URL);
    }

    return client;
}

// Export the singleton client instance
export const supabase = createSupabaseClient();

/**
 * Check if Supabase client is available
 */
export function isSupabaseAvailable(): boolean {
    return supabase !== null;
}

/**
 * Get the Supabase client (throws if not configured)
 */
export function getSupabaseClient(): SupabaseClient<Database> {
    if (!supabase) {
        throw new Error('Supabase client is not configured. Please set up your .env file.');
    }
    return supabase;
}
