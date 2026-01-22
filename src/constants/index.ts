/**
 * Central export for all constants
 */

export {
    theme,
    colors,
    spacing,
    borderRadius,
    typography,
    shadows,
    animation,
    zIndex,
} from './theme';

export type { Theme, Colors, Spacing, BorderRadius } from './theme';

export {
    DEFAULT_CATEGORIES,
    getDefaultCategory,
    getCategoryById,
    getCategoryColor,
    AVAILABLE_CATEGORY_COLORS,
    AVAILABLE_CATEGORY_ICONS,
} from './categories';
