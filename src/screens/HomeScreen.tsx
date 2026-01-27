/**
 * Home Screen
 * Professional notes grid with multi-select, category navigation, and polished UI
 * Inspired by Apple Notes and Google Keep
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
    Alert,
    FlatList,
    Platform,
    BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import {
    getColors,
    spacing,
    borderRadius,
    typography,
    shadows,
    iconSize,
    hitSlop,
    springConfig,
} from '../constants/theme';
import { Note, Category, Group, CreateGroupInput, UpdateGroupInput, RootStackParamList } from '../types';
import { noteStorageService } from '../services/storage';
import { NoteCard, GroupsDrawer, CreateGroupModal, GroupPicker } from '../components';
import { useTheme } from '../contexts/ThemeContext';
import { useI18n } from '../contexts/I18nContext';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const HORIZONTAL_PADDING = spacing.lg;
const SWIPE_THRESHOLD = 50;
const SWIPE_VELOCITY_THRESHOLD = 0.3;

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

    // Multi-select state
    const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
    const [selectedNoteIds, setSelectedNoteIds] = useState<Set<string>>(new Set());

    // Completed filter state
    const [showCompleted, setShowCompleted] = useState(true);

    // Groups state
    const [groups, setGroups] = useState<Group[]>([]);
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
    const [isGroupsDrawerVisible, setIsGroupsDrawerVisible] = useState(false);
    const [isCreateGroupModalVisible, setIsCreateGroupModalVisible] = useState(false);
    const [isGroupPickerVisible, setIsGroupPickerVisible] = useState(false);
    const [editingGroup, setEditingGroup] = useState<Group | null>(null);
    const [groupNoteCounts, setGroupNoteCounts] = useState<Map<string, number>>(new Map());

    // Animation values
    const translateX = useRef(new Animated.Value(0)).current;
    const opacity = useRef(new Animated.Value(1)).current;
    const multiSelectBarAnim = useRef(new Animated.Value(0)).current;

    // Animate multi-select bar
    useEffect(() => {
        Animated.spring(multiSelectBarAnim, {
            toValue: isMultiSelectMode ? 1 : 0,
            useNativeDriver: true,
            ...springConfig.snappy,
        }).start();
    }, [isMultiSelectMode, multiSelectBarAnim]);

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
                    const { dx, dy } = gestureState;
                    return Math.abs(dx) > Math.abs(dy) * 1.5 && Math.abs(dx) > 10;
                },
                onPanResponderGrant: () => { },
                onPanResponderMove: (_, gestureState) => {
                    const clampedDx = Math.max(-50, Math.min(50, gestureState.dx * 0.3));
                    translateX.setValue(clampedDx);
                },
                onPanResponderRelease: (_, gestureState) => {
                    const { dx, vx } = gestureState;
                    const currentIndex = getCurrentTabIndex();

                    const swipedRight = dx > SWIPE_THRESHOLD || vx > SWIPE_VELOCITY_THRESHOLD;
                    const swipedLeft = dx < -SWIPE_THRESHOLD || vx < -SWIPE_VELOCITY_THRESHOLD;

                    Animated.spring(translateX, {
                        toValue: 0,
                        useNativeDriver: true,
                        ...springConfig.bouncy,
                    }).start();

                    if (swipedLeft && currentIndex < categoryTabs.length - 1) {
                        navigateToCategory(currentIndex + 1);
                    } else if (swipedRight && currentIndex > 0) {
                        navigateToCategory(currentIndex - 1);
                    }
                },
                onPanResponderTerminate: () => {
                    Animated.spring(translateX, {
                        toValue: 0,
                        useNativeDriver: true,
                        ...springConfig.bouncy,
                    }).start();
                },
            }),
        [categoryTabs, getCurrentTabIndex, navigateToCategory, translateX]
    );

    const loadData = useCallback(async () => {
        try {
            const [loadedNotes, loadedCategories, loadedGroups] = await Promise.all([
                noteStorageService.getNotes({ isArchived: false }),
                noteStorageService.getAllCategories(),
                noteStorageService.getAllGroups(),
            ]);

            setAllNotes(loadedNotes);
            setCategories(loadedCategories);
            setGroups(loadedGroups);

            // Calculate category counts
            const noteCounts = new Map<string, number>();
            loadedNotes.forEach((note) => {
                const count = noteCounts.get(note.categoryId) ?? 0;
                noteCounts.set(note.categoryId, count + 1);
            });

            // Calculate group counts
            const groupCounts = new Map<string, number>();
            loadedNotes.forEach((note) => {
                if (note.groupId) {
                    const count = groupCounts.get(note.groupId) ?? 0;
                    groupCounts.set(note.groupId, count + 1);
                }
            });
            setGroupNoteCounts(groupCounts);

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

            filterNotes(loadedNotes, selectedCategory, searchQuery, showCompleted, selectedGroupId);
        } catch (error) {
            console.error('Failed to load data:', error);
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, [selectedCategory, searchQuery, showCompleted, selectedGroupId, t, themeColors.primary]);

    const filterNotes = (
        allNotesData: Note[],
        categoryId: string | null,
        query: string,
        includeCompleted: boolean,
        groupId: string | null = null
    ) => {
        let filtered = allNotesData;

        // Filter by group
        if (groupId !== null) {
            filtered = filtered.filter((note) => note.groupId === groupId);
        }

        if (categoryId) {
            filtered = filtered.filter((note) => note.categoryId === categoryId);
        }

        if (query.trim()) {
            const lowerQuery = query.toLowerCase();
            filtered = filtered.filter(
                (note) =>
                    note.title.toLowerCase().includes(lowerQuery) ||
                    note.content.toLowerCase().includes(lowerQuery)
            );
        }

        if (!includeCompleted) {
            filtered = filtered.filter((note) => !note.isCompleted);
        }

        // Sort: pinned first, then non-completed, then completed
        filtered = [...filtered].sort((a, b) => {
            if (a.isPinned && !b.isPinned) return -1;
            if (!a.isPinned && b.isPinned) return 1;
            if (!a.isCompleted && b.isCompleted) return -1;
            if (a.isCompleted && !b.isCompleted) return 1;
            return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });

        setNotes(filtered);
    };

    useFocusEffect(
        useCallback(() => {
            loadData();
            setIsMultiSelectMode(false);
            setSelectedNoteIds(new Set());
        }, [loadData])
    );

    useEffect(() => {
        if (!isLoading && allNotes.length >= 0) {
            filterNotes(allNotes, selectedCategory, searchQuery, showCompleted, selectedGroupId);
        }
    }, [selectedCategory, searchQuery, allNotes, isLoading, showCompleted, selectedGroupId]);

    useEffect(() => {
        if (categoryTabs.length > 0) {
            setActiveTabIndex(getCurrentTabIndex());
        }
    }, [categoryTabs, getCurrentTabIndex]);

    // Handle Android back button
    useEffect(() => {
        if (Platform.OS !== 'android') return;

        const backAction = () => {
            if (isMultiSelectMode) {
                // Exit multi-select mode on first back press
                setIsMultiSelectMode(false);
                setSelectedNoteIds(new Set());
                return true; // Prevent default behavior
            }

            // Show exit confirmation dialog
            Alert.alert(
                t('exit.title'),
                '',
                [
                    {
                        text: t('exit.cancel'),
                        style: 'cancel',
                    },
                    {
                        text: t('exit.confirm'),
                        onPress: () => BackHandler.exitApp(),
                    },
                ]
            );
            return true; // Prevent default behavior
        };

        const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

        return () => backHandler.remove();
    }, [isMultiSelectMode, t]);

    const handleRefresh = () => {
        setIsRefreshing(true);
        noteStorageService.clearCache();
        loadData();
    };

    const handleNotePress = (noteId: string) => {
        if (isMultiSelectMode) {
            toggleNoteSelection(noteId);
        } else {
            navigation.navigate('NoteEditor', { noteId });
        }
    };

    const handleNoteLongPress = useCallback((noteId: string) => {
        // Only enter multi-select mode if not already in it
        if (!isMultiSelectMode) {
            // Haptic feedback for long-press
            if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            // Enter multi-select mode and select the long-pressed note
            setIsMultiSelectMode(true);
            setSelectedNoteIds(new Set([noteId]));
        }
    }, [isMultiSelectMode]);

    const handleAddNote = () => {
        navigation.navigate('NoteEditor', {});
    };

    const handleTabPress = (_tabId: string | null, index: number) => {
        navigateToCategory(index);
    };

    const getCategoryById = (id: string) => {
        return categories.find((c) => c.id === id);
    };

    // Multi-select functions
    const toggleMultiSelectMode = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
        if (isMultiSelectMode) {
            setIsMultiSelectMode(false);
            setSelectedNoteIds(new Set());
        } else {
            setIsMultiSelectMode(true);
        }
    };

    const toggleNoteSelection = (noteId: string) => {
        setSelectedNoteIds((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(noteId)) {
                newSet.delete(noteId);
            } else {
                newSet.add(noteId);
            }
            return newSet;
        });
    };

    const handleToggleComplete = async (noteId: string) => {
        await noteStorageService.toggleCompleted(noteId);
        noteStorageService.clearCache();
        loadData();
    };

    const handleBulkDelete = () => {
        const count = selectedNoteIds.size;
        if (count === 0) return;

        if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }

        Alert.alert(
            t('home.deleteConfirmTitle', { count: String(count) }),
            t('home.deleteConfirmMessage'),
            [
                {
                    text: t('home.cancel'),
                    style: 'cancel',
                },
                {
                    text: t('home.delete'),
                    style: 'destructive',
                    onPress: async () => {
                        if (Platform.OS !== 'web') {
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        }
                        await noteStorageService.deleteNotes(Array.from(selectedNoteIds));
                        setIsMultiSelectMode(false);
                        setSelectedNoteIds(new Set());
                        noteStorageService.clearCache();
                        loadData();
                    },
                },
            ]
        );
    };

    const handleBulkComplete = async () => {
        if (selectedNoteIds.size === 0) return;

        if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        await noteStorageService.markNotesAsCompleted(Array.from(selectedNoteIds));
        setIsMultiSelectMode(false);
        setSelectedNoteIds(new Set());
        noteStorageService.clearCache();
        loadData();
    };

    const toggleShowCompleted = () => {
        setShowCompleted((prev) => !prev);
    };

    // Group handlers
    const handleOpenGroupsDrawer = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        setIsGroupsDrawerVisible(true);
    };

    const handleCloseGroupsDrawer = () => {
        setIsGroupsDrawerVisible(false);
    };

    const handleSelectGroup = (groupId: string | null) => {
        setSelectedGroupId(groupId);
    };

    const handleOpenCreateGroupModal = () => {
        setEditingGroup(null);
        setIsCreateGroupModalVisible(true);
        setIsGroupsDrawerVisible(false);
    };

    const handleEditGroup = (group: Group) => {
        setEditingGroup(group);
        setIsCreateGroupModalVisible(true);
        setIsGroupsDrawerVisible(false);
    };

    const handleSaveGroup = async (input: CreateGroupInput | UpdateGroupInput) => {
        if ('id' in input) {
            // Update existing group
            await noteStorageService.updateGroup(input);
        } else {
            // Create new group
            await noteStorageService.createGroup(input);
        }
        noteStorageService.clearCache();
        loadData();
    };

    const handleDeleteGroup = async (groupId: string) => {
        await noteStorageService.deleteGroup(groupId);
        // If deleted group was selected, clear the filter
        if (selectedGroupId === groupId) {
            setSelectedGroupId(null);
        }
        noteStorageService.clearCache();
        loadData();
    };

    const handleClearGroupFilter = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        setSelectedGroupId(null);
    };

    const handleMoveToGroup = () => {
        if (selectedNoteIds.size === 0) return;
        setIsGroupPickerVisible(true);
    };

    const handleMoveNotesToGroup = async (groupId: string | null) => {
        if (selectedNoteIds.size === 0) return;

        if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        await noteStorageService.moveNotesToGroup(Array.from(selectedNoteIds), groupId);
        setIsMultiSelectMode(false);
        setSelectedNoteIds(new Set());
        noteStorageService.clearCache();
        loadData();
    };

    // Get group by id helper
    const getGroupById = (id: string | null | undefined): Group | undefined => {
        if (!id) return undefined;
        return groups.find((g) => g.id === id);
    };

    // Render notes grid
    const renderNotesGrid = () => {
        return (
            <FlatList
                data={notes}
                keyExtractor={(item) => item.id}
                numColumns={2}
                columnWrapperStyle={styles.gridRow}
                contentContainerStyle={[
                    styles.gridContent,
                    { paddingBottom: isMultiSelectMode ? 140 : 100 },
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
                ListEmptyComponent={renderEmptyState()}
                renderItem={({ item, index }) => (
                    <View style={styles.gridItem}>
                        <NoteCard
                            note={item}
                            category={getCategoryById(item.categoryId)}
                            group={getGroupById(item.groupId)}
                            onPress={() => handleNotePress(item.id)}
                            onLongPress={() => handleNoteLongPress(item.id)}
                            onToggleComplete={() => handleToggleComplete(item.id)}
                            onToggleSelect={() => toggleNoteSelection(item.id)}
                            index={index}
                            isMultiSelectMode={isMultiSelectMode}
                            isSelected={selectedNoteIds.has(item.id)}
                        />
                    </View>
                )}
            />
        );
    };

    const renderSearchBar = () => (
        <View style={styles.searchContainer}>
            <View style={[styles.searchBar, { backgroundColor: themeColors.surface }, shadows.sm]}>
                <Ionicons
                    name="search"
                    size={iconSize.md}
                    color={themeColors.textTertiary}
                    style={styles.searchIcon}
                />
                <TextInput
                    style={[styles.searchInput, { color: themeColors.text }]}
                    placeholder={t('home.searchPlaceholder')}
                    placeholderTextColor={themeColors.textTertiary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    returnKeyType="search"
                />
                {searchQuery.length > 0 && (
                    <TouchableOpacity
                        onPress={() => setSearchQuery('')}
                        hitSlop={hitSlop.sm}
                        style={styles.clearButton}
                    >
                        <Ionicons
                            name="close-circle"
                            size={iconSize.md}
                            color={themeColors.textTertiary}
                        />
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
                                                { backgroundColor: themeColors.surfaceLight },
                                                isActive && { backgroundColor: tab.color },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.tabBadgeText,
                                                    { color: themeColors.textSecondary },
                                                    isActive && { color: '#fff' },
                                                ]}
                                            >
                                                {tab.count}
                                            </Text>
                                        </View>
                                    )}
                                </View>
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
            <View style={[styles.emptyIconContainer, { backgroundColor: themeColors.surfaceLight }]}>
                <Ionicons
                    name="document-text-outline"
                    size={iconSize.huge}
                    color={themeColors.textTertiary}
                />
            </View>
            <Text style={[styles.emptyStateTitle, { color: themeColors.text }]}>
                {searchQuery ? t('home.noResults') : t('home.emptyTitle')}
            </Text>
            <Text style={[styles.emptyStateSubtitle, { color: themeColors.textSecondary }]}>
                {searchQuery
                    ? t('home.noResultsSubtitle', { query: searchQuery })
                    : t('home.emptySubtitle')}
            </Text>
            {!searchQuery && (
                <TouchableOpacity
                    style={[styles.emptyStateButton, { backgroundColor: themeColors.primary }]}
                    onPress={handleAddNote}
                    activeOpacity={0.8}
                >
                    <Ionicons name="add" size={iconSize.md} color="#fff" />
                    <Text style={styles.emptyStateButtonText}>{t('home.createNote')}</Text>
                </TouchableOpacity>
            )}
        </View>
    );

    const renderMultiSelectBar = () => {
        const selectedCount = selectedNoteIds.size;
        const bottomPadding = Math.max(insets.bottom, spacing.md);
        const isDisabled = selectedCount === 0;

        return (
            <Animated.View
                style={[
                    styles.multiSelectBar,
                    {
                        backgroundColor: themeColors.surface,
                        paddingBottom: bottomPadding,
                        transform: [
                            {
                                translateY: multiSelectBarAnim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [150, 0],
                                }),
                            },
                        ],
                    },
                    shadows.xl,
                ]}
            >
                {/* Compact row layout */}
                <View style={styles.multiSelectRow}>
                    {/* Left: Selected count badge */}
                    <View style={[styles.selectedBadge, { backgroundColor: themeColors.primary }]}>
                        <Text style={styles.selectedBadgeText}>{selectedCount}</Text>
                    </View>

                    {/* Right: Action buttons - icons only for compact layout */}
                    <View style={styles.actionButtonsRow}>
                        {/* Move to group */}
                        <TouchableOpacity
                            style={[
                                styles.actionIconButton,
                                isDisabled && styles.actionIconButtonDisabled,
                            ]}
                            onPress={handleMoveToGroup}
                            disabled={isDisabled}
                            activeOpacity={0.7}
                            hitSlop={hitSlop.sm}
                        >
                            <Ionicons
                                name="folder-open-outline"
                                size={iconSize.lg}
                                color={isDisabled ? themeColors.textTertiary : themeColors.primary}
                            />
                        </TouchableOpacity>

                        {/* Complete */}
                        <TouchableOpacity
                            style={[
                                styles.actionIconButton,
                                isDisabled && styles.actionIconButtonDisabled,
                            ]}
                            onPress={handleBulkComplete}
                            disabled={isDisabled}
                            activeOpacity={0.7}
                            hitSlop={hitSlop.sm}
                        >
                            <Ionicons
                                name="checkmark-circle-outline"
                                size={iconSize.lg}
                                color={isDisabled ? themeColors.textTertiary : themeColors.success}
                            />
                        </TouchableOpacity>

                        {/* Delete */}
                        <TouchableOpacity
                            style={[
                                styles.actionIconButton,
                                isDisabled && styles.actionIconButtonDisabled,
                            ]}
                            onPress={handleBulkDelete}
                            disabled={isDisabled}
                            activeOpacity={0.7}
                            hitSlop={hitSlop.sm}
                        >
                            <Ionicons
                                name="trash-outline"
                                size={iconSize.lg}
                                color={isDisabled ? themeColors.textTertiary : themeColors.error}
                            />
                        </TouchableOpacity>
                    </View>
                </View>
            </Animated.View>
        );
    };

    const renderFilterBar = () => (
        <View style={styles.filterBar}>
            <TouchableOpacity
                style={[
                    styles.filterButton,
                    { backgroundColor: themeColors.surfaceLight },
                ]}
                onPress={toggleShowCompleted}
                activeOpacity={0.7}
            >
                <Ionicons
                    name={showCompleted ? 'eye-outline' : 'eye-off-outline'}
                    size={iconSize.sm}
                    color={themeColors.textSecondary}
                />
                <Text style={[styles.filterButtonText, { color: themeColors.textSecondary }]}>
                    {showCompleted ? t('home.hideCompleted') : t('home.showCompleted')}
                </Text>
            </TouchableOpacity>
        </View>
    );

    if (isLoading) {
        return (
            <View style={[styles.container, { backgroundColor: themeColors.background }, styles.centered]}>
                <ActivityIndicator size="large" color={themeColors.primary} />
                <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>
                    {t('home.loading')}
                </Text>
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
                {isMultiSelectMode ? (
                    <>
                        <TouchableOpacity
                            style={styles.headerButton}
                            onPress={toggleMultiSelectMode}
                            hitSlop={hitSlop.md}
                        >
                            <Text style={[styles.cancelButtonText, { color: themeColors.primary }]}>
                                {t('home.cancel')}
                            </Text>
                        </TouchableOpacity>
                        <Text style={[styles.headerTitleSmall, { color: themeColors.text }]}>
                            {t('home.selected', { count: String(selectedNoteIds.size) })}
                        </Text>
                        <View style={styles.headerSpacer} />
                    </>
                ) : (
                    <>
                        <View style={styles.headerLeft}>
                            <TouchableOpacity
                                style={[styles.iconButton, { backgroundColor: themeColors.surfaceLight }]}
                                onPress={handleOpenGroupsDrawer}
                                activeOpacity={0.7}
                                hitSlop={hitSlop.sm}
                            >
                                <Ionicons
                                    name="folder-outline"
                                    size={iconSize.lg}
                                    color={selectedGroupId ? themeColors.primary : themeColors.textSecondary}
                                />
                            </TouchableOpacity>
                        </View>
                        <Text style={[styles.headerTitle, { color: themeColors.text }]}>
                            {t('home.title')}
                        </Text>
                        <View style={styles.headerButtons}>
                            <TouchableOpacity
                                style={[styles.iconButton, { backgroundColor: themeColors.surfaceLight }]}
                                onPress={toggleMultiSelectMode}
                                activeOpacity={0.7}
                                hitSlop={hitSlop.sm}
                            >
                                <Ionicons
                                    name="checkmark-done-outline"
                                    size={iconSize.lg}
                                    color={themeColors.textSecondary}
                                />
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.iconButton, { backgroundColor: themeColors.surfaceLight }]}
                                onPress={handleSettingsPress}
                                activeOpacity={0.7}
                                hitSlop={hitSlop.sm}
                            >
                                <Ionicons
                                    name="settings-outline"
                                    size={iconSize.lg}
                                    color={themeColors.textSecondary}
                                />
                            </TouchableOpacity>
                        </View>
                    </>
                )}
            </View>

            {/* Search Bar */}
            {!isMultiSelectMode && renderSearchBar()}

            {/* Filter Bar */}
            {!isMultiSelectMode && renderFilterBar()}

            {/* Group Filter Badge */}
            {!isMultiSelectMode && selectedGroupId && (
                <View style={styles.groupFilterContainer}>
                    <View style={[styles.groupFilterBadge, { backgroundColor: themeColors.surfaceLight }]}>
                        <Ionicons name="folder" size={iconSize.sm} color={themeColors.primary} />
                        <Text style={[styles.groupFilterText, { color: themeColors.primary }]} numberOfLines={1}>
                            {getGroupById(selectedGroupId)?.name}
                        </Text>
                        <TouchableOpacity
                            onPress={handleClearGroupFilter}
                            hitSlop={hitSlop.sm}
                        >
                            <Ionicons name="close-circle" size={iconSize.md} color={themeColors.textSecondary} />
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Category Tabs */}
            {!isMultiSelectMode && renderCategoryTabs()}

            {/* Notes Grid */}
            <Animated.View
                style={[
                    styles.contentContainer,
                    {
                        opacity: opacity,
                        transform: [{ translateX: translateX }],
                    },
                ]}
                {...(isMultiSelectMode || isGroupsDrawerVisible ? {} : panResponder.panHandlers)}
            >
                {renderNotesGrid()}
            </Animated.View>

            {/* Multi-select action bar */}
            {isMultiSelectMode && renderMultiSelectBar()}

            {/* FAB */}
            {!isMultiSelectMode && (
                <TouchableOpacity
                    style={[
                        styles.fab,
                        { backgroundColor: themeColors.primary },
                        { bottom: insets.bottom + spacing.xxl },
                        shadows.lg,
                    ]}
                    onPress={handleAddNote}
                    activeOpacity={0.85}
                >
                    <Ionicons name="add" size={iconSize.xxl} color="#fff" />
                </TouchableOpacity>
            )}

            {/* Groups Drawer */}
            <GroupsDrawer
                visible={isGroupsDrawerVisible}
                groups={groups}
                selectedGroupId={selectedGroupId}
                noteCounts={groupNoteCounts}
                totalNotes={allNotes.length}
                onClose={handleCloseGroupsDrawer}
                onSelectGroup={handleSelectGroup}
                onCreateGroup={handleOpenCreateGroupModal}
                onEditGroup={handleEditGroup}
            />

            {/* Create/Edit Group Modal */}
            <CreateGroupModal
                visible={isCreateGroupModalVisible}
                editingGroup={editingGroup}
                onClose={() => {
                    setIsCreateGroupModalVisible(false);
                    setEditingGroup(null);
                }}
                onSave={handleSaveGroup}
                onDelete={editingGroup ? () => handleDeleteGroup(editingGroup.id) : undefined}
            />

            {/* Group Picker for Multi-Select */}
            <GroupPicker
                visible={isGroupPickerVisible}
                groups={groups}
                onClose={() => setIsGroupPickerVisible(false)}
                onSelectGroup={handleMoveNotesToGroup}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: spacing.lg,
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.medium,
    },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: HORIZONTAL_PADDING,
        paddingTop: spacing.lg,
        paddingBottom: spacing.md,
        minHeight: 56,
    },
    headerTitle: {
        fontSize: typography.fontSize.title,
        fontWeight: typography.fontWeight.bold,
        letterSpacing: typography.letterSpacing.tight,
    },
    headerTitleSmall: {
        fontSize: typography.fontSize.xl,
        fontWeight: typography.fontWeight.semibold,
    },
    headerButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    headerButton: {
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.xs,
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    cancelButtonText: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.medium,
    },
    headerSpacer: {
        width: 60,
    },

    // Search
    searchContainer: {
        paddingHorizontal: HORIZONTAL_PADDING,
        paddingBottom: spacing.md,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: borderRadius.xl,
        paddingHorizontal: spacing.lg,
        height: 48,
    },
    searchIcon: {
        marginRight: spacing.sm,
    },
    searchInput: {
        flex: 1,
        fontSize: typography.fontSize.md,
        paddingVertical: spacing.sm,
    },
    clearButton: {
        padding: spacing.xs,
    },

    // Filter Bar
    filterBar: {
        paddingHorizontal: HORIZONTAL_PADDING,
        paddingBottom: spacing.md,
    },
    filterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        gap: spacing.xs,
    },
    filterButtonText: {
        fontSize: typography.fontSize.sm,
        fontWeight: typography.fontWeight.medium,
    },

    // Group Filter Badge
    groupFilterContainer: {
        paddingHorizontal: HORIZONTAL_PADDING,
        paddingBottom: spacing.sm,
    },
    groupFilterBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        paddingLeft: spacing.md,
        paddingRight: spacing.sm,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        gap: spacing.xs,
    },
    groupFilterText: {
        fontSize: typography.fontSize.sm,
        fontWeight: typography.fontWeight.medium,
        maxWidth: 150,
    },

    // Category Tabs
    tabsContainer: {
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    tabsContent: {
        paddingHorizontal: HORIZONTAL_PADDING,
        paddingBottom: spacing.xs,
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
    },
    tabTextActive: {
        fontWeight: typography.fontWeight.bold,
    },
    tabBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
        borderRadius: borderRadius.full,
        marginLeft: spacing.xxs,
    },
    tabBadgeText: {
        fontSize: typography.fontSize.xxs,
        fontWeight: typography.fontWeight.semibold,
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

    // Content
    contentContainer: {
        flex: 1,
    },

    // Grid
    gridContent: {
        paddingHorizontal: HORIZONTAL_PADDING - spacing.xs,
        paddingTop: spacing.md,
    },
    gridRow: {
        justifyContent: 'space-between',
    },
    gridItem: {
        width: (SCREEN_WIDTH - HORIZONTAL_PADDING * 2) / 2,
    },
    scrollContentEmpty: {
        flex: 1,
    },

    // Empty State
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.xxl,
        paddingTop: spacing.huge,
    },
    emptyIconContainer: {
        width: 96,
        height: 96,
        borderRadius: 48,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: spacing.xxl,
    },
    emptyStateTitle: {
        fontSize: typography.fontSize.xxl,
        fontWeight: typography.fontWeight.semibold,
        marginBottom: spacing.sm,
        textAlign: 'center',
    },
    emptyStateSubtitle: {
        fontSize: typography.fontSize.md,
        textAlign: 'center',
        lineHeight: typography.fontSize.md * typography.lineHeight.relaxed,
    },
    emptyStateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.xxl,
        paddingHorizontal: spacing.xxl,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.full,
        gap: spacing.xs,
    },
    emptyStateButtonText: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.semibold,
        color: '#fff',
    },

    // Multi-select bar - compact Gmail/Google Photos style
    multiSelectBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingTop: spacing.md,
        paddingHorizontal: HORIZONTAL_PADDING,
        borderTopLeftRadius: borderRadius.xl,
        borderTopRightRadius: borderRadius.xl,
    },
    multiSelectRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    selectedBadge: {
        minWidth: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing.sm,
    },
    selectedBadgeText: {
        color: '#ffffff',
        fontSize: typography.fontSize.sm,
        fontWeight: typography.fontWeight.bold,
    },
    actionButtonsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
    },
    actionIconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    actionIconButtonDisabled: {
        opacity: 0.4,
    },

    // FAB
    fab: {
        position: 'absolute',
        right: HORIZONTAL_PADDING,
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
