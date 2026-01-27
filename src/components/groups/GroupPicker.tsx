/**
 * GroupPicker Component
 * Bottom sheet modal for selecting a group (used in multi-select move action)
 */

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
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
} from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { useI18n } from '../../contexts/I18nContext';

interface GroupPickerProps {
    visible: boolean;
    groups: Group[];
    onClose: () => void;
    onSelectGroup: (groupId: string | null) => void;
}

export default function GroupPicker({
    visible,
    groups,
    onClose,
    onSelectGroup,
}: GroupPickerProps) {
    const insets = useSafeAreaInsets();
    const { isDark } = useTheme();
    const { t } = useI18n();
    const themeColors = getColors(isDark);

    const handleGroupSelect = (groupId: string | null) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onSelectGroup(groupId);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View style={styles.container}>
                <TouchableOpacity
                    style={styles.backdrop}
                    activeOpacity={1}
                    onPress={onClose}
                />

                <View
                    style={[
                        styles.modal,
                        {
                            backgroundColor: themeColors.surface,
                            paddingBottom: insets.bottom + spacing.lg,
                        },
                        shadows.xl,
                    ]}
                >
                    {/* Header */}
                    <View style={[styles.header, { borderBottomColor: themeColors.border }]}>
                        <Text style={[styles.headerTitle, { color: themeColors.text }]}>
                            {t('home.selectGroup')}
                        </Text>
                        <TouchableOpacity
                            onPress={onClose}
                            style={styles.closeButton}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                            <Ionicons name="close" size={iconSize.lg} color={themeColors.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.content}
                        showsVerticalScrollIndicator={false}
                    >
                        {/* Ungrouped option */}
                        <TouchableOpacity
                            style={[styles.groupOption, { backgroundColor: themeColors.surfaceLight }]}
                            onPress={() => handleGroupSelect(null)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.groupIcon, { backgroundColor: `${themeColors.textTertiary}20` }]}>
                                <Ionicons
                                    name="remove-circle-outline"
                                    size={iconSize.md}
                                    color={themeColors.textTertiary}
                                />
                            </View>
                            <Text style={[styles.groupName, { color: themeColors.text }]}>
                                {t('home.ungrouped')}
                            </Text>
                        </TouchableOpacity>

                        {/* Groups */}
                        {groups.map((group) => (
                            <TouchableOpacity
                                key={group.id}
                                style={[styles.groupOption, { backgroundColor: themeColors.surfaceLight }]}
                                onPress={() => handleGroupSelect(group.id)}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.groupIcon, { backgroundColor: `${group.color}20` }]}>
                                    {group.icon ? (
                                        <Text style={styles.groupIconEmoji}>{group.icon}</Text>
                                    ) : (
                                        <Ionicons
                                            name="folder"
                                            size={iconSize.md}
                                            color={group.color}
                                        />
                                    )}
                                </View>
                                <Text style={[styles.groupName, { color: themeColors.text }]}>
                                    {group.name}
                                </Text>
                                <View style={[styles.colorIndicator, { backgroundColor: group.color }]} />
                            </TouchableOpacity>
                        ))}

                        {groups.length === 0 && (
                            <View style={styles.emptyState}>
                                <Ionicons
                                    name="folder-open-outline"
                                    size={iconSize.huge}
                                    color={themeColors.textTertiary}
                                />
                                <Text style={[styles.emptyText, { color: themeColors.textSecondary }]}>
                                    {t('groups.newGroup')}
                                </Text>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modal: {
        borderTopLeftRadius: borderRadius.xxl,
        borderTopRightRadius: borderRadius.xxl,
        maxHeight: '60%',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.lg,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerTitle: {
        fontSize: typography.fontSize.lg,
        fontWeight: typography.fontWeight.semibold,
    },
    closeButton: {
        position: 'absolute',
        right: spacing.lg,
        padding: spacing.xs,
    },
    content: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
    },
    groupOption: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: borderRadius.lg,
        marginBottom: spacing.sm,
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
        fontWeight: typography.fontWeight.medium,
    },
    colorIndicator: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    emptyState: {
        alignItems: 'center',
        paddingVertical: spacing.xxl,
        gap: spacing.md,
    },
    emptyText: {
        fontSize: typography.fontSize.md,
    },
});
