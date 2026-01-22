/**
 * i18n barrel export
 */

import en from './en.json';
import es from './es.json';

export type Language = 'en' | 'es';

export type TranslationKeys = typeof en;

export const translations = {
    en,
    es,
} as const;

export { en, es };
