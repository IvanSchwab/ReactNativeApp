/**
 * Supabase Note Storage Service
 *
 * Handles all CRUD operations for notes using Supabase.
 * Includes offline support with local caching and sync queue.
 */

import { v4 as uuidv4 } from 'uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    Note,
    CreateNoteInput,
    UpdateNoteInput,
    NoteFilters,
    NoteSortOptions,
    NoteReminder,
} from '../../types/note';
import { StorageResult } from '../../types/storage';
import { supabase, isSupabaseAvailable, NoteRow, NoteReminderJson } from '../supabase';
import { authService } from '../supabase/AuthService';
import { syncService } from '../supabase/SyncService';
import { SUPABASE_DEBUG } from '../../config/supabase';

// Local cache key
const LOCAL_NOTES_CACHE_KEY = '@QuickNotes:notes_cache';

/**
 * Convert database row to Note object
 */
function rowToNote(row: NoteRow): Note {
    const reminder = row.reminder as NoteReminderJson | null;

    return {
        id: row.id,
        title: row.title,
        content: row.content,
        categoryId: row.category_id,
        groupId: row.group_id,
        tags: row.tags,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at),
        isPinned: row.is_pinned,
        isArchived: row.is_archived,
        isCompleted: row.is_completed,
        reminder: reminder
            ? {
                id: reminder.id,
                scheduledAt: new Date(reminder.scheduledAt),
                notificationId: reminder.notificationId,
                isRecurring: reminder.isRecurring,
                recurringPattern: reminder.recurringPattern,
            }
            : undefined,
    };
}

/**
 * Convert Note object to database row format
 */
function noteToRow(note: Note, userId: string): Omit<NoteRow, 'created_at' | 'updated_at'> {
    const reminderJson: NoteReminderJson | null = note.reminder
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

    return {
        id: note.id,
        title: note.title,
        content: note.content,
        category_id: note.categoryId,
        group_id: note.groupId ?? null,
        tags: note.tags,
        is_pinned: note.isPinned,
        is_archived: note.isArchived,
        is_completed: note.isCompleted,
        user_id: userId,
        reminder: reminderJson,
    };
}

export class SupabaseNoteService {
    private notesCache: Note[] | null = null;
    private cacheTimestamp: number = 0;
    private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

    // ============================================================
    // NOTES CRUD
    // ============================================================

    /**
     * Get all notes from Supabase with local cache fallback
     */
    async getAllNotes(): Promise<Note[]> {
        // Try to use cache if valid
        if (this.notesCache && Date.now() - this.cacheTimestamp < this.CACHE_TTL) {
            return this.notesCache;
        }

        // If offline, use local cache
        if (!syncService.getIsOnline()) {
            return this.loadLocalCache();
        }

        // Ensure authenticated
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            console.warn('[SupabaseNoteService] Not authenticated, using local cache');
            return this.loadLocalCache();
        }

        if (!isSupabaseAvailable() || !supabase) {
            return this.loadLocalCache();
        }

