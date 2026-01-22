/**
 * Home Screen
 * Main screen displaying notes in a masonry grid layout with swipeable category navigation
 */

import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
    TextInput,
    Dimensions,
    Animated,
    PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { colors, getColors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import { Note, Category, RootStackParamList } from '../types';
import { noteStorageService } from '../services/storage';
import { NoteCard } from '../components';
import { useTheme } from '../contexts/ThemeContext';
import { useI18n } from '../contexts/I18nContext';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HORIZONTAL_PADDING = spacing.md;
const SWIPE_THRESHOLD = 50; // Minimum swipe distance to trigger category change
const SWIPE_VELOCITY_THRESHOLD = 0.3; // Velocity threshold for quick swipes

interface CategoryTab {
    id: string | null;
    name: string;
    icon: string;
    color: string;
    count: number;
}

export default function HomeScreen() {
    const navigation = useNavigation<NavigationProp>();
    const insets = useSafeAreaInsets();
    const tabScrollRef = useRef<ScrollView>(null);
    const { isDark } = useTheme();
    const { t } = useI18n();
    const themeColors = getColors(isDark);

    const [notes, setNotes] = useState<Note[]>([]);
    const [allNotes, setAllNotes] = useState<Note[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryTabs, setCategoryTabs] = useState<CategoryTab[]>([]);
    const [activeTabIndex, setActiveTabIndex] = useState(0);

    // Animation values
    const translateX = useRef(new Animated.Value(0)).current;
    const opacity = useRef(new Animated.Value(1)).current;

    // Get current tab index based on selectedCategory
    const getCurrentTabIndex = useCallback(() => {
        const index = categoryTabs.findIndex((t) => t.id === selectedCategory);
        return index >= 0 ? index : 0;
    }, [categoryTabs, selectedCategory]);

    // Navigate to category by index
    const navigateToCategory = useCallback(
        (index: number, animated = true) => {
            if (index < 0 || index >= categoryTabs.length) return;

            const newCategory = categoryTabs[index].id;
            setActiveTabIndex(index);

            if (animated) {
                // Fade out, change category, fade in
                Animated.sequence([
                    Animated.timing(opacity, {
                        toValue: 0.5,
                        duration: 100,
                        useNativeDriver: true,
                    }),
                    Animated.timing(opacity, {
                        toValue: 1,
                        duration: 150,
                        useNativeDriver: true,
                    }),
                ]).start();
            }

            setSelectedCategory(newCategory);

            // Scroll tabs to make active tab visible
            // Approximate tab width for scrolling
            const tabWidth = 100;
            const scrollPosition = Math.max(0, index * tabWidth - SCREEN_WIDTH / 3);
            tabScrollRef.current?.scrollTo({ x: scrollPosition, animated: true });
        },
        [categoryTabs, opacity]
    );

    // Pan responder for swipe gestures
    const panResponder = useMemo(
        () =>
            PanResponder.create({
                onStartShouldSetPanResponder: () => false,
                onMoveShouldSetPanResponder: (_, gestureState) => {
                    // Only capture horizontal swipes that are more horizontal than vertical
                    const { dx, dy } = gestureState;
                    return Math.abs(dx) > Math.abs(dy) * 1.5 && Math.abs(dx) > 10;
                },
                onPanResponderGrant: () => {
                    // Optional: Add visual feedback when swipe starts
                },
                onPanResponderMove: (_, gestureState) => {
                    // Add subtle parallax effect during swipe
                    const clampedDx = Math.max(-50, Math.min(50, gestureState.dx * 0.3));
                    translateX.setValue(clampedDx);
                },
                onPanResponderRelease: (_, gestureState) => {
                    const { dx, vx } = gestureState;
                    const currentIndex = getCurrentTabIndex();

                    // Check if swipe was significant enough
                    const swipedRight = dx > SWIPE_THRESHOLD || vx > SWIPE_VELOCITY_THRESHOLD;
                    const swipedLeft = dx < -SWIPE_THRESHOLD || vx < -SWIPE_VELOCITY_THRESHOLD;

                    // Reset translate animation
                    Animated.spring(translateX, {
                        toValue: 0,
                        useNativeDriver: true,
                        friction: 8,
                    }).start();

                    if (swipedLeft && currentIndex < categoryTabs.length - 1) {
                        // Swipe left = next category
                        navigateToCategory(currentIndex + 1);
                    } else if (swipedRight && currentIndex > 0) {
                        // Swipe right = previous category
                        navigateToCategory(currentIndex - 1);
                    }
                },
                onPanResponderTerminate: () => {
                    // Reset if gesture is interrupted
                    Animated.spring(translateX, {
                        toValue: 0,
                        useNativeDriver: true,
                        friction: 8,
                    }).start();
                },
            }),
        [categoryTabs, getCurrentTabIndex, navigateToCategory, translateX]
    );

    const loadData = useCallback(async () => {
        try {
            const [loadedNotes, loadedCategories] = await Promise.all([
                noteStorageService.getNotes({ isArchived: false }),
                noteStorageService.getAllCategories(),
            ]);

            setAllNotes(loadedNotes);
            setCategories(loadedCategories);

            // Build category tabs with counts
            const noteCounts = new Map<string, number>();
            loadedNotes.forEach((note) => {
                const count = noteCounts.get(note.categoryId) ?? 0;
                noteCounts.set(note.categoryId, count + 1);
            });

            const tabs: CategoryTab[] = [
                {
                    id: null,
                    name: t('home.all'),
                    icon: '📋',
                    color: themeColors.primary,
                    count: loadedNotes.length,
                },
                ...loadedCategories.map((cat) => ({
                    id: cat.id,
                    name: t(`categories.${cat.name}`) || cat.name,
                    icon: cat.icon,
                    color: cat.color,
                    count: noteCounts.get(cat.id) ?? 0,
                })),
            ];
            setCategoryTabs(tabs);

            // Filter notes
            filterNotes(loadedNotes, selectedCategory, searchQuery);
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, [selectedCategory, searchQuery, t, themeColors.primary]);

    const filterNotes = (
        allNotesData: Note[],
        categoryId: string | null,
        query: string
    ) => {
        let filtered = allNotesData;

        // Filter by category
        if (categoryId) {
            filtered = filtered.filter((note) => note.categoryId === categoryId);
        }

        // Filter by search query
        if (query.trim()) {
            const lowerQuery = query.toLowerCase();
            filtered = filtered.filter(
                (note) =>
                    note.title.toLowerCase().includes(lowerQuery) ||
                    note.content.toLowerCase().includes(lowerQuery)
            );
        }

        setNotes(filtered);
    };

    // Reload data when screen comes into focus
    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [loadData])
    );

    // Filter when category or search changes
    useEffect(() => {
        if (!isLoading && allNotes.length >= 0) {
            filterNotes(allNotes, selectedCategory, searchQuery);
        }
    }, [selectedCategory, searchQuery, allNotes, isLoading]);

    // Update active tab index when tabs are loaded
    useEffect(() => {
        if (categoryTabs.length > 0) {
            setActiveTabIndex(getCurrentTabIndex());
        }
    }, [categoryTabs, getCurrentTabIndex]);

    const handleRefresh = () => {
        setIsRefreshing(true);
        noteStorageService.clearCache();
        loadData();
    };

    const handleNotePress = (noteId: string) => {
        navigation.navigate('NoteEditor', { noteId });
    };

    const handleAddNote = () => {
        navigation.navigate('NoteEditor', {});
    };

    const handleTabPress = (tabId: string | null, index: number) => {
        navigateToCategory(index);
    };

    const getCategoryById = (id: string) => {
        return categories.find((c) => c.id === id);
    };

    /**
     * Split notes into two columns for masonry layout
     */
    const getMasonryColumns = (): [Note[], Note[]] => {
        const leftColumn: Note[] = [];
        const rightColumn: Note[] = [];

        notes.forEach((note, index) => {
            if (index % 2 === 0) {
                leftColumn.push(note);
            } else {
                rightColumn.push(note);
            }
        });

        return [leftColumn, rightColumn];
    };

    const renderSearchBar = () => (
        <View style={styles.searchContainer}>
            <View style={[styles.searchBar, { backgroundColor: themeColors.surface }]}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                    style={[styles.searchInput, { color: themeColors.text }]}
                    placeholder={t('home.searchPlaceholder')}
                    placeholderTextColor={themeColors.textTertiary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    returnKeyType="search"
                />
                {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Text style={[styles.clearIcon, { color: themeColors.textTertiary }]}>✕</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    const renderCategoryTabs = () => {
        return (
            <View style={[styles.tabsContainer, { borderBottomColor: themeColors.border }]}>
                <ScrollView
                    ref={tabScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.tabsContent}
                >
                    {categoryTabs.map((tab, index) => {
                        const isActive = index === activeTabIndex;
                        return (
                            <TouchableOpacity
                                key={tab.id ?? 'all'}
                                style={styles.tab}
                                onPress={() => handleTabPress(tab.id, index)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.tabInner}>
                                    <Text style={styles.tabIcon}>{tab.icon}</Text>
                                    <Text
                                        style={[
                                            styles.tabText,
                                            { color: themeColors.textSecondary },
                                            isActive && styles.tabTextActive,
                                            isActive && { color: tab.color },
                                        ]}
                                    >
                                        {tab.name}
                                    </Text>
                                    {tab.count > 0 && (
                                        <View
                                            style={[
                                                styles.tabBadge,
                                                isActive && { backgroundColor: tab.color },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.tabBadgeText,
                                                    isActive && { color: '#fff' },
                                                ]}
                                            >
                                                {tab.count}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                                {/* Active indicator */}
                                <View
                                    style={[
                                        styles.tabIndicator,
                                        isActive && { backgroundColor: tab.color },
                                    ]}
                                />
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>


            </View>
        );
    };

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <Text style={styles.emptyStateIcon}>📝</Text>
            <Text style={[styles.emptyStateTitle, { color: themeColors.text }]}>
                {searchQuery ? t('home.noResults') : t('home.emptyTitle')}
            </Text>
            <Text style={[styles.emptyStateSubtitle, { color: themeColors.textSecondary }]}>
                {searchQuery
                    ? t('home.noResultsSubtitle', { query: searchQuery })
                    : t('home.emptySubtitle')}
            </Text>
            {!searchQuery && (
                <TouchableOpacity style={[styles.emptyStateButton, { backgroundColor: themeColors.primary }]} onPress={handleAddNote}>
                    <Text style={[styles.emptyStateButtonText, { color: themeColors.textInverse }]}>{t('home.createNote')}</Text>
                </TouchableOpacity>
            )}
        </View>
    );

    const renderMasonryGrid = () => {
        const [leftColumn, rightColumn] = getMasonryColumns();

        return (
            <View style={styles.masonryContainer}>
                {/* Left Column */}
                <View style={styles.column}>
                    {leftColumn.map((note, index) => (
                        <NoteCard
                            key={note.id}
                            note={note}
                            category={getCategoryById(note.categoryId)}
                            onPress={() => handleNotePress(note.id)}
                            index={index * 2}
                        />
                    ))}
                </View>

                {/* Right Column */}
                <View style={styles.column}>
                    {rightColumn.map((note, index) => (
                        <NoteCard
                            key={note.id}
                            note={note}
                            category={getCategoryById(note.categoryId)}
                            onPress={() => handleNotePress(note.id)}
                            index={index * 2 + 1}
                        />
                    ))}
                </View>
            </View>
        );
    };

    if (isLoading) {
        return (
            <View style={[styles.container, { backgroundColor: themeColors.background }, styles.centered]}>
                <ActivityIndicator size="large" color={themeColors.primary} />
                <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>{t('home.loading')}</Text>
            </View>
        );
    }

    const handleSettingsPress = () => {
        navigation.navigate('Settings');
    };

    return (
        <View style={[styles.container, { backgroundColor: themeColors.background, paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={[styles.headerTitle, { color: themeColors.text }]}>{t('home.title')}</Text>
                <TouchableOpacity
                    style={styles.settingsButton}
                    onPress={handleSettingsPress}
                    activeOpacity={0.7}
                >
                    <Text style={styles.settingsIcon}>⚙️</Text>
                </TouchableOpacity>
            </View>

            {/* Search Bar */}
            {renderSearchBar()}

            {/* Category Tabs */}
            {renderCategoryTabs()}

            {/* Notes Grid with Swipe Gesture */}
            <Animated.View
                style={[
                    styles.contentContainer,
                    {
                        opacity: opacity,
                        transform: [{ translateX: translateX }],
                    },
                ]}
                {...panResponder.panHandlers}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={[
                        styles.scrollContent,
                        notes.length === 0 && styles.scrollContentEmpty,
                    ]}
                    refreshControl={
                        <RefreshControl
                            refreshing={isRefreshing}
                            onRefresh={handleRefresh}
                            tintColor={themeColors.primary}
                            colors={[themeColors.primary]}
                        />
                    }
                    showsVerticalScrollIndicator={false}
                >
                    {notes.length > 0 ? renderMasonryGrid() : renderEmptyState()}
                </ScrollView>
            </Animated.View>

            {/* FAB */}
            <TouchableOpacity
                style={[styles.fab, { backgroundColor: themeColors.primary, bottom: insets.bottom + 24 }]}
                onPress={handleAddNote}
                activeOpacity={0.85}
            >
                <Text style={[styles.fabIcon, { color: themeColors.textInverse }]}>+</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: spacing.md,
        color: colors.textSecondary,
        fontSize: typography.fontSize.md,
    },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: HORIZONTAL_PADDING,
        paddingTop: spacing.lg,
        paddingBottom: spacing.sm,
    },
    headerTitle: {
        fontSize: typography.fontSize.title,
        fontWeight: typography.fontWeight.bold,
        color: colors.text,
    },
    settingsButton: {
        padding: spacing.sm,
    },
    settingsIcon: {
        fontSize: typography.fontSize.xl,
    },

    // Search
    searchContainer: {
        paddingHorizontal: HORIZONTAL_PADDING,
        paddingVertical: spacing.sm,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: borderRadius.lg,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        ...shadows.sm,
    },
    searchIcon: {
        fontSize: typography.fontSize.md,
        marginRight: spacing.sm,
    },
    searchInput: {
        flex: 1,
        fontSize: typography.fontSize.md,
        color: colors.text,
        paddingVertical: spacing.xs,
    },
    clearIcon: {
        fontSize: typography.fontSize.md,
        color: colors.textTertiary,
        padding: spacing.xs,
    },

    // Category Tabs
    tabsContainer: {
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    tabsContent: {
        paddingHorizontal: HORIZONTAL_PADDING,
    },
    tab: {
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        marginRight: spacing.xs,
    },
    tabInner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    tabIcon: {
        fontSize: typography.fontSize.md,
    },
    tabText: {
        fontSize: typography.fontSize.sm,
        fontWeight: typography.fontWeight.medium,
        color: colors.textSecondary,
    },
    tabTextActive: {
        fontWeight: typography.fontWeight.bold,
    },
    tabBadge: {
        backgroundColor: colors.surfaceLight,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
        borderRadius: borderRadius.full,
        marginLeft: spacing.xxs,
    },
    tabBadgeText: {
        fontSize: typography.fontSize.xxs,
        fontWeight: typography.fontWeight.semibold,
        color: colors.textSecondary,
    },
    tabIndicator: {
        position: 'absolute',
        bottom: 0,
        left: spacing.lg,
        right: spacing.lg,
        height: 3,
        borderRadius: 2,
        backgroundColor: 'transparent',
    },
    swipeHintContainer: {
        alignItems: 'center',
        paddingVertical: spacing.xs,
    },
    swipeHint: {
        fontSize: typography.fontSize.xxs,
        color: colors.textTertiary,
        letterSpacing: 1,
    },

    // Content with swipe
    contentContainer: {
        flex: 1,
    },

    // Scroll & Grid
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: HORIZONTAL_PADDING - spacing.xs,
        paddingTop: spacing.md,
        paddingBottom: 120,
    },
    scrollContentEmpty: {
        flex: 1,
    },
    masonryContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    column: {
        flex: 1,
    },

    // Empty State
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xxl,
    },
    emptyStateIcon: {
        fontSize: 72,
        marginBottom: spacing.lg,
    },
    emptyStateTitle: {
        fontSize: typography.fontSize.xl,
        fontWeight: typography.fontWeight.semibold,
        color: colors.text,
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    emptyStateSubtitle: {
        fontSize: typography.fontSize.md,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
    emptyStateButton: {
        marginTop: spacing.xl,
        paddingHorizontal: spacing.xxl,
        paddingVertical: spacing.md,
        backgroundColor: colors.primary,
        borderRadius: borderRadius.full,
        ...shadows.md,
    },
    emptyStateButtonText: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.semibold,
        color: colors.text,
    },

    // FAB
    fab: {
        position: 'absolute',
        right: spacing.xl,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        ...shadows.lg,
    },
    fabIcon: {
        fontSize: 32,
        color: colors.text,
        fontWeight: typography.fontWeight.regular,
        marginTop: -2,
    },
});
