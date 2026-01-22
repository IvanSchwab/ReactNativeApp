/**
 * I18n Context
 * Provides global internationalization with English/Spanish support
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { translations, Language, TranslationKeys } from '../i18n';

const LANGUAGE_STORAGE_KEY = '@quicknotes_language';

interface I18nContextValue {
    /** Current language code */
    language: Language;
    /** Set the current language */
    setLanguage: (lang: Language) => void;
    /** Translation function */
    t: (key: string, params?: Record<string, string>) => string;
    /** Whether language is still loading from storage */
    isLoading: boolean;
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

interface I18nProviderProps {
    children: ReactNode;
}

/**
 * Get nested value from object using dot notation
 */
function getNestedValue(obj: Record<string, unknown>, path: string): string | undefined {
    const keys = path.split('.');
    let current: unknown = obj;

    for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
            current = (current as Record<string, unknown>)[key];
        } else {
            return undefined;
        }
    }

    return typeof current === 'string' ? current : undefined;
}

export function I18nProvider({ children }: I18nProviderProps) {
    const [language, setLanguageState] = useState<Language>('en');
    const [isLoading, setIsLoading] = useState(true);

    // Load saved language preference
    useEffect(() => {
        const loadLanguage = async () => {
            try {
                const savedLanguage = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
                if (savedLanguage === 'en' || savedLanguage === 'es') {
                    setLanguageState(savedLanguage);
                }
            } catch (error) {
                console.error('Failed to load language preference:', error);
            } finally {
                setIsLoading(false);
            }
        };
        loadLanguage();
    }, []);

    // Save language preference
    const saveLanguage = useCallback(async (lang: Language) => {
        try {
            await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
        } catch (error) {
            console.error('Failed to save language preference:', error);
        }
    }, []);

    const setLanguage = useCallback((lang: Language) => {
        setLanguageState(lang);
        saveLanguage(lang);
    }, [saveLanguage]);

    /**
     * Translation function
     * Supports dot notation for nested keys (e.g., "home.title")
     * Supports parameter substitution with {param} syntax
     */
    const t = useCallback((key: string, params?: Record<string, string>): string => {
        const translationData = translations[language] as unknown as Record<string, unknown>;
        let value = getNestedValue(translationData, key);

        if (value === undefined) {
            // Fallback to English if key not found
            const enData = translations.en as unknown as Record<string, unknown>;
            value = getNestedValue(enData, key);
        }

        if (value === undefined) {
            // Return key if translation not found
            console.warn(`Translation not found for key: ${key}`);
            return key;
        }

        // Replace parameters
        if (params) {
            Object.entries(params).forEach(([param, replacement]) => {
                value = value!.replace(`{${param}}`, replacement);
            });
        }

        return value;
    }, [language]);

    const value: I18nContextValue = {
        language,
        setLanguage,
        t,
        isLoading,
    };

    return (
        <I18nContext.Provider value={value}>
            {children}
        </I18nContext.Provider>
    );
}

/**
 * Hook to access i18n context
 */
export function useI18n(): I18nContextValue {
    const context = useContext(I18nContext);
    if (context === undefined) {
        throw new Error('useI18n must be used within an I18nProvider');
    }
    return context;
}
