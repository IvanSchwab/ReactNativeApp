/**
 * AsyncStorage Provider
 * Implements StorageProvider interface using React Native AsyncStorage
 * Designed for easy replacement with SQLite or cloud storage in the future
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageProvider } from '../../types/storage';

/**
 * AsyncStorage implementation of StorageProvider
 * Provides type-safe, prefixed storage operations
 */
export class AsyncStorageProvider implements StorageProvider {
    private readonly prefix: string;

    /**
     * Create a new AsyncStorageProvider
     * @param prefix Key prefix to namespace storage (default: '@QuickNotes:')
     */
    constructor(prefix: string = '@QuickNotes:') {
        this.prefix = prefix;
    }

    /**
     * Get the full key with prefix
     */
    private getKey(key: string): string {
        return `${this.prefix}${key}`;
    }

    /**
     * Strip prefix from a key
     */
    private stripPrefix(prefixedKey: string): string {
        return prefixedKey.replace(this.prefix, '');
    }

    /**
     * Retrieve a value by key
     * Automatically parses JSON and handles Date objects
     */
    async get<T>(key: string): Promise<T | null> {
        try {
            const data = await AsyncStorage.getItem(this.getKey(key));
            if (data === null) {
                return null;
            }
            return this.deserialize<T>(data);
        } catch (error) {
            console.error(`[AsyncStorageProvider] Error getting key "${key}":`, error);
            throw error;
        }
    }

    /**
     * Store a value with associated key
     * Automatically serializes to JSON
     */
    async set<T>(key: string, value: T): Promise<void> {
        try {
            const serialized = this.serialize(value);
            await AsyncStorage.setItem(this.getKey(key), serialized);
        } catch (error) {
            console.error(`[AsyncStorageProvider] Error setting key "${key}":`, error);
            throw error;
        }
    }

    /**
     * Remove a specific key
     */
    async remove(key: string): Promise<void> {
        try {
            await AsyncStorage.removeItem(this.getKey(key));
        } catch (error) {
            console.error(`[AsyncStorageProvider] Error removing key "${key}":`, error);
            throw error;
        }
    }

    /**
     * Clear all data managed by this provider
     * Only removes keys with matching prefix
     */
    async clear(): Promise<void> {
        try {
            const allKeys = await AsyncStorage.getAllKeys();
            const appKeys = allKeys.filter((k) => k.startsWith(this.prefix));
            if (appKeys.length > 0) {
                await AsyncStorage.multiRemove(appKeys);
            }
        } catch (error) {
            console.error('[AsyncStorageProvider] Error clearing storage:', error);
            throw error;
        }
    }

    /**
     * Get all keys managed by this provider
     * Returns keys without the prefix
     */
    async getAllKeys(): Promise<string[]> {
        try {
            const allKeys = await AsyncStorage.getAllKeys();
            return allKeys
                .filter((k) => k.startsWith(this.prefix))
                .map((k) => this.stripPrefix(k));
        } catch (error) {
            console.error('[AsyncStorageProvider] Error getting all keys:', error);
            throw error;
        }
    }

    /**
     * Batch get multiple values
     * Returns a Map of key to value (or null if not found)
     */
    async multiGet<T>(keys: string[]): Promise<Map<string, T | null>> {
        try {
            const prefixedKeys = keys.map((k) => this.getKey(k));
            const results = await AsyncStorage.multiGet(prefixedKeys);

            const map = new Map<string, T | null>();
            results.forEach(([prefixedKey, value]) => {
                const key = this.stripPrefix(prefixedKey);
                map.set(key, value ? this.deserialize<T>(value) : null);
            });

            return map;
        } catch (error) {
            console.error('[AsyncStorageProvider] Error in multiGet:', error);
            throw error;
        }
    }

    /**
     * Batch set multiple values
     */
    async multiSet<T>(entries: Array<[string, T]>): Promise<void> {
        try {
            const prefixedEntries: Array<[string, string]> = entries.map(
                ([key, value]) => [this.getKey(key), this.serialize(value)]
            );
            await AsyncStorage.multiSet(prefixedEntries);
        } catch (error) {
            console.error('[AsyncStorageProvider] Error in multiSet:', error);
            throw error;
        }
    }

    /**
     * Serialize value to JSON string
     * Handles Date objects specially
     */
    private serialize<T>(value: T): string {
        return JSON.stringify(value, (_, val) => {
            if (val instanceof Date) {
                return { __type: 'Date', value: val.toISOString() };
            }
            return val;
        });
    }

    /**
     * Deserialize JSON string back to value
     * Restores Date objects
     */
    private deserialize<T>(data: string): T {
        return JSON.parse(data, (_, val) => {
            if (val && typeof val === 'object' && val.__type === 'Date') {
                return new Date(val.value);
            }
            return val;
        });
    }
}

/**
 * Default storage provider instance
 * Use this throughout the app for consistency
 */
export const storageProvider = new AsyncStorageProvider();
