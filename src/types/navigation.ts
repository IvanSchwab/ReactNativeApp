/**
 * Navigation type definitions
 * Provides type-safe navigation throughout the app
 */

import type { NativeStackScreenProps } from '@react-navigation/native-stack';

/**
 * Root stack parameter list
 * Defines all screens and their expected params
 */
export type RootStackParamList = {
    /** Home screen - notes list */
    Home: undefined;

    /** Note editor screen */
    NoteEditor: {
        /** ID of note to edit (undefined for new note) */
        noteId?: string;
        /** Pre-selected category for new notes */
        categoryId?: string;
    };

    /** Category management screen */
    CategoryList: undefined;

    /** App settings screen */
    Settings: undefined;

    /** Note detail/preview screen */
    NoteDetail: {
        noteId: string;
    };

    /** Search screen */
    Search: {
        initialQuery?: string;
    };
};

/**
 * Screen prop types for each screen
 */
export type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
export type NoteEditorScreenProps = NativeStackScreenProps<RootStackParamList, 'NoteEditor'>;
export type CategoryListScreenProps = NativeStackScreenProps<RootStackParamList, 'CategoryList'>;
export type SettingsScreenProps = NativeStackScreenProps<RootStackParamList, 'Settings'>;
export type NoteDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'NoteDetail'>;
export type SearchScreenProps = NativeStackScreenProps<RootStackParamList, 'Search'>;

/**
 * Generic screen props type
 */
export type AppScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
    RootStackParamList,
    T
>;
