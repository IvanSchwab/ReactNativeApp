/**
 * Central export barrel for all type definitions
 */

// Note-related types
export type {
    Note,
    NoteReminder,
    Category,
    Group,
    DefaultCategoryType,
    RecurringPattern,
    CreateNoteInput,
    UpdateNoteInput,
    CreateGroupInput,
    UpdateGroupInput,
    NoteFilters,
    NoteSortOptions,
} from './note';

// Storage types
export type {
    StorageProvider,
    SyncStatus,
    SyncableData,
    SyncableNote,
    StorageKey,
    StorageResult,
} from './storage';

export { STORAGE_KEYS } from './storage';

// Navigation types
export type {
    RootStackParamList,
    HomeScreenProps,
    NoteEditorScreenProps,
    CategoryListScreenProps,
    SettingsScreenProps,
    NoteDetailScreenProps,
    SearchScreenProps,
    AppScreenProps,
} from './navigation';