        try {
            const { data, error } = await supabase
                .from('notes')
                .select('*')
                .eq('user_id', auth.userId)
                .order('updated_at', { ascending: false });

            if (error) {
                console.error('[SupabaseNoteService] Fetch error:', error);
                return this.loadLocalCache();
            }

            const notes = (data ?? []).map(rowToNote);
            this.notesCache = notes;
            this.cacheTimestamp = Date.now();

            // Update local cache for offline support
            await this.saveLocalCache(notes);

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseNoteService] Fetched', notes.length, 'notes');
            }

            return notes;
        } catch (error) {
            console.error('[SupabaseNoteService] Fetch error:', error);
            return this.loadLocalCache();
        }
    }

    /**
     * Get notes with filtering and sorting
     */
    async getNotes(filters?: NoteFilters, sort?: NoteSortOptions): Promise<Note[]> {
        let notes = await this.getAllNotes();

        if (filters) {
            notes = this.applyFilters(notes, filters);
        }

        if (sort) {
            notes = this.applySort(notes, sort);
        } else {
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
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            const now = new Date();
            const newNote: Note = {
                id: uuidv4(),
                title: input.title.trim(),
                content: input.content,
                categoryId: input.categoryId || 'cat_general',
                groupId: input.groupId ?? null,
                tags: input.tags ?? [],
                createdAt: now,
                updatedAt: now,
                isPinned: input.isPinned ?? false,
                isArchived: false,
                isCompleted: false,
                reminder: input.reminder
                    ? {
                        id: uuidv4(),
                        scheduledAt: input.reminder.scheduledAt,
                        isRecurring: input.reminder.isRecurring,
                        recurringPattern: input.reminder.recurringPattern,
                    }
                    : undefined,
            };

            // Optimistic update - add to cache immediately
            if (this.notesCache) {
                this.notesCache = [newNote, ...this.notesCache];
            }
            await this.saveLocalCache(this.notesCache ?? [newNote]);

            // If online, sync to Supabase
            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const row = noteToRow(newNote, auth.userId);
                const { error } = await supabase.from('notes').insert({
                    ...row,
                    created_at: now.toISOString(),
                    updated_at: now.toISOString(),
                });

                if (error) {
                    console.error('[SupabaseNoteService] Insert error:', error);
                    // Queue for later sync
                    await syncService.queueOperation('INSERT', 'notes', {
                        ...row,
                        created_at: now.toISOString(),
                        updated_at: now.toISOString(),
                    });
                }
            } else {
                // Queue for later sync
                const row = noteToRow(newNote, auth.userId);
                await syncService.queueOperation('INSERT', 'notes', {
                    ...row,
                    created_at: now.toISOString(),
                    updated_at: now.toISOString(),
                });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseNoteService] Created note:', newNote.id);
            }

            return { success: true, data: newNote };
        } catch (error) {
            console.error('[SupabaseNoteService] Create error:', error);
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
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            const existingNote = await this.getNoteById(input.id);
            if (!existingNote) {
                return { success: false, error: 'Note not found' };
            }

            const now = new Date();
            const updatedNote: Note = {
                ...existingNote,
                title: input.title?.trim() ?? existingNote.title,
                content: input.content ?? existingNote.content,
                categoryId: input.categoryId ?? existingNote.categoryId,
                groupId: input.groupId !== undefined ? input.groupId : existingNote.groupId,
                tags: input.tags ?? existingNote.tags,
                isPinned: input.isPinned ?? existingNote.isPinned,
                isArchived: input.isArchived ?? existingNote.isArchived,
                isCompleted: input.isCompleted ?? existingNote.isCompleted,
                updatedAt: now,
            };

            // Handle reminder updates
            if (input.reminder === null) {
                updatedNote.reminder = undefined;
            } else if (input.reminder) {
                updatedNote.reminder = {
                    id: existingNote.reminder?.id ?? uuidv4(),
                    scheduledAt: input.reminder.scheduledAt,
                    isRecurring: input.reminder.isRecurring,
                    recurringPattern: input.reminder.recurringPattern,
                    notificationId: existingNote.reminder?.notificationId,
                };
            }

            // Optimistic update
            if (this.notesCache) {
                const index = this.notesCache.findIndex((n) => n.id === input.id);
                if (index !== -1) {
                    this.notesCache[index] = updatedNote;
                }
            }
            await this.saveLocalCache(this.notesCache ?? []);

            // Sync to Supabase
            const row = noteToRow(updatedNote, auth.userId);
            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const { error } = await supabase
                    .from('notes')
                    .update({
                        ...row,
                        updated_at: now.toISOString(),
                    })
                    .eq('id', input.id)
                    .eq('user_id', auth.userId);

                if (error) {
                    console.error('[SupabaseNoteService] Update error:', error);
                    await syncService.queueOperation('UPDATE', 'notes', {
                        ...row,
                        updated_at: now.toISOString(),
                    });
                }
            } else {
                await syncService.queueOperation('UPDATE', 'notes', {
                    ...row,
                    updated_at: now.toISOString(),
                });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseNoteService] Updated note:', input.id);
            }

            return { success: true, data: updatedNote };
        } catch (error) {
            console.error('[SupabaseNoteService] Update error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to update note',
            };
        }
    }

    /**
     * Delete a note
     */
    async deleteNote(id: string): Promise<StorageResult<void>> {
        const auth = await authService.ensureAuthenticated();
        if (!auth.success || !auth.userId) {
            return { success: false, error: 'Not authenticated' };
        }

        try {
            // Optimistic delete
            if (this.notesCache) {
                this.notesCache = this.notesCache.filter((n) => n.id !== id);
            }
            await this.saveLocalCache(this.notesCache ?? []);

            // Sync to Supabase
            if (syncService.getIsOnline() && isSupabaseAvailable() && supabase) {
                const { error } = await supabase
                    .from('notes')
                    .delete()
                    .eq('id', id)
                    .eq('user_id', auth.userId);

                if (error) {
                    console.error('[SupabaseNoteService] Delete error:', error);
                    await syncService.queueOperation('DELETE', 'notes', { id });
                }
            } else {
                await syncService.queueOperation('DELETE', 'notes', { id });
            }

            if (SUPABASE_DEBUG) {
                console.log('[SupabaseNoteService] Deleted note:', id);
            }

            return { success: true };
        } catch (error) {
            console.error('[SupabaseNoteService] Delete error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to delete note',
            };
        }
    }

    /**
     * Toggle pinned status
     */
    async togglePinned(id: string): Promise<StorageResult<Note>> {
        const note = await this.getNoteById(id);
        if (!note) {
            return { success: false, error: 'Note not found' };
        }
        return this.updateNote({ id, isPinned: !note.isPinned });
    }

    /**
     * Toggle archived status
     */
    async toggleArchived(id: string): Promise<StorageResult<Note>> {
        const note = await this.getNoteById(id);
        if (!note) {
            return { success: false, error: 'Note not found' };
        }
        return this.updateNote({ id, isArchived: !note.isArchived });
    }

    /**
     * Toggle completed status
     */
    async toggleCompleted(id: string): Promise<StorageResult<Note>> {
        const note = await this.getNoteById(id);
        if (!note) {
            return { success: false, error: 'Note not found' };
        }
        return this.updateNote({ id, isCompleted: !note.isCompleted });
    }

    /**
     * Bulk mark notes as completed
     */
    async markNotesAsCompleted(ids: string[]): Promise<StorageResult<void>> {
        try {
            for (const id of ids) {
                await this.updateNote({ id, isCompleted: true });
            }
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to mark notes as completed',
            };
        }
    }

    /**
     * Bulk delete notes
     */
    async deleteNotes(ids: string[]): Promise<StorageResult<void>> {
        try {
            for (const id of ids) {
                await this.deleteNote(id);
            }
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to delete notes',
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
     * Get notes count by group
     */
    async getNotesCountByGroup(): Promise<Map<string, number>> {
        const notes = await this.getAllNotes();
        const counts = new Map<string, number>();

        notes.forEach((note) => {
            if (!note.isArchived && note.groupId) {
                const current = counts.get(note.groupId) ?? 0;
                counts.set(note.groupId, current + 1);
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

    /**
     * Move notes to a group
     */
    async moveNotesToGroup(noteIds: string[], groupId: string | null): Promise<StorageResult<void>> {
        try {
            for (const id of noteIds) {
                await this.updateNote({ id, groupId });
            }
            return { success: true };
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to move notes to group',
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
        this.notesCache = null;
        this.cacheTimestamp = 0;
    }

    /**
     * Force refresh from server
     */
    async refresh(): Promise<void> {
        this.clearCache();
        await this.getAllNotes();
    }

    /**
     * Load notes from local cache
     */
    private async loadLocalCache(): Promise<Note[]> {
        try {
            const data = await AsyncStorage.getItem(LOCAL_NOTES_CACHE_KEY);
            if (data) {
                const parsed = JSON.parse(data);
                // Convert date strings back to Date objects
                const notes = parsed.map((note: Note) => ({
                    ...note,
                    createdAt: new Date(note.createdAt),
                    updatedAt: new Date(note.updatedAt),
                    reminder: note.reminder
                        ? {
                            ...note.reminder,
                            scheduledAt: new Date(note.reminder.scheduledAt),
                        }
                        : undefined,
                }));
                this.notesCache = notes;
                return notes;
            }
        } catch (error) {
            console.error('[SupabaseNoteService] Load cache error:', error);
        }
        return [];
    }

    /**
     * Save notes to local cache
     */
    private async saveLocalCache(notes: Note[]): Promise<void> {
        try {
            await AsyncStorage.setItem(LOCAL_NOTES_CACHE_KEY, JSON.stringify(notes));
        } catch (error) {
            console.error('[SupabaseNoteService] Save cache error:', error);
        }
    }

    // ============================================================
    // FILTERING & SORTING
    // ============================================================

    private applyFilters(notes: Note[], filters: NoteFilters): Note[] {
        return notes.filter((note) => {
            if (filters.categoryId && note.categoryId !== filters.categoryId) {
                return false;
            }

            if (filters.groupId !== undefined) {
                if (filters.groupId === null) {
                    if (note.groupId !== null && note.groupId !== undefined) return false;
                } else {
                    if (note.groupId !== filters.groupId) return false;
                }
            }

            if (filters.tags && filters.tags.length > 0) {
                const hasAllTags = filters.tags.every((t) => note.tags.includes(t));
                if (!hasAllTags) return false;
            }

            if (filters.searchQuery) {
                const query = filters.searchQuery.toLowerCase();
                const matches =
                    note.title.toLowerCase().includes(query) ||
                    note.content.toLowerCase().includes(query) ||
                    note.tags.some((t) => t.toLowerCase().includes(query));
                if (!matches) return false;
            }

            if (filters.isPinned !== undefined && note.isPinned !== filters.isPinned) {
                return false;
            }

            if (filters.isArchived !== undefined && note.isArchived !== filters.isArchived) {
                return false;
            }

            if (filters.isCompleted !== undefined && note.isCompleted !== filters.isCompleted) {
                return false;
            }

            if (filters.hasReminder !== undefined) {
                const hasReminder = note.reminder !== undefined;
                if (hasReminder !== filters.hasReminder) return false;
            }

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
                    comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                    break;
                case 'updatedAt':
                    comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
                    break;
            }

            return sort.direction === 'desc' ? -comparison : comparison;
        });
    }

    private applyDefaultSort(notes: Note[]): Note[] {
        return [...notes].sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
    }
}

// Export singleton instance
export const supabaseNoteService = new SupabaseNoteService();
