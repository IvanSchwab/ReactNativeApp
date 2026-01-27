/**
 * Migration Service
 *
 * Handles one-time migration of data from AsyncStorage to Supabase.
 * This runs on first launch after the Supabase integration is added.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { Note, Category, Group } from '../../types/note';
import { STORAGE_KEYS } from '../../types/storage';
import { supabase, isSupabaseAvailable } from '../supabase';
import { authService } from '../supabase/AuthService';
import { SUPABASE_DEBUG } from '../../config/supabase';

// Migration status key
const MIGRATION_STATUS_KEY = '@QuickNotes:migration_status';
const MIGRATION_VERSION = 1;

export interface MigrationStatus {
    version: number;
    completed: boolean;
    completedAt: string | null;
    migratedNotes: number;
    migratedGroups: number;
    migratedCategories: number;
    error: string | null;
}

export interface MigrationProgress {
    stage: 'checking' | 'authenticating' | 'migrating_notes' | 'migrating_groups' | 'migrating_categories' | 'completed' | 'error';
    current: number;
    total: number;
    message: string;
}

type ProgressCallback = (progress: MigrationProgress) => void;

class MigrationService {
    private oldStoragePrefix = '@QuickNotes:';

    /**
     * Check if migration is needed
     */
    async needsMigration(): Promise<boolean> {
        try {
            // Check migration status
            const statusStr = await AsyncStorage.getItem(MIGRATION_STATUS_KEY);
            if (statusStr) {
                const status: MigrationStatus = JSON.parse(statusStr);
                if (status.completed && status.version >= MIGRATION_VERSION) {
                    return false;
                }
            }

            // Check if there's any data to migrate
            const notesStr = await AsyncStorage.getItem(this.oldStoragePrefix + STORAGE_KEYS.NOTES);
            const groupsStr = await AsyncStorage.getItem(this.oldStoragePrefix + STORAGE_KEYS.GROUPS);

            const hasNotes = notesStr && JSON.parse(notesStr).length > 0;
            const hasGroups = groupsStr && JSON.parse(groupsStr).length > 0;

            return hasNotes || hasGroups;
        } catch (error) {
            console.error('[MigrationService] Error checking migration status:', error);
            return false;
        }
    }

    /**
     * Get migration status
     */
    async getMigrationStatus(): Promise<MigrationStatus | null> {
        try {
            const statusStr = await AsyncStorage.getItem(MIGRATION_STATUS_KEY);
            if (statusStr) {
                return JSON.parse(statusStr);
            }
        } catch (error) {
            console.error('[MigrationService] Error getting migration status:', error);
        }
        return null;
    }

    /**
     * Run the migration
     */
    async migrate(onProgress?: ProgressCallback): Promise<MigrationStatus> {
        const status: MigrationStatus = {
            version: MIGRATION_VERSION,
            completed: false,
            completedAt: null,
            migratedNotes: 0,
            migratedGroups: 0,
            migratedCategories: 0,
            error: null,
        };

        try {
            // Report progress: Checking
            onProgress?.({
                stage: 'checking',
                current: 0,
                total: 100,
                message: 'Checking for data to migrate...',
            });

            if (!isSupabaseAvailable() || !supabase) {
                status.error = 'Supabase is not configured';
                return status;
            }

            // Report progress: Authenticating
            onProgress?.({
                stage: 'authenticating',
                current: 5,
                total: 100,
                message: 'Authenticating...',
            });

            // Ensure user is authenticated
            const auth = await authService.ensureAuthenticated();
            if (!auth.success || !auth.userId) {
                status.error = 'Failed to authenticate';
                return status;
            }

            const userId = auth.userId;

            // Load old data from AsyncStorage
            const [notesStr, groupsStr, categoriesStr] = await Promise.all([
                AsyncStorage.getItem(this.oldStoragePrefix + STORAGE_KEYS.NOTES),
                AsyncStorage.getItem(this.oldStoragePrefix + STORAGE_KEYS.GROUPS),
                AsyncStorage.getItem(this.oldStoragePrefix + STORAGE_KEYS.CATEGORIES),
            ]);

            const notes: Note[] = notesStr ? JSON.parse(notesStr) : [];
            const groups: Group[] = groupsStr ? JSON.parse(groupsStr) : [];
            const categories: Category[] = categoriesStr ? JSON.parse(categoriesStr) : [];

            const totalItems = notes.length + groups.length + categories.filter(c => !c.isDefault).length;
            let migratedItems = 0;

            // Migrate groups first (notes may reference them)
            onProgress?.({
                stage: 'migrating_groups',
                current: 10,
                total: 100,
                message: `Migrating groups (0/${groups.length})...`,
            });

            // Create a map of old group IDs to new UUIDs
            const groupIdMap = new Map<string, string>();

            for (const group of groups) {
                try {
                    const newId = uuidv4();
                    groupIdMap.set(group.id, newId);

                    const { error } = await supabase.from('groups').insert({
                        id: newId,
                        name: group.name,
                        color: group.color,
                        icon: group.icon ?? null,
                        order: group.order,
                        is_default: group.isDefault,
                        user_id: userId,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                    });

                    if (error) {
                        console.error('[MigrationService] Group migration error:', error);
                    } else {
                        status.migratedGroups++;
                        migratedItems++;
                    }

                    onProgress?.({
                        stage: 'migrating_groups',
                        current: 10 + Math.floor((migratedItems / totalItems) * 80),
                        total: 100,
                        message: `Migrating groups (${status.migratedGroups}/${groups.length})...`,
                    });
                } catch (error) {
                    console.error('[MigrationService] Error migrating group:', group.id, error);
                }
            }

            // Migrate custom categories (not default ones)
            const customCategories = categories.filter(c => !c.isDefault);
            onProgress?.({
                stage: 'migrating_categories',
                current: 30,
                total: 100,
                message: `Migrating categories (0/${customCategories.length})...`,
            });

            for (const category of customCategories) {
                try {
                    const { error } = await supabase.from('categories').insert({
                        id: category.id,
                        name: category.name,
                        color: category.color,
                        icon: category.icon,
                        order: category.order,
                        is_default: false,
                        user_id: userId,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                    });

                    if (error) {
                        // Ignore duplicate key errors (category might already exist)
                        if (!error.message.includes('duplicate')) {
                            console.error('[MigrationService] Category migration error:', error);
                        }
                    } else {
                        status.migratedCategories++;
                        migratedItems++;
                    }

                    onProgress?.({
                        stage: 'migrating_categories',
                        current: 30 + Math.floor((migratedItems / totalItems) * 80),
                        total: 100,
                        message: `Migrating categories (${status.migratedCategories}/${customCategories.length})...`,
                    });
                } catch (error) {
                    console.error('[MigrationService] Error migrating category:', category.id, error);
                }
            }

            // Migrate notes
            onProgress?.({
                stage: 'migrating_notes',
                current: 50,
                total: 100,
                message: `Migrating notes (0/${notes.length})...`,
            });

            for (const note of notes) {
                try {
                    // Map old group ID to new UUID
                    const newGroupId = note.groupId ? groupIdMap.get(note.groupId) ?? null : null;

                    // Prepare reminder JSON
                    const reminderJson = note.reminder
                        ? {
                            id: note.reminder.id,
                            scheduledAt: note.reminder.scheduledAt instanceof Date
                                ? note.reminder.scheduledAt.toISOString()
                                : note.reminder.scheduledAt,
                            notificationId: note.reminder.notificationId,
                            isRecurring: note.reminder.isRecurring,
                            recurringPattern: note.reminder.recurringPattern,
                        }
                        : null;

                    const { error } = await supabase.from('notes').insert({
                        id: uuidv4(),
                        title: note.title,
                        content: note.content,
                        category_id: note.categoryId,
                        group_id: newGroupId,
                        tags: note.tags,
                        is_pinned: note.isPinned,
                        is_archived: note.isArchived,
                        is_completed: note.isCompleted ?? false,
                        user_id: userId,
                        reminder: reminderJson,
                        created_at: note.createdAt instanceof Date
                            ? note.createdAt.toISOString()
                            : new Date(note.createdAt).toISOString(),
                        updated_at: note.updatedAt instanceof Date
                            ? note.updatedAt.toISOString()
                            : new Date(note.updatedAt).toISOString(),
                    });

                    if (error) {
                        console.error('[MigrationService] Note migration error:', error);
                    } else {
                        status.migratedNotes++;
                        migratedItems++;
                    }

                    onProgress?.({
                        stage: 'migrating_notes',
                        current: 50 + Math.floor((migratedItems / totalItems) * 50),
                        total: 100,
                        message: `Migrating notes (${status.migratedNotes}/${notes.length})...`,
                    });
                } catch (error) {
                    console.error('[MigrationService] Error migrating note:', note.id, error);
                }
            }

            // Mark migration as completed
            status.completed = true;
            status.completedAt = new Date().toISOString();

            // Save migration status
            await AsyncStorage.setItem(MIGRATION_STATUS_KEY, JSON.stringify(status));

            // Clear old data (optional - uncomment if you want to clear after migration)
            // await this.clearOldData();

            onProgress?.({
                stage: 'completed',
                current: 100,
                total: 100,
                message: `Migration complete! Migrated ${status.migratedNotes} notes, ${status.migratedGroups} groups, ${status.migratedCategories} categories.`,
            });

            if (SUPABASE_DEBUG) {
                console.log('[MigrationService] Migration completed:', status);
            }

            return status;
        } catch (error) {
            console.error('[MigrationService] Migration failed:', error);
            status.error = error instanceof Error ? error.message : 'Migration failed';

            onProgress?.({
                stage: 'error',
                current: 0,
                total: 100,
                message: status.error,
            });

            return status;
        }
    }

    /**
     * Clear old AsyncStorage data after successful migration
     */
    async clearOldData(): Promise<void> {
        try {
            const keysToRemove = [
                this.oldStoragePrefix + STORAGE_KEYS.NOTES,
                this.oldStoragePrefix + STORAGE_KEYS.GROUPS,
                this.oldStoragePrefix + STORAGE_KEYS.CATEGORIES,
            ];

            await AsyncStorage.multiRemove(keysToRemove);

            if (SUPABASE_DEBUG) {
                console.log('[MigrationService] Old data cleared');
            }
        } catch (error) {
            console.error('[MigrationService] Error clearing old data:', error);
        }
    }

    /**
     * Reset migration status (for testing)
     */
    async resetMigrationStatus(): Promise<void> {
        try {
            await AsyncStorage.removeItem(MIGRATION_STATUS_KEY);
            if (SUPABASE_DEBUG) {
                console.log('[MigrationService] Migration status reset');
            }
        } catch (error) {
            console.error('[MigrationService] Error resetting migration status:', error);
        }
    }
}

// Export singleton instance
export const migrationService = new MigrationService();
