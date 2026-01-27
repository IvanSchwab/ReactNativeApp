/**
 * Storage services barrel export
 */

// Legacy AsyncStorage services (kept for backwards compatibility)
export { AsyncStorageProvider, storageProvider } from './AsyncStorageProvider';
export { NoteStorageService, noteStorageService } from './NoteStorageService';

// Supabase-based services
export { SupabaseNoteService, supabaseNoteService } from './SupabaseNoteService';
export { SupabaseGroupService, supabaseGroupService } from './SupabaseGroupService';
export { SupabaseCategoryService, supabaseCategoryService } from './SupabaseCategoryService';

// Migration service
export { migrationService, MigrationStatus, MigrationProgress } from './MigrationService';

// Re-export the Supabase services as the default storage service
// This allows the app to use Supabase without changing import statements
export { supabaseNoteService as storageService } from './SupabaseNoteService';
