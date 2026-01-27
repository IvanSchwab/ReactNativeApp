/**
 * Date Utility Functions
 * Provides localized date formatting based on app language setting
 */

type SupportedLanguage = 'en' | 'es';

/**
 * Month abbreviations for Spanish
 */
const SPANISH_MONTHS: Record<number, string> = {
    0: 'Ene',
    1: 'Feb',
    2: 'Mar',
    3: 'Abr',
    4: 'May',
    5: 'Jun',
    6: 'Jul',
    7: 'Ago',
    8: 'Sep',
    9: 'Oct',
    10: 'Nov',
    11: 'Dic',
};

/**
 * Month abbreviations for English
 */
const ENGLISH_MONTHS: Record<number, string> = {
    0: 'Jan',
    1: 'Feb',
    2: 'Mar',
    3: 'Apr',
    4: 'May',
    5: 'Jun',
    6: 'Jul',
    7: 'Aug',
    8: 'Sep',
    9: 'Oct',
    10: 'Nov',
    11: 'Dec',
};

/**
 * Format a date for display in note cards
 * Shows month and day, with year if not current year
 *
 * @param date - The date to format
 * @param language - Language code ('en' or 'es')
 * @returns Formatted date string
 *
 * Examples:
 * - English: "Jan 22" or "Jan 22, 2023"
 * - Spanish: "22 Ene" or "22 Ene 2023"
 */
export function formatNoteDate(date: Date | string, language: SupportedLanguage = 'en'): string {
    const d = new Date(date);
    const now = new Date();
    const isCurrentYear = d.getFullYear() === now.getFullYear();

    const day = d.getDate();
    const month = language === 'es' ? SPANISH_MONTHS[d.getMonth()] : ENGLISH_MONTHS[d.getMonth()];
    const year = d.getFullYear();

    if (language === 'es') {
        // Spanish format: "22 Ene" or "22 Ene 2023"
        return isCurrentYear ? `${day} ${month}` : `${day} ${month} ${year}`;
    } else {
        // English format: "Jan 22" or "Jan 22, 2023"
        return isCurrentYear ? `${month} ${day}` : `${month} ${day}, ${year}`;
    }
}

/**
 * Format a date with full details for display in editor or details view
 *
 * @param date - The date to format
 * @param language - Language code ('en' or 'es')
 * @returns Formatted date string with time
 *
 * Examples:
 * - English: "Jan 22, 2024 at 3:45 PM"
 * - Spanish: "22 Ene 2024 a las 15:45"
 */
export function formatFullDate(date: Date | string, language: SupportedLanguage = 'en'): string {
    const d = new Date(date);

    const day = d.getDate();
    const month = language === 'es' ? SPANISH_MONTHS[d.getMonth()] : ENGLISH_MONTHS[d.getMonth()];
    const year = d.getFullYear();

    const hours = d.getHours();
    const minutes = d.getMinutes().toString().padStart(2, '0');

    if (language === 'es') {
        // Spanish: 24-hour format "22 Ene 2024 a las 15:45"
        return `${day} ${month} ${year} a las ${hours}:${minutes}`;
    } else {
        // English: 12-hour format "Jan 22, 2024 at 3:45 PM"
        const isPM = hours >= 12;
        const hour12 = hours % 12 || 12;
        const ampm = isPM ? 'PM' : 'AM';
        return `${month} ${day}, ${year} at ${hour12}:${minutes} ${ampm}`;
    }
}

/**
 * Format relative time (e.g., "2 hours ago", "Yesterday")
 *
 * @param date - The date to format
 * @param language - Language code ('en' or 'es')
 * @returns Relative time string
 */
export function formatRelativeTime(date: Date | string, language: SupportedLanguage = 'en'): string {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) {
        return language === 'es' ? 'Ahora' : 'Just now';
    } else if (diffMins < 60) {
        return language === 'es'
            ? `Hace ${diffMins} min`
            : `${diffMins} min ago`;
    } else if (diffHours < 24) {
        return language === 'es'
            ? `Hace ${diffHours}h`
            : `${diffHours}h ago`;
    } else if (diffDays === 1) {
        return language === 'es' ? 'Ayer' : 'Yesterday';
    } else if (diffDays < 7) {
        return language === 'es'
            ? `Hace ${diffDays} días`
            : `${diffDays} days ago`;
    } else {
        // Fall back to standard date format
        return formatNoteDate(date, language);
    }
}
