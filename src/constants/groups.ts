/**
 * Group-related constants
 * Colors and icons available for creating groups
 */

/**
 * Available colors for groups
 */
export const GROUP_COLORS = [
    '#6366f1', // Indigo (primary)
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
 * Available icons for groups (emoji)
 */
export const GROUP_ICONS = [
    '📁', '📂', '🗂️', '📋', '📌', '⭐',
    '💼', '🏠', '🎯', '💡', '🔔', '⏰',
    '📞', '✈️', '🎉', '💰', '🏥', '📚',
    '🎵', '🍔', '🏋️', '🛒', '❤️', '🔒',
] as const;

export type GroupColor = typeof GROUP_COLORS[number];
export type GroupIcon = typeof GROUP_ICONS[number];
