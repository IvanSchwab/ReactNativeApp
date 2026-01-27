/**
 * Authentication Service
 *
 * Handles user authentication with Supabase.
 * For MVP, uses anonymous sign-in to create user sessions without email/password.
 */

import { User, Session, AuthChangeEvent } from '@supabase/supabase-js';
import { supabase, isSupabaseAvailable } from './supabaseClient';
import { SUPABASE_DEBUG } from '../../config/supabase';

export interface AuthState {
    user: User | null;
    session: Session | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    error: string | null;
}

type AuthStateListener = (state: AuthState) => void;

class AuthService {
    private currentState: AuthState = {
        user: null,
        session: null,
        isLoading: true,
        isAuthenticated: false,
        error: null,
    };

    private listeners: Set<AuthStateListener> = new Set();

    constructor() {
        this.initializeAuthListener();
    }

    /**
     * Initialize the auth state listener
     */
    private initializeAuthListener(): void {
        if (!isSupabaseAvailable() || !supabase) {
            this.updateState({
                isLoading: false,
                error: 'Supabase not configured',
            });
            return;
        }

        // Listen for auth state changes
        supabase.auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
            if (SUPABASE_DEBUG) {
                console.log('[Auth] State change:', event, session?.user?.id);
            }

            this.updateState({
                user: session?.user ?? null,
                session,
                isLoading: false,
                isAuthenticated: !!session?.user,
                error: null,
            });
        });

        // Check initial session
        this.checkSession();
    }

    /**
     * Check for existing session
     */
    async checkSession(): Promise<void> {
        if (!isSupabaseAvailable() || !supabase) {
            return;
        }

        try {
            const { data: { session }, error } = await supabase.auth.getSession();

            if (error) {
                console.error('[Auth] Session check error:', error);
                this.updateState({
                    isLoading: false,
                    error: error.message,
                });
                return;
            }

            this.updateState({
                user: session?.user ?? null,
                session,
                isLoading: false,
                isAuthenticated: !!session?.user,
                error: null,
            });

            if (SUPABASE_DEBUG) {
                console.log('[Auth] Session checked:', session?.user?.id ?? 'no session');
            }
        } catch (error) {
            console.error('[Auth] Session check error:', error);
            this.updateState({
                isLoading: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            });
        }
    }

    /**
     * Sign in anonymously
     * Creates a new anonymous user if no session exists
     */
    async signInAnonymously(): Promise<{ success: boolean; error?: string }> {
        if (!isSupabaseAvailable() || !supabase) {
            return { success: false, error: 'Supabase not configured' };
        }

        this.updateState({ isLoading: true, error: null });

        try {
            const { data, error } = await supabase.auth.signInAnonymously();

            if (error) {
                console.error('[Auth] Anonymous sign-in error:', error);
                this.updateState({
                    isLoading: false,
                    error: error.message,
                });
                return { success: false, error: error.message };
            }

            if (SUPABASE_DEBUG) {
                console.log('[Auth] Anonymous sign-in successful:', data.user?.id);
            }

            return { success: true };
        } catch (error) {
            console.error('[Auth] Anonymous sign-in error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.updateState({
                isLoading: false,
                error: errorMessage,
            });
            return { success: false, error: errorMessage };
        }
    }

    /**
     * Ensure user is authenticated
     * Will sign in anonymously if no session exists
     */
    async ensureAuthenticated(): Promise<{ success: boolean; userId?: string; error?: string }> {
        if (!isSupabaseAvailable() || !supabase) {
            return { success: false, error: 'Supabase not configured' };
        }

        // Check if already authenticated
        const { data: { session } } = await supabase.auth.getSession();

        if (session?.user) {
            return { success: true, userId: session.user.id };
        }

        // Sign in anonymously
        const result = await this.signInAnonymously();

        if (result.success && this.currentState.user) {
            return { success: true, userId: this.currentState.user.id };
        }

        return result;
    }

    /**
     * Sign out the current user
     */
    async signOut(): Promise<{ success: boolean; error?: string }> {
        if (!isSupabaseAvailable() || !supabase) {
            return { success: false, error: 'Supabase not configured' };
        }

        try {
            const { error } = await supabase.auth.signOut();

            if (error) {
                console.error('[Auth] Sign out error:', error);
                return { success: false, error: error.message };
            }

            if (SUPABASE_DEBUG) {
                console.log('[Auth] Sign out successful');
            }

            return { success: true };
        } catch (error) {
            console.error('[Auth] Sign out error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }

    /**
     * Get the current user ID
     */
    getUserId(): string | null {
        return this.currentState.user?.id ?? null;
    }

    /**
     * Get the current auth state
     */
    getState(): AuthState {
        return { ...this.currentState };
    }

    /**
     * Subscribe to auth state changes
     */
    subscribe(listener: AuthStateListener): () => void {
        this.listeners.add(listener);

        // Immediately call with current state
        listener(this.getState());

        // Return unsubscribe function
        return () => {
            this.listeners.delete(listener);
        };
    }

    /**
     * Update state and notify listeners
     */
    private updateState(partialState: Partial<AuthState>): void {
        this.currentState = {
            ...this.currentState,
            ...partialState,
        };

        // Notify all listeners
        for (const listener of this.listeners) {
            listener(this.getState());
        }
    }

    /**
     * Link anonymous account to email/password (for future use)
     * This allows users to upgrade from anonymous to full account
     */
    async linkWithEmail(email: string, password: string): Promise<{ success: boolean; error?: string }> {
        if (!isSupabaseAvailable() || !supabase) {
            return { success: false, error: 'Supabase not configured' };
        }

        if (!this.currentState.user) {
            return { success: false, error: 'No user session' };
        }

        try {
            const { error } = await supabase.auth.updateUser({
                email,
                password,
            });

            if (error) {
                console.error('[Auth] Link email error:', error);
                return { success: false, error: error.message };
            }

            if (SUPABASE_DEBUG) {
                console.log('[Auth] Email linked successfully');
            }

            return { success: true };
        } catch (error) {
            console.error('[Auth] Link email error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }
}

// Export singleton instance
export const authService = new AuthService();
