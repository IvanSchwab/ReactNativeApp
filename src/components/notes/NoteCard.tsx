/**
 * NoteCard Component
 * Sticky note style card with pastel colors (no rotation)
 */

import React, { useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Animated,
} from 'react-native';

import { colors, spacing, borderRadius, typography, shadows } from '../../constants/theme';
import { Note, Category } from '../../types';

interface NoteCardProps {
    note: Note;
    category?: Category;
    onPress: () => void;
    index: number;
}

/**
 * Get pastel background color based on category
 */
const getPastelColor = (categoryId: string): string => {
    const categoryKey = categoryId.replace('cat_', '') as keyof typeof colors.pastel;
    return colors.pastel[categoryKey] ?? colors.pastel.general;
};

/**
 * Get text color for pastel background
 */
const getPastelTextColor = (categoryId: string): string => {
    const categoryKey = categoryId.replace('cat_', '') as keyof typeof colors.pastelText;
    return colors.pastelText[categoryKey] ?? colors.pastelText.general;
};

export default function NoteCard({ note, category, onPress, index }: NoteCardProps) {
    const scaleAnim = useMemo(() => new Animated.Value(1), []);

    const pastelBg = getPastelColor(note.categoryId);
    const textColor = getPastelTextColor(note.categoryId);

    const handlePressIn = () => {
        Animated.spring(scaleAnim, {
            toValue: 0.96,
            useNativeDriver: true,
            friction: 8,
        }).start();
    };

    const handlePressOut = () => {
        Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            friction: 5,
        }).start();
    };

    const formatDate = (date: Date) => {
        const d = new Date(date);
        return d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        });
    };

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
                style={[styles.card, { backgroundColor: pastelBg }]}
                onPress={onPress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                activeOpacity={0.95}
            >
                {/* Pin indicator for pinned notes */}
                {note.isPinned && (
                    <View style={styles.pinIndicator}>
                        <Text style={styles.pinIcon}>📌</Text>
                    </View>
                )}

                {/* Title */}
                <Text
                    style={[styles.title, { color: textColor }]}
                    numberOfLines={2}
                >
                    {note.title || 'Untitled'}
                </Text>

                {/* Content preview */}
                {note.content ? (
                    <Text
                        style={[styles.content, { color: textColor }]}
                        numberOfLines={5}
                    >
                        {note.content}
                    </Text>
                ) : null}

                {/* Footer with date and indicators */}
                <View style={styles.footer}>
                    <Text style={[styles.date, { color: textColor }]}>
                        {formatDate(note.updatedAt)}
                    </Text>
                    <View style={styles.indicators}>
                        {note.reminder && <Text style={styles.indicator}>⏰</Text>}
                        {note.tags.length > 0 && (
                            <Text style={styles.indicator}>🏷️ {note.tags.length}</Text>
                        )}
                    </View>
                </View>

                {/* Category icon badge */}
                {category && (
                    <View style={[styles.categoryBadge, { backgroundColor: `${textColor}20` }]}>
                        <Text style={styles.categoryIcon}>{category.icon}</Text>
                    </View>
                )}
            </TouchableOpacity>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    cardWrapper: {
        flex: 1,
        margin: spacing.xs,
    },
    card: {
        padding: spacing.md,
        borderRadius: borderRadius.md,
        minHeight: 120,
        ...shadows.md,
        borderWidth: 1,
        borderColor: 'rgba(0, 0, 0, 0.05)',
    },
    pinIndicator: {
        position: 'absolute',
        top: -spacing.xs,
        right: spacing.md,
        zIndex: 1,
    },
    pinIcon: {
        fontSize: 16,
    },
    title: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.semibold,
        marginBottom: spacing.sm,
        lineHeight: 22,
    },
    content: {
        fontSize: typography.fontSize.sm,
        lineHeight: 20,
        opacity: 0.85,
        flex: 1,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: spacing.md,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0, 0, 0, 0.08)',
    },
    date: {
        fontSize: typography.fontSize.xs,
        opacity: 0.7,
    },
    indicators: {
        flexDirection: 'row',
        gap: spacing.xs,
    },
    indicator: {
        fontSize: typography.fontSize.xs,
    },
    categoryBadge: {
        position: 'absolute',
        bottom: spacing.sm,
        right: spacing.sm,
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    categoryIcon: {
        fontSize: 12,
    },
});
