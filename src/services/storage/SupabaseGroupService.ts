/**
 * Supabase Group Storage Service
 *
 * Handles all CRUD operations for groups (folders) using Supabase.
 * Includes offline support with local caching and sync queue.
 */

import { v4 as uuidv4 } from 'uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Group, CreateGroupInput, UpdateGroupInput } from '../../types/note';
import { StorageResult } from '../../types/storage';
import { supabase, isSupabaseAvailable, GroupRow } from '../supabase';
import { authService } from '../supabase/AuthService';
import { syncService } from '../supabase/SyncService';
import { SUPABASE_DEBUG } from '../../config/supabase';

// Local cache key
const LOCAL_GROUPS_CACHE_KEY = '@QuickNotes:groups_cache';

/**
 * Convert database row to Group object
 */
function rowToGroup(row: GroupRow): Group {
    return {
        id: row.id,
        name: row.name,
        color: row.color,
        icon: row.icon ?? undefined,
        order: row.order,
        isDefault: row.is_default,
    };
}

/**
 * Convert Group object to database row format
 */
function groupToRow(group: Group, userId: string): Omit<GroupRow, 'created_at' | 'updated_at'> {
    return {
        id: group.id,
        name: group.name,
        color: group.color,
        icon: group.icon ?? null,
        order: group.order,
        is_default: group.isDefault,
        user_id: userId,
    };
}

export class SupabaseGroupService {
    private groupsCache: Group[] | null = null;
    private cacheTimestamp: number = 0;
    private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    // ============================================================
    // GROUPS CRUD
    // ============================================================

    /**
     * Get all groups from Supabase with local cache fallback
     */
    async getAllGroups(): Promise<Group[]> {
        // Try to use cache if valid
        if (this.groupsCache && Date.now() - this.cacheTimestamp < this.CACHE_TTL) {
            return this.groupsCache;
        }

        // If offline, use local cache
        if (!syncService.getIsOnline()) {
            return this.loadLocalCache();
        }

        // Ensure authenticated
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            console.warn('[SupabaseGroupService] Not authenticated, using local cache');
            return this.loadLocalCache();
        }

        if (!isSupabaseAvailable() || !supabase) {
            return this.loadLocalCache();
        }

