/**
 * Supabase Context Provider
 *
 * Handles Supabase initialization, authentication, and data migration.
 * Provides sync status and auth state to the app.
 */

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { isSupabaseConfigured } from '../config/supabase';
import { authService, AuthState } from '../services/supabase/AuthService';
import { syncService, SyncState } from '../services/supabase/SyncService';
import { migrationService, MigrationProgress } from '../services/storage/MigrationService';
import { getColors } from '../constants/theme';
import { useTheme } from './ThemeContext';

interface SupabaseContextValue {
    isInitialized: boolean;
    isConfigured: boolean;
    authState: AuthState;
    syncState: SyncState;
    refresh: () => Promise<void>;
    forceSync: () => Promise<void>;
}

const defaultAuthState: AuthState = {
    user: null,
    session: null,
    isLoading: true,
    isAuthenticated: false,
    error: null,
};

const defaultSyncState: SyncState = {
    isOnline: true,
    isSyncing: false,
    pendingOperations: 0,
    lastSyncAt: null,
    error: null,
};

const SupabaseContext = createContext<SupabaseContextValue>({
    isInitialized: false,
    isConfigured: false,
    authState: defaultAuthState,
    syncState: defaultSyncState,
    refresh: async () => {},
    forceSync: async () => {},
});

interface SupabaseProviderProps {
    children: ReactNode;
}

export function SupabaseProvider({ children }: SupabaseProviderProps) {
    const { isDark } = useTheme();
    const colors = getColors(isDark);

    const [isInitialized, setIsInitialized] = useState(false);
    const [isConfigured] = useState(isSupabaseConfigured());
    const [authState, setAuthState] = useState<AuthState>(defaultAuthState);
    const [syncState, setSyncState] = useState<SyncState>(defaultSyncState);
    const [migrationProgress, setMigrationProgress] = useState<MigrationProgress | null>(null);
    const [showMigration, setShowMigration] = useState(false);

    useEffect(() => {
        initialize();

        // Subscribe to auth state changes
        const unsubscribeAuth = authService.subscribe(setAuthState);

        // Subscribe to sync state changes
        const unsubscribSync = syncService.subscribe(setSyncState);

        return () => {
            unsubscribeAuth();
            unsubscribSync();
        };
    }, []);

    const initialize = async () => {
        if (!isConfigured) {
            console.log('[SupabaseProvider] Supabase not configured, running in offline mode');
            setIsInitialized(true);
            return;
        }

        try {
            // Ensure authenticated (will create anonymous session if needed)
            const authResult = await authService.ensureAuthenticated();

            if (authResult.success) {
                // Check if migration is needed
                const needsMigration = await migrationService.needsMigration();

                if (needsMigration) {
                    setShowMigration(true);
                    await migrationService.migrate((progress) => {
                        setMigrationProgress(progress);
                    });
                    setShowMigration(false);
                }

                // Process any pending sync operations
                await syncService.processQueue();
            }
        } catch (error) {
            console.error('[SupabaseProvider] Initialization error:', error);
        } finally {
            setIsInitialized(true);
        }
    };

    const refresh = async () => {
        // This can be called to refresh data from the server
        await syncService.forceSync();
    };

    const forceSync = async () => {
        await syncService.forceSync();
    };

    // Show loading screen during initialization
    if (!isInitialized) {
        return (
            <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                    {showMigration && migrationProgress
                        ? migrationProgress.message
                        : 'Initializing...'}
                </Text>
                {showMigration && migrationProgress && (
                    <View style={styles.progressContainer}>
                        <View
                            style={[
                                styles.progressBar,
                                {
                                    backgroundColor: colors.border,
                                },
                            ]}
                        >
                            <View
                                style={[
                                    styles.progressFill,
                                    {
                                        backgroundColor: colors.primary,
                                        width: `${migrationProgress.current}%`,
                                    },
                                ]}
                            />
                        </View>
                        <Text style={[styles.progressText, { color: colors.textSecondary }]}>
                            {migrationProgress.current}%
                        </Text>
                    </View>
                )}
            </View>
        );
    }

    return (
        <SupabaseContext.Provider
            value={{
                isInitialized,
                isConfigured,
                authState,
                syncState,
                refresh,
                forceSync,
            }}
        >
            {children}
        </SupabaseContext.Provider>
    );
}

/**
 * Hook to access Supabase context
 */
export function useSupabase(): SupabaseContextValue {
    const context = useContext(SupabaseContext);
    if (!context) {
        throw new Error('useSupabase must be used within a SupabaseProvider');
    }
    return context;
}

const styles = StyleSheet.create({
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        textAlign: 'center',
    },
    progressContainer: {
        width: '80%',
        marginTop: 20,
        alignItems: 'center',
    },
    progressBar: {
        width: '100%',
        height: 8,
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    },
    progressText: {
        marginTop: 8,
        fontSize: 14,
    },
});
