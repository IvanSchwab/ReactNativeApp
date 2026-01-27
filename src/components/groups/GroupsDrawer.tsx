/**
 * GroupsDrawer Component
 * Left-slide drawer showing all groups for filtering notes
 * Inspired by Gmail and Google Drive folder navigation
 */

import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TouchableWithoutFeedback,
    Animated,
    Dimensions,
    ScrollView,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { Group } from '../../types';
import {
    getColors,
    spacing,
    borderRadius,
    typography,
    shadows,
    iconSize,
    springConfig,
} from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { useI18n } from '../../contexts/I18nContext';

interface GroupsDrawerProps {
    visible: boolean;
    groups: Group[];
    selectedGroupId: string | null;
    noteCounts: Map<string, number>;
    totalNotes: number;
    onClose: () => void;
    onSelectGroup: (groupId: string | null) => void;
    onCreateGroup: () => void;
    onEditGroup: (group: Group) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.min(SCREEN_WIDTH * 0.8, 320);

export default function GroupsDrawer({
    visible,
    groups,
    selectedGroupId,
    noteCounts,
    totalNotes,
    onClose,
    onSelectGroup,
    onCreateGroup,
    onEditGroup,
}: GroupsDrawerProps) {
    const insets = useSafeAreaInsets();
    const { isDark } = useTheme();
    const { t } = useI18n();
    const themeColors = getColors(isDark);

    const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
    const backdropOpacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            // Slide in
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: 0,
                    useNativeDriver: true,
                    ...springConfig.snappy,
                }),
                Animated.timing(backdropOpacity, {
                    toValue: 1,
                    duration: 200,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            // Slide out
            Animated.parallel([
                Animated.spring(slideAnim, {
                    toValue: -DRAWER_WIDTH,
                    useNativeDriver: true,
                    ...springConfig.snappy,
                }),
                Animated.timing(backdropOpacity, {
                    toValue: 0,
                    duration: 150,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [visible, slideAnim, backdropOpacity]);

    const handleGroupPress = (groupId: string | null) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onSelectGroup(groupId);
        onClose();
    };

    const handleGroupLongPress = (group: Group) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
        onEditGroup(group);
    };

    const handleCreatePress = () => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onCreateGroup();
    };

    const renderGroupItem = (group: Group | null, isAll: boolean = false) => {
        const groupId = group?.id ?? null;
        const isSelected = selectedGroupId === groupId;
        const count = isAll ? totalNotes : (noteCounts.get(groupId!) ?? 0);

        return (
            <TouchableOpacity
                key={groupId ?? 'all'}
                style={[
                    styles.groupItem,
                    { backgroundColor: isSelected ? themeColors.surfaceLight : 'transparent' },
                ]}
                onPress={() => handleGroupPress(groupId)}
                onLongPress={group ? () => handleGroupLongPress(group) : undefined}
                delayLongPress={400}
                activeOpacity={0.7}
            >
                <View
                    style={[
                        styles.groupIcon,
                        { backgroundColor: group?.color ? `${group.color}20` : `${themeColors.primary}20` },
                    ]}
                >
                    {group?.icon ? (
                        <Text style={styles.groupIconEmoji}>{group.icon}</Text>
                    ) : (
                        <Ionicons
                            name={isAll ? 'documents-outline' : 'folder-outline'}
                            size={iconSize.md}
                            color={group?.color ?? themeColors.primary}
                        />
                    )}
                </View>
                <Text
                    style={[
                        styles.groupName,
                        { color: themeColors.text },
                        isSelected && { fontWeight: typography.fontWeight.semibold },
                    ]}
                    numberOfLines={1}
                >
                    {isAll ? t('groups.allNotes') : group!.name}
                </Text>
                <View style={[styles.countBadge, { backgroundColor: themeColors.surfaceLight }]}>
                    <Text style={[styles.countText, { color: themeColors.textSecondary }]}>
                        {count}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View style={styles.container}>
                {/* Backdrop */}
                <TouchableWithoutFeedback onPress={onClose}>
                    <Animated.View
                        style={[
                            styles.backdrop,
                            {
                                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                                opacity: backdropOpacity,
                            },
                        ]}
                    />
                </TouchableWithoutFeedback>

                {/* Drawer */}
                <Animated.View
                    style={[
                        styles.drawer,
                        {
                            width: DRAWER_WIDTH,
                            backgroundColor: themeColors.surface,
                            paddingTop: insets.top,
                            paddingBottom: insets.bottom,
                            transform: [{ translateX: slideAnim }],
                        },
                        shadows.xl,
                    ]}
                >
                    {/* Header */}
                    <View style={[styles.header, { borderBottomColor: themeColors.border }]}>
                        <Text style={[styles.headerTitle, { color: themeColors.text }]}>
                            {t('groups.title')}
                        </Text>
                        <TouchableOpacity
                            onPress={onClose}
                            style={styles.closeButton}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Ionicons name="close" size={iconSize.lg} color={themeColors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    {/* Groups List */}
                    <ScrollView
                        style={styles.groupsList}
                        contentContainerStyle={styles.groupsContent}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* All Notes option */}
                        {renderGroupItem(null, true)}

                        {/* Divider */}
                        {groups.length > 0 && (
                            <View style={[styles.divider, { backgroundColor: themeColors.border }]} />
                        )}

                        {/* Groups */}
                        {groups.map((group) => renderGroupItem(group))}

                        {/* Create Group Button */}
                        <TouchableOpacity
                            style={[styles.createButton, { borderColor: themeColors.border }]}
                            onPress={handleCreatePress}
                            activeOpacity={0.7}
                        >
                            <Ionicons
                                name="add-circle-outline"
                                size={iconSize.lg}
                                color={themeColors.primary}
                            />
                            <Text style={[styles.createButtonText, { color: themeColors.primary }]}>
                                {t('groups.newGroup')}
                            </Text>
                        </TouchableOpacity>
                    </ScrollView>
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'row',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    drawer: {
        height: '100%',
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.lg,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: {
        fontSize: typography.fontSize.xxl,
        fontWeight: typography.fontWeight.bold,
    },
    closeButton: {
        padding: spacing.xs,
    },
    groupsList: {
        flex: 1,
    },
    groupsContent: {
        padding: spacing.md,
    },
    groupItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: borderRadius.md,
        marginBottom: spacing.xs,
    },
    groupIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: spacing.md,
    },
    groupIconEmoji: {
        fontSize: 18,
    },
    groupName: {
        flex: 1,
        fontSize: typography.fontSize.md,
    },
    countBadge: {
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xxs,
        borderRadius: borderRadius.full,
        minWidth: 28,
        alignItems: 'center',
    },
    countText: {
        fontSize: typography.fontSize.xs,
        fontWeight: typography.fontWeight.medium,
    },
    divider: {
        height: 1,
        marginVertical: spacing.md,
    },
    createButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.lg,
        marginTop: spacing.md,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderRadius: borderRadius.md,
        gap: spacing.sm,
    },
    createButtonText: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.medium,
    },
});
