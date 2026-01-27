/**
 * Supabase Category Storage Service
 *
 * Handles all CRUD operations for categories using Supabase.
 * Default categories are system-wide (user_id = null).
 * User-created categories are user-specific.
 */

import { v4 as uuidv4 } from 'uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Category } from '../../types/note';
import { StorageResult } from '../../types/storage';
import { supabase, isSupabaseAvailable, CategoryRow } from '../supabase';
import { authService } from '../supabase/AuthService';
import { syncService } from '../supabase/SyncService';
import { SUPABASE_DEBUG } from '../../config/supabase';
import { DEFAULT_CATEGORIES, getDefaultCategory } from '../../constants/categories';

// Local cache key
const LOCAL_CATEGORIES_CACHE_KEY = '@QuickNotes:categories_cache';

/**
 * Convert database row to Category object
 */
function rowToCategory(row: CategoryRow): Category {
    return {
        id: row.id,
        name: row.name,
        color: row.color,
        icon: row.icon,
        order: row.order,
        isDefault: row.is_default,
    };
}

/**
 * Convert Category object to database row format
 */
function categoryToRow(category: Category, userId: string | null): Omit<CategoryRow, 'created_at' | 'updated_at'> {
    return {
        id: category.id,
        name: category.name,
        color: category.color,
        icon: category.icon,
        order: category.order,
        is_default: category.isDefault,
        user_id: userId,
    };
}

export class SupabaseCategoryService {
    private categoriesCache: Category[] | null = null;
    private cacheTimestamp: number = 0;
    private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    // ============================================================
    // CATEGORIES CRUD
    // ============================================================

    /**
     * Get all categories (default + user-created)
     */
    async getAllCategories(): Promise<Category[]> {
        // Try to use cache if valid
        if (this.categoriesCache && Date.now() - this.cacheTimestamp < this.CACHE_TTL) {
            return this.categoriesCache;
        }

        // If offline, use local cache
        if (!syncService.getIsOnline()) {
            return this.loadLocalCache();
        }

        // Ensure authenticated
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            console.warn('[SupabaseCategoryService] Not authenticated, using local cache');
            return this.loadLocalCache();
        }

        if (!isSupabaseAvailable() || !supabase) {
            return this.loadLocalCache();
        }

