/**
 * Database Types for Supabase
 *
 * These types are generated based on the database schema.
 * They provide type safety for Supabase queries.
 *
 * To regenerate these types, use the Supabase CLI:
 * npx supabase gen types typescript --project-id your-project-id > src/services/supabase/database.types.ts
 */

export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[];

export interface Database {
    public: {
        Tables: {
            notes: {
                Row: {
                    id: string;
                    title: string;
                    content: string;
                    category_id: string;
                    tags: string[];
                    created_at: string;
                    updated_at: string;
                    is_pinned: boolean;
                    is_archived: boolean;
                    is_completed: boolean;
                    group_id: string | null;
                    user_id: string;
                    reminder: NoteReminderJson | null;
                };
                Insert: {
                    id?: string;
                    title?: string;
                    content?: string;
                    category_id?: string;
                    tags?: string[];
                    created_at?: string;
                    updated_at?: string;
                    is_pinned?: boolean;
                    is_archived?: boolean;
                    is_completed?: boolean;
                    group_id?: string | null;
                    user_id: string;
                    reminder?: NoteReminderJson | null;
                };
                Update: {
                    id?: string;
                    title?: string;
                    content?: string;
                    category_id?: string;
                    tags?: string[];
                    created_at?: string;
                    updated_at?: string;
                    is_pinned?: boolean;
                    is_archived?: boolean;
                    is_completed?: boolean;
                    group_id?: string | null;
                    user_id?: string;
                    reminder?: NoteReminderJson | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'notes_group_id_fkey';
                        columns: ['group_id'];
                        isOneToOne: false;
                        referencedRelation: 'groups';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'notes_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    }
                ];
            };
            categories: {
                Row: {
                    id: string;
                    name: string;
                    color: string;
                    icon: string;
                    order: number;
                    is_default: boolean;
                    user_id: string | null;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id: string;
                    name: string;
                    color?: string;
                    icon?: string;
                    order?: number;
                    is_default?: boolean;
                    user_id?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                    color?: string;
                    icon?: string;
                    order?: number;
                    is_default?: boolean;
                    user_id?: string | null;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'categories_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    }
                ];
            };
            groups: {
                Row: {
                    id: string;
                    name: string;
                    color: string;
                    icon: string | null;
                    order: number;
                    is_default: boolean;
                    user_id: string;
                    created_at: string;
                    updated_at: string;
                };
                Insert: {
                    id?: string;
                    name: string;
                    color?: string;
                    icon?: string | null;
                    order?: number;
                    is_default?: boolean;
                    user_id: string;
                    created_at?: string;
                    updated_at?: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                    color?: string;
                    icon?: string | null;
                    order?: number;
                    is_default?: boolean;
                    user_id?: string;
                    created_at?: string;
                    updated_at?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'groups_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    }
                ];
            };
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            [_ in never]: never;
        };
        Enums: {
            [_ in never]: never;
        };
    };
}

/**
 * JSON structure for note reminders stored in the database
 */
export interface NoteReminderJson {
    id: string;
    scheduledAt: string;
    notificationId?: string;
    isRecurring: boolean;
    recurringPattern?: 'daily' | 'weekly' | 'monthly' | 'yearly';
}

/**
 * Helper types for working with table rows
 */
export type NoteRow = Database['public']['Tables']['notes']['Row'];
export type NoteInsert = Database['public']['Tables']['notes']['Insert'];
export type NoteUpdate = Database['public']['Tables']['notes']['Update'];

export type CategoryRow = Database['public']['Tables']['categories']['Row'];
export type CategoryInsert = Database['public']['Tables']['categories']['Insert'];
export type CategoryUpdate = Database['public']['Tables']['categories']['Update'];

export type GroupRow = Database['public']['Tables']['groups']['Row'];
export type GroupInsert = Database['public']['Tables']['groups']['Insert'];
export type GroupUpdate = Database['public']['Tables']['groups']['Update'];
