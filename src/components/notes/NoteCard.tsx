/**
 * NoteCard Component
 * Professional sticky note card with elegant styling, animations, and haptic feedback
 * Inspired by Apple Notes and Google Keep
 */

import React, { useMemo, useRef, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
    Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import {
    colors,
    getColors,
    spacing,
    borderRadius,
    typography,
    shadows,
    iconSize,
    hitSlop,
    springConfig,
} from '../../constants/theme';
import { Note, Category, Group } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';
import { useI18n } from '../../contexts/I18nContext';
import { formatNoteDate } from '../../utils';

interface NoteCardProps {
    note: Note;
    category?: Category;
    group?: Group;
    onPress: () => void;
    onLongPress?: () => void;
    onToggleComplete?: () => void;
    onToggleSelect?: () => void;
    index: number;
    isMultiSelectMode?: boolean;
    isSelected?: boolean;
}

/**
 * Get pastel background color based on category
 */
const getPastelColor = (categoryId: string, isDark: boolean): string => {
    const themeColors = getColors(isDark);
    const categoryKey = categoryId.replace('cat_', '') as keyof typeof colors.pastel;
    return themeColors.pastel[categoryKey] ?? themeColors.pastel.general;
};

/**
 * Get text color for pastel background
 */
const getPastelTextColor = (categoryId: string, isDark: boolean): string => {
    const themeColors = getColors(isDark);
    const categoryKey = categoryId.replace('cat_', '') as keyof typeof colors.pastelText;
    return themeColors.pastelText[categoryKey] ?? themeColors.pastelText.general;
};

export default function NoteCard({
    note,
    category,
    group,
    onPress,
    onLongPress,
    onToggleComplete,
    onToggleSelect,
    index: _index,
    isMultiSelectMode = false,
    isSelected = false,
}: NoteCardProps) {
    // Animation values
    const scaleAnim = useMemo(() => new Animated.Value(1), []);
    const checkboxAnim = useRef(new Animated.Value(isMultiSelectMode ? 1 : 0)).current;
    const selectAnim = useRef(new Animated.Value(isSelected ? 1 : 0)).current;
    const completeAnim = useRef(new Animated.Value(note.isCompleted ? 1 : 0)).current;

    const { isDark } = useTheme();
    const { language } = useI18n();
    const themeColors = getColors(isDark);

    const pastelBg = getPastelColor(note.categoryId, isDark);
    const textColor = getPastelTextColor(note.categoryId, isDark);

    // Animate checkbox visibility when multi-select mode changes
    useEffect(() => {
        Animated.spring(checkboxAnim, {
            toValue: isMultiSelectMode ? 1 : 0,
            useNativeDriver: true,
            ...springConfig.snappy,
        }).start();
    }, [isMultiSelectMode, checkboxAnim]);

    // Animate selection state
    useEffect(() => {
        Animated.spring(selectAnim, {
            toValue: isSelected ? 1 : 0,
            useNativeDriver: false,
            ...springConfig.snappy,
        }).start();
    }, [isSelected, selectAnim]);

    // Animate completion state
    useEffect(() => {
        Animated.spring(completeAnim, {
            toValue: note.isCompleted ? 1 : 0,
            useNativeDriver: false,
            ...springConfig.gentle,
        }).start();
    }, [note.isCompleted, completeAnim]);

    const handlePressIn = useCallback(() => {
        Animated.spring(scaleAnim, {
            toValue: 0.97,
            useNativeDriver: true,
            ...springConfig.stiff,
        }).start();
    }, [scaleAnim]);

    const handlePressOut = useCallback(() => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            ...springConfig.bouncy,
        }).start();
    }, [scaleAnim]);

    const handlePress = useCallback(() => {
        if (isMultiSelectMode && onToggleSelect) {
            // Haptic feedback for selection
            if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            onToggleSelect();
        } else {
            onPress();
        }
    }, [isMultiSelectMode, onToggleSelect, onPress]);

    const handleLongPress = useCallback(() => {
        // Only trigger long-press if not already in multi-select mode
        if (!isMultiSelectMode && onLongPress) {
            // Medium haptic feedback for long-press
            if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            onLongPress();
        }
    }, [isMultiSelectMode, onLongPress]);

    const handleCheckboxPress = useCallback(() => {
        // Haptic feedback for checkbox
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }

        if (isMultiSelectMode && onToggleSelect) {
            onToggleSelect();
        } else if (onToggleComplete) {
            onToggleComplete();
        }
    }, [isMultiSelectMode, onToggleSelect, onToggleComplete]);

    const formattedDate = useMemo(() => {
        return formatNoteDate(note.updatedAt, language);
    }, [note.updatedAt, language]);

    // Interpolate selection border
    const borderWidth = selectAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 2.5],
    });

    // Interpolate completion opacity
    const contentOpacity = completeAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0.55],
    });

    return (
        <Animated.View
            style={[
                styles.cardWrapper,
                {
                    transform: [{ scale: scaleAnim }],
                },
            ]}
        >
            <TouchableOpacity
                style={[
                    styles.card,
                    { backgroundColor: pastelBg },
                    shadows.card,
                ]}
                onPress={handlePress}
                onLongPress={handleLongPress}
                delayLongPress={250}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                activeOpacity={1}
            >
                {/* Selection border overlay */}
                <Animated.View
                    style={[
                        styles.selectionBorder,
                        {
                            borderColor: themeColors.primary,
                            borderWidth: borderWidth,
                        },
                    ]}
                    pointerEvents="none"
                />

                {/* Selection highlight overlay */}
                {isSelected && (
                    <View
                        style={[
                            styles.selectionOverlay,
                            { backgroundColor: themeColors.primary },
                        ]}
                        pointerEvents="none"
                    />
                )}

                {/* Checkbox - professional circular design */}
                <Animated.View
                    style={[
                        styles.checkboxContainer,
                        {
                            opacity: checkboxAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.6, 1],
                            }),
                            transform: [
                                {
                                    scale: checkboxAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0.85, 1],
                                    }),
                                },
                            ],
                        },
                    ]}
                >
                    <TouchableOpacity
                        style={[
                            styles.checkbox,
                            {
                                borderColor: isMultiSelectMode
                                    ? themeColors.primary
                                    : `${textColor}50`,
                                backgroundColor: isMultiSelectMode
                                    ? isSelected
                                        ? themeColors.primary
                                        : 'rgba(255,255,255,0.9)'
                                    : note.isCompleted
                                        ? themeColors.success
                                        : 'rgba(255,255,255,0.9)',
                            },
                        ]}
                        onPress={handleCheckboxPress}
                        hitSlop={hitSlop.md}
                    >
                        {(isMultiSelectMode ? isSelected : note.isCompleted) && (
                            <Ionicons
                                name="checkmark"
                                size={iconSize.sm}
                                color="#fff"
                            />
                        )}
                    </TouchableOpacity>
                </Animated.View>

                {/* Pin indicator */}
                {note.isPinned && (
                    <View style={styles.pinIndicator}>
                        <Ionicons
                            name="pin"
                            size={iconSize.sm}
                            color={textColor}
                            style={{ opacity: 0.8 }}
                        />
                    </View>
                )}

                {/* Content wrapper with completion opacity and max height */}
                <Animated.View style={[styles.contentWrapper, { opacity: contentOpacity }]}>
                    {/* Title */}
                    <Text
                        style={[
                            styles.title,
                            { color: textColor },
                            note.isCompleted && styles.completedTitle,
                        ]}
                        numberOfLines={2}
                    >
                        {note.title || 'Untitled'}
                    </Text>

                    {/* Content preview - limited to ~5 lines */}
                    {note.content ? (
                        <Text
                            style={[styles.content, { color: textColor }]}
                            numberOfLines={5}
                        >
                            {note.content}
                        </Text>
                    ) : null}

                    {/* Fade overlay for long content */}
                    {note.content && note.content.length > 150 && (
                        <View
                            style={[
                                styles.fadeOverlay,
                                { backgroundColor: pastelBg },
                            ]}
                            pointerEvents="none"
                        />
                    )}
                </Animated.View>

                {/* Footer */}
                <View style={styles.footer}>
                    {/* Top row: Group badge (if present) and indicators */}
                    <View style={styles.footerTopRow}>
                        {/* Group badge - inline in footer */}
                        {group ? (
                            <View style={[styles.groupBadge, { backgroundColor: `${group.color}20` }]}>
                                <Ionicons name="folder" size={iconSize.xs} color={group.color} />
                                <Text
                                    style={[styles.groupBadgeText, { color: group.color }]}
                                    numberOfLines={1}
                                >
                                    {group.name}
                                </Text>
                            </View>
                        ) : (
                            <View />
                        )}

                        <View style={styles.indicators}>
                            {note.isCompleted && (
                                <View style={[styles.indicatorBadge, { backgroundColor: `${themeColors.success}20` }]}>
                                    <Ionicons
                                        name="checkmark-circle"
                                        size={iconSize.xs}
                                        color={themeColors.success}
                                    />
                                </View>
                            )}
                            {note.reminder && (
                                <View style={[styles.indicatorBadge, { backgroundColor: `${textColor}15` }]}>
                                    <Ionicons
                                        name="alarm-outline"
                                        size={iconSize.xs}
                                        color={textColor}
                                    />
                                </View>
                            )}
                            {note.tags.length > 0 && (
                                <View style={[styles.indicatorBadge, { backgroundColor: `${textColor}15` }]}>
                                    <Ionicons
                                        name="pricetag-outline"
                                        size={iconSize.xs - 2}
                                        color={textColor}
                                    />
                                    <Text style={[styles.tagCount, { color: textColor }]}>
                                        {note.tags.length}
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* Bottom row: Date */}
                    <Text style={[styles.date, { color: textColor }]}>
                        {formattedDate}
                    </Text>
                </View>

                {/* Category badge */}
                {category && (
                    <View style={[styles.categoryBadge, { backgroundColor: `${textColor}12` }]}>
                        <Text style={styles.categoryIcon}>{category.icon}</Text>
                    </View>
                )}
            </TouchableOpacity>
        </Animated.View>
    );
}

