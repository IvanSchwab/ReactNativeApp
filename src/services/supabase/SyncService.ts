/**
 * Sync Service
 *
 * Manages offline support and data synchronization.
 * - Queues operations when offline
 * - Syncs queued operations when connection returns
 * - Provides connection status
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { supabase, isSupabaseAvailable } from './supabaseClient';
import { SUPABASE_DEBUG } from '../../config/supabase';

// Storage keys
const SYNC_QUEUE_KEY = '@QuickNotes:sync_queue';
const LAST_SYNC_KEY = '@QuickNotes:last_sync';

// Operation types
export type SyncOperationType = 'INSERT' | 'UPDATE' | 'DELETE';
export type SyncEntityType = 'notes' | 'groups' | 'categories';

export interface SyncOperation {
    id: string;
    type: SyncOperationType;
    entity: SyncEntityType;
    data: Record<string, unknown>;
    timestamp: number;
    retryCount: number;
}

export interface SyncState {
    isOnline: boolean;
    isSyncing: boolean;
    pendingOperations: number;
    lastSyncAt: Date | null;
    error: string | null;
}

type SyncStateListener = (state: SyncState) => void;

class SyncService {
    private queue: SyncOperation[] = [];
    private isOnline: boolean = true;
    private isSyncing: boolean = false;
    private lastSyncAt: Date | null = null;
    private error: string | null = null;
    private listeners: Set<SyncStateListener> = new Set();
    private unsubscribeNetInfo: (() => void) | null = null;

    constructor() {
        this.initialize();
    }

    /**
     * Initialize the sync service
     */
    private async initialize(): Promise<void> {
        // Load persisted queue
        await this.loadQueue();

        // Load last sync time
        await this.loadLastSyncTime();

        // Setup network listener
        this.setupNetworkListener();
    }

    /**
     * Setup network state listener
     */
    private setupNetworkListener(): void {
        this.unsubscribeNetInfo = NetInfo.addEventListener((state: NetInfoState) => {
            const wasOffline = !this.isOnline;
            this.isOnline = state.isConnected ?? false;

            if (SUPABASE_DEBUG) {
                console.log('[Sync] Network state changed:', this.isOnline ? 'online' : 'offline');
            }

            this.notifyListeners();

            // If we just came online and have pending operations, sync them
            if (wasOffline && this.isOnline && this.queue.length > 0) {
                this.processQueue();
            }
        });
    }

    /**
     * Load queue from persistent storage
     */
    private async loadQueue(): Promise<void> {
        try {
            const data = await AsyncStorage.getItem(SYNC_QUEUE_KEY);
            if (data) {
                this.queue = JSON.parse(data);
                if (SUPABASE_DEBUG) {
                    console.log('[Sync] Loaded queue with', this.queue.length, 'operations');
                }
            }
        } catch (error) {
            console.error('[Sync] Failed to load queue:', error);
        }
    }

    /**
     * Save queue to persistent storage
     */
    private async saveQueue(): Promise<void> {
        try {
            await AsyncStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(this.queue));
        } catch (error) {
            console.error('[Sync] Failed to save queue:', error);
        }
    }

    /**
     * Load last sync time
     */
    private async loadLastSyncTime(): Promise<void> {
        try {
            const data = await AsyncStorage.getItem(LAST_SYNC_KEY);
            if (data) {
                this.lastSyncAt = new Date(data);
            }
        } catch (error) {
            console.error('[Sync] Failed to load last sync time:', error);
        }
    }

    /**
     * Save last sync time
     */
    private async saveLastSyncTime(): Promise<void> {
        try {
            this.lastSyncAt = new Date();
            await AsyncStorage.setItem(LAST_SYNC_KEY, this.lastSyncAt.toISOString());
        } catch (error) {
            console.error('[Sync] Failed to save last sync time:', error);
        }
    }

    /**
     * Add operation to sync queue
     */
    async queueOperation(
        type: SyncOperationType,
        entity: SyncEntityType,
        data: Record<string, unknown>
    ): Promise<void> {
        const operation: SyncOperation = {
            id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type,
            entity,
            data,
            timestamp: Date.now(),
            retryCount: 0,
        };

        this.queue.push(operation);
        await this.saveQueue();
        this.notifyListeners();

        if (SUPABASE_DEBUG) {
            console.log('[Sync] Queued operation:', type, entity, operation.id);
        }

        // If online, process immediately
        if (this.isOnline) {
            this.processQueue();
        }
    }

    /**
     * Process the sync queue
     */
    async processQueue(): Promise<void> {
        if (!isSupabaseAvailable() || !supabase) {
            return;
        }

        if (this.isSyncing || !this.isOnline || this.queue.length === 0) {
            return;
        }

        this.isSyncing = true;
        this.error = null;
        this.notifyListeners();

        if (SUPABASE_DEBUG) {
            console.log('[Sync] Processing queue with', this.queue.length, 'operations');
        }

        const failedOperations: SyncOperation[] = [];

        for (const operation of [...this.queue]) {
            try {
                await this.executeOperation(operation);

                // Remove successful operation from queue
                this.queue = this.queue.filter(op => op.id !== operation.id);
                await this.saveQueue();

                if (SUPABASE_DEBUG) {
                    console.log('[Sync] Completed operation:', operation.id);
                }
            } catch (error) {
                console.error('[Sync] Operation failed:', operation.id, error);

                operation.retryCount++;

                // Keep operation in queue if retries haven't exceeded limit
                if (operation.retryCount < 5) {
                    failedOperations.push(operation);
                } else {
                    console.error('[Sync] Operation exceeded retry limit, dropping:', operation.id);
                }
            }
        }

        // Update queue with failed operations
        this.queue = failedOperations;
        await this.saveQueue();

        this.isSyncing = false;
        await this.saveLastSyncTime();
        this.notifyListeners();
    }

    /**
     * Execute a single sync operation
     */
    private async executeOperation(operation: SyncOperation): Promise<void> {
        if (!supabase) {
            throw new Error('Supabase not available');
        }

        const { type, entity, data } = operation;

        switch (type) {
            case 'INSERT': {
                const { error } = await supabase.from(entity).insert(data);
                if (error) throw error;
                break;
            }
            case 'UPDATE': {
                const { id, ...updateData } = data;
                const { error } = await supabase
                    .from(entity)
                    .update(updateData)
                    .eq('id', id as string);
                if (error) throw error;
                break;
            }
            case 'DELETE': {
                const { error } = await supabase
                    .from(entity)
                    .delete()
                    .eq('id', data.id as string);
                if (error) throw error;
                break;
            }
        }
    }

    /**
     * Get current sync state
     */
    getState(): SyncState {
        return {
            isOnline: this.isOnline,
            isSyncing: this.isSyncing,
            pendingOperations: this.queue.length,
            lastSyncAt: this.lastSyncAt,
            error: this.error,
        };
    }

    /**
     * Check if online
     */
    getIsOnline(): boolean {
        return this.isOnline;
    }

    /**
     * Check if there are pending operations
     */
    hasPendingOperations(): boolean {
        return this.queue.length > 0;
    }

    /**
     * Get pending operation count
     */
    getPendingCount(): number {
        return this.queue.length;
    }

    /**
     * Subscribe to sync state changes
     */
    subscribe(listener: SyncStateListener): () => void {
        this.listeners.add(listener);

        // Immediately call with current state
        listener(this.getState());

        // Return unsubscribe function
        return () => {
            this.listeners.delete(listener);
        };
    }

    /**
     * Notify all listeners of state change
     */
    private notifyListeners(): void {
        const state = this.getState();
        for (const listener of this.listeners) {
            listener(state);
        }
    }

    /**
     * Force a sync attempt
     */
    async forceSync(): Promise<{ success: boolean; error?: string }> {
        if (!this.isOnline) {
            return { success: false, error: 'No network connection' };
        }

        try {
            await this.processQueue();
            return { success: true };
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            this.error = errorMessage;
            this.notifyListeners();
            return { success: false, error: errorMessage };
        }
    }

    /**
     * Clear all pending operations (use with caution)
     */
    async clearQueue(): Promise<void> {
        this.queue = [];
        await this.saveQueue();
        this.notifyListeners();

        if (SUPABASE_DEBUG) {
            console.log('[Sync] Queue cleared');
        }
    }

    /**
     * Cleanup resources
     */
    destroy(): void {
        if (this.unsubscribeNetInfo) {
            this.unsubscribeNetInfo();
        }
        this.listeners.clear();
    }
}

// Export singleton instance
export const syncService = new SyncService();