        try {
            const { data, error } = await supabase
                .from('groups')
                .select('*')
                .eq('user_id', auth.userId)
                .order('order', { ascending: true });

            if (error) {
                console.error('[SupabaseGroupService] Fetch error:', error);
                return this.loadLocalCache();
            }

            const groups = (data ?? []).map(rowToGroup);
            this.groupsCache = groups;
            this.cacheTimestamp = Date.now();

            // Update local cache for offline support
            await this.saveLocalCache(groups);

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseGroupService] Fetched', groups.length, 'groups');
            }

            return groups;
        } catch (error) {
            console.error('[SupabaseGroupService] Fetch error:', error);
            return this.loadLocalCache();
        }
    }

    /**
     * Get a single group by ID
     */
    async getGroupById(id: string): Promise<Group | null> {
        const groups = await this.getAllGroups();
        return groups.find((group) => group.id === id) ?? null;
    }

    /**
     * Create a new group
     */
    async createGroup(input: CreateGroupInput): Promise<StorageResult<Group>> {
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            const existingGroups = await this.getAllGroups();
            const maxOrder = existingGroups.length > 0
                ? Math.max(...existingGroups.map((g) => g.order))
                : -1;

            const newGroup: Group = {
                id: uuidv4(),
                name: input.name.trim(),
                color: input.color,
                icon: input.icon,
                order: maxOrder + 1,
                isDefault: false,
            };

            // Optimistic update
            if (this.groupsCache) {
                this.groupsCache = [...this.groupsCache, newGroup];
            }
            await this.saveLocalCache(this.groupsCache ?? [newGroup]);

            // Sync to Supabase
            const now = new Date().toISOString();
            const row = groupToRow(newGroup, auth.userId);

            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const { error } = await supabase.from('groups').insert({
                    ...row,
                    created_at: now,
                    updated_at: now,
                });

                if (error) {
                    console.error('[SupabaseGroupService] Insert error:', error);
                    await syncService.queueOperation('INSERT', 'groups', {
                        ...row,
                        created_at: now,
                        updated_at: now,
                    });
                }
            } else {
                await syncService.queueOperation('INSERT', 'groups', {
                    ...row,
                    created_at: now,
                    updated_at: now,
                });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseGroupService] Created group:', newGroup.id);
            }

            return { success: true, data: newGroup };
        } catch (error) {
            console.error('[SupabaseGroupService] Create error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to create group',
            };
        }
    }

    /**
     * Update an existing group
     */
    async updateGroup(input: UpdateGroupInput): Promise<StorageResult<Group>> {
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            const existingGroup = await this.getGroupById(input.id);
            if (!existingGroup) {
                return { success: false, error: 'Group not found' };
            }

            const updatedGroup: Group = {
                ...existingGroup,
                name: input.name?.trim() ?? existingGroup.name,
                color: input.color ?? existingGroup.color,
                icon: input.icon !== undefined ? input.icon : existingGroup.icon,
            };

            // Optimistic update
            if (this.groupsCache) {
                const index = this.groupsCache.findIndex((g) => g.id === input.id);
                if (index !== -1) {
                    this.groupsCache[index] = updatedGroup;
                }
            }
            await this.saveLocalCache(this.groupsCache ?? []);

            // Sync to Supabase
            const row = groupToRow(updatedGroup, auth.userId);
            const now = new Date().toISOString();

            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const { error } = await supabase
                    .from('groups')
                    .update({
                        ...row,
                        updated_at: now,
                    })
                    .eq('id', input.id)
                    .eq('user_id', auth.userId);

                if (error) {
                    console.error('[SupabaseGroupService] Update error:', error);
                    await syncService.queueOperation('UPDATE', 'groups', {
                        ...row,
                        updated_at: now,
                    });
                }
            } else {
                await syncService.queueOperation('UPDATE', 'groups', {
                    ...row,
                    updated_at: now,
                });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseGroupService] Updated group:', input.id);
            }

            return { success: true, data: updatedGroup };
        } catch (error) {
            console.error('[SupabaseGroupService] Update error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to update group',
            };
        }
    }

    /**
     * Delete a group
     */
    async deleteGroup(id: string): Promise<StorageResult<void>> {
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            // Optimistic delete
            if (this.groupsCache) {
                this.groupsCache = this.groupsCache.filter((g) => g.id !== id);
            }
            await this.saveLocalCache(this.groupsCache ?? []);

            // Sync to Supabase
            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const { error } = await supabase
                    .from('groups')
                    .delete()
                    .eq('id', id)
                    .eq('user_id', auth.userId);

                if (error) {
                    console.error('[SupabaseGroupService] Delete error:', error);
                    await syncService.queueOperation('DELETE', 'groups', { id });
                }
            } else {
                await syncService.queueOperation('DELETE', 'groups', { id });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseGroupService] Deleted group:', id);
            }

            return { success: true };
        } catch (error) {
            console.error('[SupabaseGroupService] Delete error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to delete group',
            };
        }
    }

    // ============================================================
    // CACHE MANAGEMENT
    // ============================================================

    /**
     * Clear cache to force reload
     */
    clearCache(): void {
        this.groupsCache = null;
        this.cacheTimestamp = 0;
    }

    /**
     * Force refresh from server
     */
    async refresh(): Promise<void> {
        this.clearCache();
        await this.getAllGroups();
    }

    /**
     * Load groups from local cache
     */
    private async loadLocalCache(): Promise<Group[]> {
        try {
            const data = await AsyncStorage.getItem(LOCAL_GROUPS_CACHE_KEY);
            if (data) {
                const groups = JSON.parse(data);
                this.groupsCache = groups;
                return groups;
            }
        } catch (error) {
            console.error('[SupabaseGroupService] Load cache error:', error);
        }
        return [];
    }

    /**
     * Save groups to local cache
     */
    private async saveLocalCache(groups: Group[]): Promise<void> {
        try {
            await AsyncStorage.setItem(LOCAL_GROUPS_CACHE_KEY, JSON.stringify(groups));
        } catch (error) {
            console.error('[SupabaseGroupService] Save cache error:', error);
        }
    }
}

// Export singleton instance
export const supabaseGroupService = new SupabaseGroupService();
