/**
 * Theme Context
 * Provides global theme state management with dark/light mode support
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_STORAGE_KEY = '@quicknotes_theme';

export type ThemeMode = 'dark' | 'light';

interface ThemeContextValue {
    /** Current theme mode */
    mode: ThemeMode;
    /** Whether current theme is dark mode */
    isDark: boolean;
    /** Toggle between dark and light mode */
    toggleTheme: () => void;
    /** Set specific theme mode */
    setTheme: (mode: ThemeMode) => void;
    /** Whether theme is still loading from storage */
    isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface ThemeProviderProps {
    children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
    const [mode, setMode] = useState<ThemeMode>('dark');
    const [isLoading, setIsLoading] = useState(true);

    // Load saved theme preference
    useEffect(() => {
        const loadTheme = async () => {
            try {
                const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
                if (savedTheme === 'light' || savedTheme === 'dark') {
                    setMode(savedTheme);
                }
            } catch (error) {
                console.error('Failed to load theme preference:', error);
            } finally {
                setIsLoading(false);
            }
        };
        loadTheme();
    }, []);

    // Save theme preference
    const saveTheme = useCallback(async (newMode: ThemeMode) => {
        try {
            await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode);
        } catch (error) {
            console.error('Failed to save theme preference:', error);
        }
    }, []);

    const setTheme = useCallback((newMode: ThemeMode) => {
        setMode(newMode);
        saveTheme(newMode);
    }, [saveTheme]);

    const toggleTheme = useCallback(() => {
        setTheme(mode === 'dark' ? 'light' : 'dark');
    }, [mode, setTheme]);

    const value: ThemeContextValue = {
        mode,
        isDark: mode === 'dark',
        toggleTheme,
        setTheme,
        isLoading,
    };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

/**
 * Hook to access theme context
 */
export function useTheme(): ThemeContextValue {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