// Card height constraints
const CARD_MAX_HEIGHT = 220;
const CONTENT_MAX_HEIGHT = 100;

const styles = StyleSheet.create({
    cardWrapper: {
        flex: 1,
        margin: spacing.xs,
        maxWidth: '100%',
    },
    card: {
        padding: spacing.lg,
        paddingTop: spacing.xl,
        borderRadius: borderRadius.lg,
        minHeight: 140,
        maxHeight: CARD_MAX_HEIGHT,
        overflow: 'hidden',
    },
    contentWrapper: {
        flex: 1,
        maxHeight: CONTENT_MAX_HEIGHT,
        overflow: 'hidden',
        position: 'relative',
    },
    fadeOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 24,
        opacity: 0.9,
    },
    selectionBorder: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: borderRadius.lg,
        borderWidth: 0,
    },
    selectionOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: borderRadius.lg,
        opacity: 0.08,
    },
    checkboxContainer: {
        position: 'absolute',
        top: spacing.md,
        left: spacing.md,
        zIndex: 2,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.sm,
    },
    pinIndicator: {
        position: 'absolute',
        top: spacing.md,
        right: spacing.md,
        zIndex: 1,
    },
    title: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.semibold,
        marginBottom: spacing.sm,
        marginLeft: spacing.xxxl,
        lineHeight: typography.fontSize.md * typography.lineHeight.snug,
        letterSpacing: typography.letterSpacing.tight,
    },
    completedTitle: {
        textDecorationLine: 'line-through',
    },
    content: {
        fontSize: typography.fontSize.sm,
        lineHeight: typography.fontSize.sm * typography.lineHeight.relaxed,
        opacity: 0.8,
        flex: 1,
    },
    footer: {
        marginTop: spacing.md,
        paddingTop: spacing.md,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(0, 0, 0, 0.08)',
        gap: spacing.xs,
    },
    footerTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    date: {
        fontSize: typography.fontSize.xs,
        fontWeight: typography.fontWeight.medium,
        opacity: 0.6,
        letterSpacing: typography.letterSpacing.wide,
    },
    indicators: {
        flexDirection: 'row',
        gap: spacing.xs,
    },
    indicatorBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.xs + 2,
        paddingVertical: spacing.xxs + 1,
        borderRadius: borderRadius.sm,
        gap: spacing.xxs,
    },
    tagCount: {
        fontSize: typography.fontSize.xxs,
        fontWeight: typography.fontWeight.medium,
    },
    categoryBadge: {
        position: 'absolute',
        bottom: spacing.md,
        right: spacing.md,
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
    },
    categoryIcon: {
        fontSize: 14,
    },
    groupBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
        borderRadius: borderRadius.sm,
        gap: spacing.xxs,
        maxWidth: '50%',
        alignSelf: 'flex-start',
    },
    groupBadgeText: {
        fontSize: typography.fontSize.xxs,
        fontWeight: typography.fontWeight.medium,
    },
});
