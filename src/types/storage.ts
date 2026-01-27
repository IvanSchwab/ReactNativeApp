/**
 * Storage abstraction types
 * Designed to allow swapping storage backends (AsyncStorage → SQLite → Cloud)
 */

/**
 * Generic storage provider interface
 * Implementations can wrap AsyncStorage, SQLite, or cloud APIs
 */
export interface StorageProvider {
    /**
     * Retrieve a value by key
     * @returns The parsed value or null if not found
     */
    get<T>(key: string): Promise<T | null>;

    /**
     * Store a value with associated key
     * @param key Storage key
     * @param value Value to store (will be serialized)
     */
    set<T>(key: string, value: T): Promise<void>;

    /**
     * Remove a specific key
     */
    remove(key: string): Promise<void>;

    /**
     * Clear all data managed by this provider
     */
    clear(): Promise<void>;

    /**
     * Get all keys managed by this provider
     */
    getAllKeys(): Promise<string[]>;

    /**
     * Batch get multiple values
     */
    multiGet<T>(keys: string[]): Promise<Map<string, T | null>>;

    /**
     * Batch set multiple values
     */
    multiSet<T>(entries: Array<[string, T]>): Promise<void>;
}

/**
 * Sync status for future cloud sync support
 */
export type SyncStatus = 'synced' | 'pending' | 'conflict' | 'error';

/**
 * Metadata for syncable data items
 * Used when cloud sync is implemented
 */
export interface SyncableData {
    /** When data was last synced with server */
    lastSyncedAt?: Date;
    /** Current sync status */
    syncStatus: SyncStatus;
    /** Local version number (incremented on each edit) */
    localVersion: number;
    /** Server version number (from last sync) */
    remoteVersion?: number;
    /** Device ID that made the last change */
    lastModifiedBy?: string;
}

/**
 * Wrapper for data that needs sync support
 */
export interface SyncableNote {
    data: import('./note').Note;
    sync: SyncableData;
}

/**
 * Storage keys used in the app
 */
export const STORAGE_KEYS = {
    NOTES: 'notes',
    CATEGORIES: 'categories',
    GROUPS: 'groups',
    SETTINGS: 'settings',
    LAST_SYNC: 'lastSync',
    DEVICE_ID: 'deviceId',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * Result type for storage operations
 */
export interface StorageResult<T> {
    success: boolean;
    data?: T;
    error?: string;
}
