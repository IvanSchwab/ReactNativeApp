/**
 * Note Storage Service
 * Handles all CRUD operations for notes with local persistence
 * Designed to be extended for cloud sync in the future
 */

import { v4 as uuidv4 } from 'uuid';
import {
    Note,
    Category,
    CreateNoteInput,
    UpdateNoteInput,
    NoteFilters,
    NoteSortOptions,
} from '../../types/note';
import { STORAGE_KEYS, StorageResult } from '../../types/storage';
import { AsyncStorageProvider, storageProvider } from './AsyncStorageProvider';
import { DEFAULT_CATEGORIES, getDefaultCategory } from '../../constants/categories';

/**
 * Service for managing notes in local storage
 */
export class NoteStorageService {
    private storage: AsyncStorageProvider;
    private notesCache: Note[] | null = null;
    private categoriesCache: Category[] | null = null;

    constructor(storage: AsyncStorageProvider = storageProvider) {
        this.storage = storage;
    }

    // ============================================================
    // NOTES CRUD
    // ============================================================

    /**
     * Get all notes
     */
    async getAllNotes(): Promise<Note[]> {
        if (this.notesCache) {
            return this.notesCache;
        }

        const notes = await this.storage.get<Note[]>(STORAGE_KEYS.NOTES);
        this.notesCache = notes ?? [];
        return this.notesCache;
    }

    /**
     * Get notes with optional filtering and sorting
     */
    async getNotes(
        filters?: NoteFilters,
        sort?: NoteSortOptions
    ): Promise<Note[]> {
        let notes = await this.getAllNotes();

        // Apply filters
        if (filters) {
            notes = this.applyFilters(notes, filters);
        }

        // Apply sorting
        if (sort) {
            notes = this.applySort(notes, sort);
        } else {
            // Default sort: pinned first, then by updatedAt descending
            notes = this.applyDefaultSort(notes);
        }

        return notes;
    }

    /**
     * Get a single note by ID
     */
    async getNoteById(id: string): Promise<Note | null> {
        const notes = await this.getAllNotes();
        return notes.find((note) => note.id === id) ?? null;
    }

    /**
     * Create a new note
     */
    async createNote(input: CreateNoteInput): Promise<StorageResult<Note>> {
        try {
            const now = new Date();
            const newNote: Note = {
                id: uuidv4(),
                title: input.title.trim(),
                content: input.content,
                categoryId: input.categoryId || getDefaultCategory().id,
                tags: input.tags ?? [],
                createdAt: now,
                updatedAt: now,
                isPinned: input.isPinned ?? false,
                isArchived: false,
                reminder: input.reminder
                    ? {
                        id: uuidv4(),
                        scheduledAt: input.reminder.scheduledAt,
                        isRecurring: input.reminder.isRecurring,
                        recurringPattern: input.reminder.recurringPattern,
                    }
                    : undefined,
            };

            const notes = await this.getAllNotes();
            notes.push(newNote);
            await this.saveNotes(notes);

            return { success: true, data: newNote };
        } catch (error) {
            console.error('[NoteStorageService] Error creating note:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to create note',
            };
        }
    }

    /**
     * Update an existing note
     */
    async updateNote(input: UpdateNoteInput): Promise<StorageResult<Note>> {
        try {
            const notes = await this.getAllNotes();
            const index = notes.findIndex((n) => n.id === input.id);

            if (index === -1) {
                return { success: false, error: 'Note not found' };
            }

            const existing = notes[index];
            const updatedNote: Note = {
                ...existing,
                title: input.title?.trim() ?? existing.title,
                content: input.content ?? existing.content,
                categoryId: input.categoryId ?? existing.categoryId,
                tags: input.tags ?? existing.tags,
                isPinned: input.isPinned ?? existing.isPinned,
                isArchived: input.isArchived ?? existing.isArchived,
                updatedAt: new Date(),
            };

            // Handle reminder updates
            if (input.reminder === null) {
                // Explicitly remove reminder
                updatedNote.reminder = undefined;
            } else if (input.reminder) {
                // Update or create reminder
                updatedNote.reminder = {
                    id: existing.reminder?.id ?? uuidv4(),
                    scheduledAt: input.reminder.scheduledAt,
                    isRecurring: input.reminder.isRecurring,
                    recurringPattern: input.reminder.recurringPattern,
                    notificationId: existing.reminder?.notificationId,
                };
            }

            notes[index] = updatedNote;
            await this.saveNotes(notes);

            return { success: true, data: updatedNote };
        } catch (error) {
            console.error('[NoteStorageService] Error updating note:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to update note',
            };
        }
    }