        try {
            // Fetch default categories (user_id IS NULL) and user's custom categories
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .or(`user_id.is.null,user_id.eq.${auth.userId}`)
                .order('order', { ascending: true });

            if (error) {
                console.error('[SupabaseCategoryService] Fetch error:', error);
                return this.loadLocalCache();
            }

            let categories = (data ?? []).map(rowToCategory);

            // If no categories found, use defaults
            if (categories.length === 0) {
                categories = DEFAULT_CATEGORIES;
            }

            this.categoriesCache = categories;
            this.cacheTimestamp = Date.now();

            // Update local cache for offline support
            await this.saveLocalCache(categories);

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseCategoryService] Fetched', categories.length, 'categories');
            }

            return categories;
        } catch (error) {
            console.error('[SupabaseCategoryService] Fetch error:', error);
            return this.loadLocalCache();
        }
    }

    /**
     * Get a single category by ID
     */
    async getCategoryById(id: string): Promise<Category | null> {
        const categories = await this.getAllCategories();
        return categories.find((category) => category.id === id) ?? null;
    }

    /**
     * Create a new category (user-specific)
     */
    async createCategory(
        name: string,
        color: string,
        icon: string
    ): Promise<StorageResult<Category>> {
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            const existingCategories = await this.getAllCategories();
            const maxOrder = Math.max(...existingCategories.map((c) => c.order), -1);

            const newCategory: Category = {
                id: `cat_${uuidv4().slice(0, 8)}`,
                name: name.trim(),
                color,
                icon,
                order: maxOrder + 1,
                isDefault: false,
            };

            // Optimistic update
            if (this.categoriesCache) {
                this.categoriesCache = [...this.categoriesCache, newCategory];
            }
            await this.saveLocalCache(this.categoriesCache ?? [newCategory]);

            // Sync to Supabase
            const now = new Date().toISOString();
            const row = categoryToRow(newCategory, auth.userId);

            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const { error } = await supabase.from('categories').insert({
                    ...row,
                    created_at: now,
                    updated_at: now,
                });

                if (error) {
                    console.error('[SupabaseCategoryService] Insert error:', error);
                    await syncService.queueOperation('INSERT', 'categories', {
                        ...row,
                        created_at: now,
                        updated_at: now,
                    });
                }
            } else {
                await syncService.queueOperation('INSERT', 'categories', {
                    ...row,
                    created_at: now,
                    updated_at: now,
                });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseCategoryService] Created category:', newCategory.id);
            }

            return { success: true, data: newCategory };
        } catch (error) {
            console.error('[SupabaseCategoryService] Create error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to create category',
            };
        }
    }

    /**
     * Update a category (only user-created categories)
     */
    async updateCategory(
        id: string,
        updates: Partial<Pick<Category, 'name' | 'color' | 'icon'>>
    ): Promise<StorageResult<Category>> {
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            const existingCategory = await this.getCategoryById(id);
            if (!existingCategory) {
                return { success: false, error: 'Category not found' };
            }

            // Cannot update default categories via this method
            // (Default categories are shared system-wide)
            if (existingCategory.isDefault) {
                return { success: false, error: 'Cannot modify default categories' };
            }

            const updatedCategory: Category = {
                ...existingCategory,
                name: updates.name?.trim() ?? existingCategory.name,
                color: updates.color ?? existingCategory.color,
                icon: updates.icon ?? existingCategory.icon,
            };

            // Optimistic update
            if (this.categoriesCache) {
                const index = this.categoriesCache.findIndex((c) => c.id === id);
                if (index !== -1) {
                    this.categoriesCache[index] = updatedCategory;
                }
            }
            await this.saveLocalCache(this.categoriesCache ?? []);

            // Sync to Supabase
            const row = categoryToRow(updatedCategory, auth.userId);
            const now = new Date().toISOString();

            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const { error } = await supabase
                    .from('categories')
                    .update({
                        ...row,
                        updated_at: now,
                    })
                    .eq('id', id)
                    .eq('user_id', auth.userId);

                if (error) {
                    console.error('[SupabaseCategoryService] Update error:', error);
                    await syncService.queueOperation('UPDATE', 'categories', {
                        ...row,
                        updated_at: now,
                    });
                }
            } else {
                await syncService.queueOperation('UPDATE', 'categories', {
                    ...row,
                    updated_at: now,
                });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseCategoryService] Updated category:', id);
            }

            return { success: true, data: updatedCategory };
        } catch (error) {
            console.error('[SupabaseCategoryService] Update error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to update category',
            };
        }
    }

    /**
     * Delete a category (only user-created categories)
     * Notes with this category will be moved to General
     */
    async deleteCategory(id: string): Promise<StorageResult<void>> {
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            const existingCategory = await this.getCategoryById(id);
            if (!existingCategory) {
                return { success: false, error: 'Category not found' };
            }

            if (existingCategory.isDefault) {
                return { success: false, error: 'Cannot delete default categories' };
            }

            // Optimistic delete
            if (this.categoriesCache) {
                this.categoriesCache = this.categoriesCache.filter((c) => c.id !== id);
            }
            await this.saveLocalCache(this.categoriesCache ?? []);

            // Note: Notes with this category need to be updated separately
            // The calling code should handle moving notes to default category

            // Sync to Supabase
            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const { error } = await supabase
                    .from('categories')
                    .delete()
                    .eq('id', id)
                    .eq('user_id', auth.userId);

                if (error) {
                    console.error('[SupabaseCategoryService] Delete error:', error);
                    await syncService.queueOperation('DELETE', 'categories', { id });
                }
            } else {
                await syncService.queueOperation('DELETE', 'categories', { id });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseCategoryService] Deleted category:', id);
            }

            return { success: true };
        } catch (error) {
            console.error('[SupabaseCategoryService] Delete error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to delete category',
            };
        }
    }

    /**
     * Get the default category
     */
    getDefaultCategory(): Category {
        return getDefaultCategory();
    }

    // ============================================================
    // CACHE MANAGEMENT
    // ============================================================

    /**
     * Clear cache to force reload
     */
    clearCache(): void {
        this.categoriesCache = null;
        this.cacheTimestamp = 0;
    }

    /**
     * Force refresh from server
     */
    async refresh(): Promise<void> {
        this.clearCache();
        await this.getAllCategories();
    }

    /**
     * Load categories from local cache
     */
    private async loadLocalCache(): Promise<Category[]> {
        try {
            const data = await AsyncStorage.getItem(LOCAL_CATEGORIES_CACHE_KEY);
            if (data) {
                const categories = JSON.parse(data);
                this.categoriesCache = categories;
                return categories;
            }
        } catch (error) {
            console.error('[SupabaseCategoryService] Load cache error:', error);
        }
        // Return default categories if no cache
        return DEFAULT_CATEGORIES;
    }

    /**
     * Save categories to local cache
     */
    private async saveLocalCache(categories: Category[]): Promise<void> {
        try {
            await AsyncStorage.setItem(LOCAL_CATEGORIES_CACHE_KEY, JSON.stringify(categories));
        } catch (error) {
            console.error('[SupabaseCategoryService] Save cache error:', error);
        }
    }
}

// Export singleton instance
export const supabaseCategoryService = new SupabaseCategoryService();
