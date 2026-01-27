/**
 * Supabase Configuration
 *
 * Loads configuration from environment variables.
 * Uses EXPO_PUBLIC_ prefix for Expo to expose these to the client.
 */

// Supabase project URL
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';

// Supabase anonymous (public) key
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Debug mode for development
export const SUPABASE_DEBUG = process.env.EXPO_PUBLIC_SUPABASE_DEBUG === 'true';

// Validate configuration
export function validateSupabaseConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!SUPABASE_URL) {
        errors.push('EXPO_PUBLIC_SUPABASE_URL is not set');
    } else if (!SUPABASE_URL.startsWith('https://')) {
        errors.push('SUPABASE_URL must start with https://');
    }

    if (!SUPABASE_ANON_KEY) {
        errors.push('EXPO_PUBLIC_SUPABASE_ANON_KEY is not set');
    }

    return {
        valid: errors.length === 0,
        errors,
    };
}

// Check if Supabase is configured
export function isSupabaseConfigured(): boolean {
    return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}