    /**
     * Delete a note by ID
     */
    async deleteNote(id: string): Promise<StorageResult<void>> {
        try {
            const notes = await this.getAllNotes();
            const filtered = notes.filter((n) => n.id !== id);

            if (filtered.length === notes.length) {
                return { success: false, error: 'Note not found' };
            }

            await this.saveNotes(filtered);
            return { success: true };
        } catch (error) {
            console.error('[NoteStorageService] Error deleting note:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to delete note',
            };
        }
    }

    /**
     * Toggle note pinned status
     */
    async togglePinned(id: string): Promise<StorageResult<Note>> {
        const note = await this.getNoteById(id);
        if (!note) {
            return { success: false, error: 'Note not found' };
        }
        return this.updateNote({ id, isPinned: !note.isPinned });
    }

    /**
     * Toggle note archived status
     */
    async toggleArchived(id: string): Promise<StorageResult<Note>> {
        const note = await this.getNoteById(id);
        if (!note) {
            return { success: false, error: 'Note not found' };
        }
        return this.updateNote({ id, isArchived: !note.isArchived });
    }

    /**
     * Bulk delete notes
     */
    async deleteNotes(ids: string[]): Promise<StorageResult<void>> {
        try {
            const notes = await this.getAllNotes();
            const filtered = notes.filter((n) => !ids.includes(n.id));
            await this.saveNotes(filtered);
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to delete notes',
            };
        }
    }

    // ============================================================
    // CATEGORIES CRUD
    // ============================================================

    /**
     * Get all categories
     */
    async getAllCategories(): Promise<Category[]> {
        if (this.categoriesCache) {
            return this.categoriesCache;
        }

        const categories = await this.storage.get<Category[]>(STORAGE_KEYS.CATEGORIES);

        // Initialize with default categories if none exist
        if (!categories || categories.length === 0) {
            await this.saveCategories(DEFAULT_CATEGORIES);
            this.categoriesCache = DEFAULT_CATEGORIES;
            return DEFAULT_CATEGORIES;
        }

        this.categoriesCache = categories;
        return categories;
    }

    /**
     * Get category by ID
     */
    async getCategoryById(id: string): Promise<Category | null> {
        const categories = await this.getAllCategories();
        return categories.find((c) => c.id === id) ?? null;
    }

    /**
     * Create a new category
     */
    async createCategory(
        name: string,
        color: string,
        icon: string
    ): Promise<StorageResult<Category>> {
        try {
            const categories = await this.getAllCategories();
            const maxOrder = Math.max(...categories.map((c) => c.order), -1);

            const newCategory: Category = {
                id: `cat_${uuidv4().slice(0, 8)}`,
                name: name.trim(),
                color,
                icon,
                order: maxOrder + 1,
                isDefault: false,
            };

            categories.push(newCategory);
            await this.saveCategories(categories);

            return { success: true, data: newCategory };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to create category',
            };
        }
    }

    /**
     * Update a category
     */
    async updateCategory(
        id: string,
        updates: Partial<Pick<Category, 'name' | 'color' | 'icon'>>
    ): Promise<StorageResult<Category>> {
        try {
            const categories = await this.getAllCategories();
            const index = categories.findIndex((c) => c.id === id);

            if (index === -1) {
                return { success: false, error: 'Category not found' };
            }

            const updated: Category = {
                ...categories[index],
                ...updates,
                name: updates.name?.trim() ?? categories[index].name,
            };

            categories[index] = updated;
            await this.saveCategories(categories);

            return { success: true, data: updated };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to update category',
            };
        }
    }

    /**
     * Delete a category
     * Notes with this category will be moved to General
     */
    async deleteCategory(id: string): Promise<StorageResult<void>> {
        try {
            const categories = await this.getAllCategories();
            const category = categories.find((c) => c.id === id);

            if (!category) {
                return { success: false, error: 'Category not found' };
            }

            if (category.isDefault) {
                return { success: false, error: 'Cannot delete default categories' };
            }

            // Move notes to General category
            const notes = await this.getAllNotes();
            const defaultCategoryId = getDefaultCategory().id;
            const updatedNotes = notes.map((note) =>
                note.categoryId === id ? { ...note, categoryId: defaultCategoryId } : note
            );
            await this.saveNotes(updatedNotes);

            // Remove category
            const filtered = categories.filter((c) => c.id !== id);
            await this.saveCategories(filtered);

            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to delete category',
            };
        }
    }

    // ============================================================
    // SEARCH & STATS
    // ============================================================

    /**
     * Search notes by query
     */
    async searchNotes(query: string): Promise<Note[]> {
        const notes = await this.getAllNotes();
        const lowerQuery = query.toLowerCase().trim();

        if (!lowerQuery) {
            return this.applyDefaultSort(notes.filter((n) => !n.isArchived));
        }

        const filtered = notes.filter((note) => {
            if (note.isArchived) return false;

            const titleMatch = note.title.toLowerCase().includes(lowerQuery);
            const contentMatch = note.content.toLowerCase().includes(lowerQuery);
            const tagMatch = note.tags.some((t) => t.toLowerCase().includes(lowerQuery));

            return titleMatch || contentMatch || tagMatch;
        });

        return this.applyDefaultSort(filtered);
    }

    /**
     * Get notes count by category
     */
    async getNotesCountByCategory(): Promise<Map<string, number>> {
        const notes = await this.getAllNotes();
        const counts = new Map<string, number>();

        notes.forEach((note) => {
            if (!note.isArchived) {
                const current = counts.get(note.categoryId) ?? 0;
                counts.set(note.categoryId, current + 1);
            }
        });

        return counts;
    }

    /**
     * Get upcoming reminders
     */
    async getUpcomingReminders(withinDays: number = 7): Promise<Note[]> {
        const notes = await this.getAllNotes();
        const now = new Date();
        const future = new Date(now.getTime() + withinDays * 24 * 60 * 60 * 1000);

        return notes
            .filter((note) => {
                if (!note.reminder || note.isArchived) return false;
                const reminderDate = new Date(note.reminder.scheduledAt);
                return reminderDate >= now && reminderDate <= future;
            })
            .sort((a, b) => {
                const dateA = new Date(a.reminder!.scheduledAt).getTime();
                const dateB = new Date(b.reminder!.scheduledAt).getTime();
                return dateA - dateB;
            });
    }

    // ============================================================
    // CACHE & PERSISTENCE
    // ============================================================

    /**
     * Clear cache to force reload from storage
     */
    clearCache(): void {
        this.notesCache = null;
        this.categoriesCache = null;
    }

    /**
     * Clear all data (use with caution!)
     */
    async clearAllData(): Promise<void> {
        await this.storage.clear();
        this.clearCache();
    }

    // ============================================================
    // PRIVATE HELPERS
    // ============================================================

    private async saveNotes(notes: Note[]): Promise<void> {
        await this.storage.set(STORAGE_KEYS.NOTES, notes);
        this.notesCache = notes;
    }

    private async saveCategories(categories: Category[]): Promise<void> {
        await this.storage.set(STORAGE_KEYS.CATEGORIES, categories);
        this.categoriesCache = categories;
    }

    private applyFilters(notes: Note[], filters: NoteFilters): Note[] {
        return notes.filter((note) => {
            // Category filter
            if (filters.categoryId && note.categoryId !== filters.categoryId) {
                return false;
            }

            // Tags filter (note must have ALL specified tags)
            if (filters.tags && filters.tags.length > 0) {
                const hasAllTags = filters.tags.every((t) => note.tags.includes(t));
                if (!hasAllTags) return false;
            }

            // Search query
            if (filters.searchQuery) {
                const query = filters.searchQuery.toLowerCase();
                const matches =
                    note.title.toLowerCase().includes(query) ||
                    note.content.toLowerCase().includes(query) ||
                    note.tags.some((t) => t.toLowerCase().includes(query));
                if (!matches) return false;
            }

            // Pinned filter
            if (filters.isPinned !== undefined && note.isPinned !== filters.isPinned) {
                return false;
            }

            // Archived filter
            if (filters.isArchived !== undefined && note.isArchived !== filters.isArchived) {
                return false;
            }

            // Reminder filter
            if (filters.hasReminder !== undefined) {
                const hasReminder = note.reminder !== undefined;
                if (hasReminder !== filters.hasReminder) return false;
            }

            // Date range filter
            if (filters.dateRange) {
                const noteDate = new Date(note.createdAt);
                if (noteDate < filters.dateRange.start || noteDate > filters.dateRange.end) {
                    return false;
                }
            }

            return true;
        });
    }

    private applySort(notes: Note[], sort: NoteSortOptions): Note[] {
        return [...notes].sort((a, b) => {
            let comparison = 0;

            switch (sort.field) {
                case 'title':
                    comparison = a.title.localeCompare(b.title);
                    break;
                case 'createdAt':
                    comparison =
                        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                    break;
                case 'updatedAt':
                    comparison =
                        new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
                    break;
            }

            return sort.direction === 'desc' ? -comparison : comparison;
        });
    }

    private applyDefaultSort(notes: Note[]): Note[] {
        return [...notes].sort((a, b) => {
            // Pinned notes first
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;

            // Then by updatedAt descending
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
    }
}

/**
 * Default service instance
 */
export const noteStorageService = new NoteStorageService();
