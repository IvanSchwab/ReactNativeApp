/**
 * Core data models for the Notes application
 * These types define the structure of notes, reminders, and categories
 */

/**
 * Represents a reminder attached to a note
 */
export interface NoteReminder {
  /** Unique identifier for the reminder */
  id: string;
  /** When the notification should trigger */
  scheduledAt: Date;
  /** Expo notification identifier (used to cancel/update) */
  notificationId?: string;
  /** Whether this reminder repeats */
  isRecurring: boolean;
  /** Pattern for recurring reminders */
  recurringPattern?: RecurringPattern;
}

export type RecurringPattern = 'daily' | 'weekly' | 'monthly' | 'yearly';

/**
 * Main Note entity
 */
export interface Note {
  /** Unique identifier (UUID v4) */
  id: string;
  /** Note title - brief summary */
  title: string;
  /** Note content - main body text */
  content: string;
  /** Associated category ID */
  categoryId: string;
  /** Optional group ID (null = ungrouped) */
  groupId?: string | null;
  /** Additional tags for flexible organization */
  tags: string[];
  /** When the note was created */
  createdAt: Date;
  /** When the note was last modified */
  updatedAt: Date;
  /** Optional reminder configuration */
  reminder?: NoteReminder;
  /** Whether the note is pinned to top */
  isPinned: boolean;
  /** Whether the note is archived (hidden from main view) */
  isArchived: boolean;
  /** Whether the note is marked as completed */
  isCompleted: boolean;
}

/**
 * Category for organizing notes
 */
export interface Category {
  /** Unique identifier */
  id: string;
  /** Display name */
  name: string;
  /** Color code (hex) for visual identification */
  color: string;
  /** Icon name (from icon library) */
  icon: string;
  /** Display order in lists */
  order: number;
  /** Whether this is a system default category */
  isDefault: boolean;
}

/**
 * Group/Folder for organizing notes
 * Independent from categories - a note can have both
 */
export interface Group {
  /** Unique identifier (UUID prefixed with 'grp_') */
  id: string;
  /** Display name */
  name: string;
  /** Color code (hex) for visual identification */
  color: string;
  /** Optional icon (emoji) */
  icon?: string;
  /** Display order in drawer */
  order: number;
  /** Whether this is a default/system group */
  isDefault: boolean;
}

/**
 * Input for creating a new group
 */
export interface CreateGroupInput {
  name: string;
  color: string;
  icon?: string;
}

/**
 * Input for updating a group
 */
export interface UpdateGroupInput {
  id: string;
  name?: string;
  color?: string;
  icon?: string;
}

/**
 * Default category types provided out of the box
 */
export type DefaultCategoryType =
  | 'general'
  | 'appointments'
  | 'birthdays'
  | 'reminders'
  | 'meetings'
  | 'personal';

/**
 * Input for creating a new note (excludes auto-generated fields)
 */
export interface CreateNoteInput {
  title: string;
  content: string;
  categoryId: string;
  groupId?: string | null;
  tags?: string[];
  reminder?: Omit<NoteReminder, 'id' | 'notificationId'>;
  isPinned?: boolean;
}

/**
 * Input for updating an existing note
 */
export interface UpdateNoteInput {
  id: string;
  title?: string;
  content?: string;
  categoryId?: string;
  groupId?: string | null;
  tags?: string[];
  reminder?: Omit<NoteReminder, 'id' | 'notificationId'> | null;
  isPinned?: boolean;
  isArchived?: boolean;
  isCompleted?: boolean;
}

/**
 * Filter options for querying notes
 */
export interface NoteFilters {
  categoryId?: string;
  groupId?: string | null;
  tags?: string[];
  searchQuery?: string;
  isPinned?: boolean;
  isArchived?: boolean;
  isCompleted?: boolean;
  hasReminder?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

/**
 * Sort options for notes list
 */
export interface NoteSortOptions {
  field: 'createdAt' | 'updatedAt' | 'title';
  direction: 'asc' | 'desc';
}
