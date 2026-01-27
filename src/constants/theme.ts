/**
 * Design System Theme
 * Professional design tokens for a polished UI
 * Inspired by Apple Notes, Google Keep, and Notion
 */

import { Platform } from 'react-native';

/**
 * Dark mode color palette
 * More sophisticated colors with better contrast
 */
export const darkColors = {
    // Primary brand colors - refined indigo
    primary: '#6366f1',
    primaryLight: '#818cf8',
    primaryDark: '#4f46e5',

    // Background colors - deeper, more elegant
    background: '#0c0c1d',
    surface: '#161627',
    surfaceLight: '#1e1e32',
    surfaceElevated: '#26263d',

    // Text colors - improved contrast
    text: '#f8fafc',
    textSecondary: '#94a3b8',
    textTertiary: '#64748b',
    textInverse: '#0f172a',

    // Semantic colors - more vibrant
    success: '#22c55e',
    successLight: '#4ade80',
    warning: '#f59e0b',
    warningLight: '#fbbf24',
    error: '#ef4444',
    errorLight: '#f87171',
    info: '#0ea5e9',
    infoLight: '#38bdf8',

    // Category colors (refined)
    categories: {
        general: '#6366f1',
        appointments: '#8b5cf6',
        birthdays: '#ec4899',
        reminders: '#f59e0b',
        meetings: '#0ea5e9',
        personal: '#22c55e',
    },

    // Pastel colors for sticky notes - more elegant, less saturated
    pastel: {
        general: '#c7d2fe',
        appointments: '#ddd6fe',
        birthdays: '#fbcfe8',
        reminders: '#fef3c7',
        meetings: '#bae6fd',
        personal: '#bbf7d0',
    },

    // Text colors for pastel backgrounds - better contrast
    pastelText: {
        general: '#3730a3',
        appointments: '#5b21b6',
        birthdays: '#9d174d',
        reminders: '#92400e',
        meetings: '#0c4a6e',
        personal: '#166534',
    },

    // Utility colors
    border: '#2d2d44',
    borderLight: '#3d3d5c',
    overlay: 'rgba(0, 0, 0, 0.6)',
    overlayLight: 'rgba(0, 0, 0, 0.3)',
    transparent: 'transparent',

    // Card specific
    cardBorder: 'rgba(255, 255, 255, 0.06)',
    cardShadow: 'rgba(0, 0, 0, 0.4)',
} as const;

/**
 * Light mode color palette
 * Clean, professional appearance
 */
export const lightColors = {
    // Primary brand colors
    primary: '#6366f1',
    primaryLight: '#818cf8',
    primaryDark: '#4f46e5',

    // Background colors - warm, clean white
    background: '#f8fafc',
    surface: '#ffffff',
    surfaceLight: '#f1f5f9',
    surfaceElevated: '#ffffff',

    // Text colors - softer black for better readability
    text: '#0f172a',
    textSecondary: '#475569',
    textTertiary: '#94a3b8',
    textInverse: '#f8fafc',

    // Semantic colors
    success: '#22c55e',
    successLight: '#4ade80',
    warning: '#f59e0b',
    warningLight: '#fbbf24',
    error: '#ef4444',
    errorLight: '#f87171',
    info: '#0ea5e9',
    infoLight: '#38bdf8',

    // Category colors
    categories: {
        general: '#6366f1',
        appointments: '#8b5cf6',
        birthdays: '#ec4899',
        reminders: '#f59e0b',
        meetings: '#0ea5e9',
        personal: '#22c55e',
    },

    // Pastel colors for sticky notes - more elegant
    pastel: {
        general: '#e0e7ff',
        appointments: '#ede9fe',
        birthdays: '#fce7f3',
        reminders: '#fef9c3',
        meetings: '#e0f2fe',
        personal: '#dcfce7',
    },

    // Text colors for pastel backgrounds
    pastelText: {
        general: '#3730a3',
        appointments: '#5b21b6',
        birthdays: '#9d174d',
        reminders: '#92400e',
        meetings: '#0c4a6e',
        personal: '#166534',
    },

    // Utility colors
    border: '#e2e8f0',
    borderLight: '#f1f5f9',
    overlay: 'rgba(0, 0, 0, 0.4)',
    overlayLight: 'rgba(0, 0, 0, 0.1)',
    transparent: 'transparent',

    // Card specific
    cardBorder: 'rgba(0, 0, 0, 0.06)',
    cardShadow: 'rgba(0, 0, 0, 0.08)',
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
 * Based on 4px base unit - more generous for breathing room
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
 * Border radius values - slightly larger for modern feel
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
    /** 20px - Extra large rounding */
    xl: 20,
    /** 24px - Very large rounding */
    xxl: 24,
    /** 9999px - Pill shape */
    full: 9999,
} as const;

/**
 * Typography definitions
 * Using system fonts with proper weights for professional appearance
 */
