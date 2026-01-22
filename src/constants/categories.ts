/**
 * Default categories for the Notes app
 * These are created on first app launch
 */

import { Category, DefaultCategoryType } from '../types/note';
import { colors } from './theme';

/**
 * Icon names - using simple emoji as placeholder
 * In production, these would reference an icon library like @expo/vector-icons
 */
const CATEGORY_ICONS: Record<DefaultCategoryType, string> = {
    general: '📝',
    appointments: '📅',
    birthdays: '🎂',
    reminders: '⏰',
    meetings: '👥',
    personal: '🔒',
};

/**
 * Default categories provided out of the box
 */
export const DEFAULT_CATEGORIES: Category[] = [
    {
        id: 'cat_general',
        name: 'General',
        color: colors.categories.general,
        icon: CATEGORY_ICONS.general,
        order: 0,
        isDefault: true,
    },
    {
        id: 'cat_appointments',
        name: 'Appointments',
        color: colors.categories.appointments,
        icon: CATEGORY_ICONS.appointments,
        order: 1,
        isDefault: true,
    },
    {
        id: 'cat_birthdays',
        name: 'Birthdays',
        color: colors.categories.birthdays,
        icon: CATEGORY_ICONS.birthdays,
        order: 2,
        isDefault: true,
    },
    {
        id: 'cat_reminders',
        name: 'Reminders',
        color: colors.categories.reminders,
        icon: CATEGORY_ICONS.reminders,
        order: 3,
        isDefault: true,
    },
    {
        id: 'cat_meetings',
        name: 'Meetings',
        color: colors.categories.meetings,
        icon: CATEGORY_ICONS.meetings,
        order: 4,
        isDefault: true,
    },
    {
        id: 'cat_personal',
        name: 'Personal',
        color: colors.categories.personal,
        icon: CATEGORY_ICONS.personal,
        order: 5,
        isDefault: true,
    },
];

/**
 * Get default category (General)
 */
export const getDefaultCategory = (): Category => {
    return DEFAULT_CATEGORIES[0];
};

/**
 * Get category by ID
 */
export const getCategoryById = (
    id: string,
    categories: Category[] = DEFAULT_CATEGORIES
): Category | undefined => {
    return categories.find((cat) => cat.id === id);
};

/**
 * Get category color by ID (with fallback)
 */
export const getCategoryColor = (
    categoryId: string,
    categories: Category[] = DEFAULT_CATEGORIES
): string => {
    const category = getCategoryById(categoryId, categories);
    return category?.color ?? colors.categories.general;
};

/**
 * Available colors for custom categories
 */
export const AVAILABLE_CATEGORY_COLORS = [
    '#6366f1', // Indigo
    '#8b5cf6', // Purple
    '#ec4899', // Pink
    '#f59e0b', // Amber
    '#06b6d4', // Cyan
    '#10b981', // Emerald
    '#ef4444', // Red
    '#f97316', // Orange
    '#84cc16', // Lime
    '#14b8a6', // Teal
    '#3b82f6', // Blue
    '#a855f7', // Violet
] as const;

/**
 * Available icons for custom categories (emoji for now)
 */
export const AVAILABLE_CATEGORY_ICONS = [
    '📝', '📅', '🎂', '⏰', '👥', '🔒',
    '💼', '🏠', '🎯', '💡', '📌', '⭐',
    '🔔', '📞', '✈️', '🎉', '💰', '🏥',
    '📚', '🎵', '🍔', '🏋️', '🛒', '❤️',
] as const;
