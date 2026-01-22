/**
 * Design System Theme
 * Central source of truth for all visual tokens
 */

/**
 * Dark mode color palette
 */
export const darkColors = {
    // Primary brand colors
    primary: '#6366f1',
    primaryLight: '#818cf8',
    primaryDark: '#4f46e5',

    // Background colors
    background: '#0f0f23',
    surface: '#1a1a2e',
    surfaceLight: '#25253a',
    surfaceElevated: '#2d2d44',

    // Text colors
    text: '#ffffff',
    textSecondary: '#a0a0b2',
    textTertiary: '#6b6b7d',
    textInverse: '#0f0f23',

    // Semantic colors
    success: '#10b981',
    successLight: '#34d399',
    warning: '#f59e0b',
    warningLight: '#fbbf24',
    error: '#ef4444',
    errorLight: '#f87171',
    info: '#06b6d4',
    infoLight: '#22d3ee',

    // Category colors (matching default categories)
    categories: {
        general: '#6366f1',
        appointments: '#8b5cf6',
        birthdays: '#ec4899',
        reminders: '#f59e0b',
        meetings: '#06b6d4',
        personal: '#10b981',
    },

    // Pastel colors for sticky notes (softer versions)
    pastel: {
        general: '#a5b4fc',
        appointments: '#c4b5fd',
        birthdays: '#f9a8d4',
        reminders: '#fde68a',
        meetings: '#a5f3fc',
        personal: '#a7f3d0',
    },

    // Text colors for pastel backgrounds (darker for contrast)
    pastelText: {
        general: '#3730a3',
        appointments: '#5b21b6',
        birthdays: '#9d174d',
        reminders: '#92400e',
        meetings: '#155e75',
        personal: '#065f46',
    },

    // Utility colors
    border: '#3d3d5c',
    borderLight: '#4a4a6a',
    overlay: 'rgba(0, 0, 0, 0.5)',
    transparent: 'transparent',
} as const;

/**
 * Light mode color palette
 */
export const lightColors = {
    // Primary brand colors
    primary: '#6366f1',
    primaryLight: '#818cf8',
    primaryDark: '#4f46e5',

    // Background colors
    background: '#f8f9fa',
    surface: '#ffffff',
    surfaceLight: '#f1f3f4',
    surfaceElevated: '#ffffff',

    // Text colors
    text: '#1a1a2e',
    textSecondary: '#5f6368',
    textTertiary: '#9aa0a6',
    textInverse: '#ffffff',

    // Semantic colors
    success: '#10b981',
    successLight: '#34d399',
    warning: '#f59e0b',
    warningLight: '#fbbf24',
    error: '#ef4444',
    errorLight: '#f87171',
    info: '#06b6d4',
    infoLight: '#22d3ee',

    // Category colors (matching default categories)
    categories: {
        general: '#6366f1',
        appointments: '#8b5cf6',
        birthdays: '#ec4899',
        reminders: '#f59e0b',
        meetings: '#06b6d4',
        personal: '#10b981',
    },

    // Pastel colors for sticky notes (softer versions)
    pastel: {
        general: '#a5b4fc',
        appointments: '#c4b5fd',
        birthdays: '#f9a8d4',
        reminders: '#fde68a',
        meetings: '#a5f3fc',
        personal: '#a7f3d0',
    },

    // Text colors for pastel backgrounds (darker for contrast)
    pastelText: {
        general: '#3730a3',
        appointments: '#5b21b6',
        birthdays: '#9d174d',
        reminders: '#92400e',
        meetings: '#155e75',
        personal: '#065f46',
    },

    // Utility colors
    border: '#e0e0e0',
    borderLight: '#eeeeee',
    overlay: 'rgba(0, 0, 0, 0.3)',
    transparent: 'transparent',
} as const;

/**
 * Get colors based on theme mode
 */
export function getColors(isDark: boolean) {
    return isDark ? darkColors : lightColors;
}

/**
 * Default colors export (dark mode for backwards compatibility)
 */
export const colors = darkColors;

/**
 * Spacing scale (in pixels)
 * Based on 4px base unit
 */
export const spacing = {
    /** 2px */
    xxs: 2,
    /** 4px */
    xs: 4,
    /** 8px */
    sm: 8,
    /** 12px */
    md: 12,
    /** 16px */
    lg: 16,
    /** 20px */
    xl: 20,
    /** 24px */
    xxl: 24,
    /** 32px */
    xxxl: 32,
    /** 40px */
    huge: 40,
    /** 48px */
    massive: 48,
} as const;

/**
 * Border radius values
 */
export const borderRadius = {
    /** 4px - Subtle rounding */
    xs: 4,
    /** 8px - Standard rounding */
    sm: 8,
    /** 12px - Medium rounding */
    md: 12,
    /** 16px - Large rounding */
    lg: 16,
    /** 24px - Extra large rounding */
    xl: 24,
    /** 9999px - Pill shape */
    full: 9999,
} as const;

/**
 * Typography definitions
 */
export const typography = {
    // Font families (using system fonts)
    fontFamily: {
        regular: undefined, // System default
        medium: undefined,
        bold: undefined,
        monospace: 'monospace',
    },

    // Font sizes
    fontSize: {
        /** 10px */
        xxs: 10,
        /** 12px */
        xs: 12,
        /** 14px */
        sm: 14,
        /** 16px - Base */
        md: 16,
        /** 18px */
        lg: 18,
        /** 20px */
        xl: 20,
        /** 24px */
        xxl: 24,
        /** 28px */
        xxxl: 28,
        /** 32px */
        title: 32,
        /** 40px */
        display: 40,
    },

    // Line heights
    lineHeight: {
        tight: 1.2,
        normal: 1.5,
        relaxed: 1.75,
    },

    // Font weights
    fontWeight: {
        regular: '400' as const,
        medium: '500' as const,
        semibold: '600' as const,
        bold: '700' as const,
    },
} as const;

/**
 * Shadow definitions for elevation
 */
export const shadows = {
    sm: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 2,
        elevation: 2,
    },
    md: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 4,
    },
    lg: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    xl: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
        elevation: 16,
    },
} as const;

/**
 * Animation durations (in ms)
 */
export const animation = {
    fast: 150,
    normal: 250,
    slow: 400,
} as const;

/**
 * Z-index scale
 */
export const zIndex = {
    base: 0,
    dropdown: 10,
    sticky: 20,
    fixed: 30,
    modal: 40,
    popover: 50,
    tooltip: 60,
    toast: 70,
} as const;

/**
 * Combined theme object
 */
export const theme = {
    colors,
    spacing,
    borderRadius,
    typography,
    shadows,
    animation,
    zIndex,
} as const;

export type Theme = typeof theme;
export type Colors = typeof colors;
export type Spacing = keyof typeof spacing;
export type BorderRadius = keyof typeof borderRadius;