export const typography = {
    // Font families - system fonts for native feel
    fontFamily: {
        regular: Platform.select({
            ios: 'System',
            android: 'Roboto',
            default: 'System',
        }),
        medium: Platform.select({
            ios: 'System',
            android: 'Roboto',
            default: 'System',
        }),
        semibold: Platform.select({
            ios: 'System',
            android: 'Roboto',
            default: 'System',
        }),
        bold: Platform.select({
            ios: 'System',
            android: 'Roboto',
            default: 'System',
        }),
        monospace: Platform.select({
            ios: 'Menlo',
            android: 'monospace',
            default: 'monospace',
        }),
    },

    // Font sizes - comfortable reading sizes
    fontSize: {
        /** 10px - Tiny labels */
        xxs: 10,
        /** 12px - Small labels, badges */
        xs: 12,
        /** 13px - Caption text */
        caption: 13,
        /** 14px - Secondary text */
        sm: 14,
        /** 15px - Body small */
        body: 15,
        /** 16px - Base body text */
        md: 16,
        /** 17px - Large body */
        lg: 17,
        /** 18px - Subheading */
        xl: 18,
        /** 20px - Small title */
        xxl: 20,
        /** 22px - Section title */
        xxxl: 22,
        /** 28px - Screen title */
        title: 28,
        /** 34px - Large display */
        display: 34,
    },

    // Line heights - more generous for readability
    lineHeight: {
        /** Tight - for headings */
        tight: 1.2,
        /** Snug - for subheadings */
        snug: 1.35,
        /** Normal - for body text */
        normal: 1.5,
        /** Relaxed - for comfortable reading */
        relaxed: 1.65,
        /** Loose - for spaced content */
        loose: 1.8,
    },

    // Font weights
    fontWeight: {
        regular: '400' as const,
        medium: '500' as const,
        semibold: '600' as const,
        bold: '700' as const,
    },

    // Letter spacing
    letterSpacing: {
        tight: -0.5,
        normal: 0,
        wide: 0.5,
        wider: 1,
    },
} as const;

/**
 * Shadow definitions - more subtle and realistic
 * Different values for iOS and Android for native feel
 */
export const shadows = {
    /** Subtle elevation for cards */
    sm: Platform.select({
        ios: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.08,
            shadowRadius: 2,
        },
        android: {
            elevation: 2,
        },
        default: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.08,
            shadowRadius: 2,
            elevation: 2,
        },
    }),
    /** Medium elevation for floating elements */
    md: Platform.select({
        ios: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.12,
            shadowRadius: 6,
        },
        android: {
            elevation: 4,
        },
        default: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.12,
            shadowRadius: 6,
            elevation: 4,
        },
    }),
    /** Large elevation for modals, popovers */
    lg: Platform.select({
        ios: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
        },
        android: {
            elevation: 8,
        },
        default: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.15,
            shadowRadius: 12,
            elevation: 8,
        },
    }),
    /** Extra large for bottom sheets, action bars */
    xl: Platform.select({
        ios: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.12,
            shadowRadius: 16,
        },
        android: {
            elevation: 16,
        },
        default: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.12,
            shadowRadius: 16,
            elevation: 16,
        },
    }),
    /** Card shadow - optimized for note cards */
    card: Platform.select({
        ios: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.06,
            shadowRadius: 8,
        },
        android: {
            elevation: 3,
        },
        default: {
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.06,
            shadowRadius: 8,
            elevation: 3,
        },
    }),
} as const;

/**
 * Animation durations (in ms) - snappy but smooth
 */
export const animation = {
    /** 100ms - Micro interactions */
    instant: 100,
    /** 150ms - Button presses, toggles */
    fast: 150,
    /** 200ms - Standard transitions */
    normal: 200,
    /** 300ms - Modal/sheet transitions */
    moderate: 300,
    /** 400ms - Complex animations */
    slow: 400,
} as const;

/**
 * Spring animation configs for React Native Animated
 */
export const springConfig = {
    /** Snappy - for button presses */
    snappy: {
        friction: 8,
        tension: 100,
    },
    /** Bouncy - for playful animations */
    bouncy: {
        friction: 6,
        tension: 80,
    },
    /** Gentle - for subtle movements */
    gentle: {
        friction: 10,
        tension: 60,
    },
    /** Stiff - for quick snaps */
    stiff: {
        friction: 12,
        tension: 120,
    },
} as const;

/**
 * Z-index scale
 */
export const zIndex = {
    base: 0,
    dropdown: 10,
    sticky: 20,
    fixed: 30,
    modalBackdrop: 40,
    modal: 50,
    popover: 60,
    tooltip: 70,
    toast: 80,
} as const;

/**
 * Icon sizes for consistent icon usage
 */
export const iconSize = {
    /** 12px - Tiny inline icons */
    xs: 12,
    /** 16px - Small icons, badges */
    sm: 16,
    /** 20px - Standard inline icons */
    md: 20,
    /** 24px - Default icon size */
    lg: 24,
    /** 28px - Prominent icons */
    xl: 28,
    /** 32px - Large feature icons */
    xxl: 32,
    /** 48px - Hero/empty state icons */
    huge: 48,
} as const;

/**
 * Hit slop for better touch targets
 */
export const hitSlop = {
    sm: { top: 8, bottom: 8, left: 8, right: 8 },
    md: { top: 12, bottom: 12, left: 12, right: 12 },
    lg: { top: 16, bottom: 16, left: 16, right: 16 },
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
    springConfig,
    zIndex,
    iconSize,
    hitSlop,
} as const;

export type Theme = typeof theme;
export type Colors = typeof colors;
export type Spacing = keyof typeof spacing;
export type BorderRadius = keyof typeof borderRadius;
