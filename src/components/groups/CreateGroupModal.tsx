/**
 * CreateGroupModal Component
 * Modal for creating and editing groups
 * Includes name input, color picker, and icon selector
 */

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    TextInput,
    ScrollView,
    Platform,
    KeyboardAvoidingView,
    Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { Group, CreateGroupInput, UpdateGroupInput } from '../../types';
import { GROUP_COLORS, GROUP_ICONS } from '../../constants/groups';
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

interface CreateGroupModalProps {
    visible: boolean;
    editingGroup?: Group | null;
    onClose: () => void;
    onSave: (input: CreateGroupInput | UpdateGroupInput) => void;
    onDelete?: (groupId: string) => void;
}

export default function CreateGroupModal({
    visible,
    editingGroup,
    onClose,
    onSave,
    onDelete,
}: CreateGroupModalProps) {
    const insets = useSafeAreaInsets();
    const { isDark } = useTheme();
    const { t } = useI18n();
    const themeColors = getColors(isDark);

    const [name, setName] = useState('');
    const [selectedColor, setSelectedColor] = useState<string>(GROUP_COLORS[0]);
    const [selectedIcon, setSelectedIcon] = useState<string | undefined>(undefined);

    const isEditing = !!editingGroup;

    // Reset form when modal opens/closes or editing group changes
    useEffect(() => {
        if (visible) {
            if (editingGroup) {
                setName(editingGroup.name);
                setSelectedColor(editingGroup.color);
                setSelectedIcon(editingGroup.icon);
            } else {
                setName('');
                setSelectedColor(GROUP_COLORS[0]);
                setSelectedIcon(undefined);
            }
        }
    }, [visible, editingGroup]);

    const handleSave = () => {
        const trimmedName = name.trim();
        if (!trimmedName) return;

        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }

        if (isEditing && editingGroup) {
            const updateInput: UpdateGroupInput = {
                id: editingGroup.id,
                name: trimmedName,
                color: selectedColor,
                icon: selectedIcon,
            };
            onSave(updateInput);
        } else {
            const createInput: CreateGroupInput = {
                name: trimmedName,
                color: selectedColor,
                icon: selectedIcon,
            };
            onSave(createInput);
        }

        onClose();
    };

    const handleDelete = () => {
        if (!editingGroup || !onDelete) return;

        if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }

        Alert.alert(
            t('groups.deleteConfirmTitle'),
            t('groups.deleteConfirmMessage'),
            [
                {
                    text: t('groups.cancel'),
                    style: 'cancel',
                },
                {
                    text: t('groups.delete'),
                    style: 'destructive',
                    onPress: () => {
                        onDelete(editingGroup.id);
                        onClose();
                    },
                },
            ]
        );
    };

    const handleColorSelect = (color: string) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        setSelectedColor(color);
    };

    const handleIconSelect = (icon: string) => {
        if (Platform.OS !== 'web') {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        setSelectedIcon(selectedIcon === icon ? undefined : icon);
    };

    const canSave = name.trim().length > 0;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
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
                        <TouchableOpacity onPress={onClose} style={styles.headerButton}>
                            <Text style={[styles.headerButtonText, { color: themeColors.textSecondary }]}>
                                {t('groups.cancel')}
                            </Text>
                        </TouchableOpacity>
                        <Text style={[styles.headerTitle, { color: themeColors.text }]}>
                            {isEditing ? t('groups.editGroup') : t('groups.newGroup')}
                        </Text>
                        <TouchableOpacity
                            onPress={handleSave}
                            style={styles.headerButton}
                            disabled={!canSave}
                        >
                            <Text
                                style={[
                                    styles.headerButtonText,
                                    { color: canSave ? themeColors.primary : themeColors.textTertiary },
                                    { fontWeight: typography.fontWeight.semibold },
                                ]}
                            >
                                {isEditing ? t('groups.save') : t('groups.create')}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView
                        style={styles.content}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Name Input */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionLabel, { color: themeColors.textSecondary }]}>
                                {t('groups.groupName')}
                            </Text>
                            <TextInput
                                style={[
                                    styles.nameInput,
                                    {
                                        backgroundColor: themeColors.surfaceLight,
                                        color: themeColors.text,
                                        borderColor: themeColors.border,
                                    },
                                ]}
                                placeholder={t('groups.groupNamePlaceholder')}
                                placeholderTextColor={themeColors.textTertiary}
                                value={name}
                                onChangeText={setName}
                                autoFocus={!isEditing}
                                maxLength={30}
                            />
                        </View>

                        {/* Color Picker */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionLabel, { color: themeColors.textSecondary }]}>
                                {t('groups.selectColor')}
                            </Text>
                            <View style={styles.colorGrid}>
                                {GROUP_COLORS.map((color) => (
                                    <TouchableOpacity
                                        key={color}
                                        style={[
                                            styles.colorOption,
                                            { backgroundColor: color },
                                            selectedColor === color && styles.colorOptionSelected,
                                            selectedColor === color && { borderColor: themeColors.text },
                                        ]}
                                        onPress={() => handleColorSelect(color)}
                                        activeOpacity={0.7}
                                    >
                                        {selectedColor === color && (
                                            <Ionicons name="checkmark" size={iconSize.md} color="#fff" />
                                        )}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Icon Picker */}
                        <View style={styles.section}>
                            <Text style={[styles.sectionLabel, { color: themeColors.textSecondary }]}>
                                {t('groups.selectIcon')}
                            </Text>
                            <View style={styles.iconGrid}>
                                {GROUP_ICONS.map((icon) => (
                                    <TouchableOpacity
                                        key={icon}
                                        style={[
                                            styles.iconOption,
                                            { backgroundColor: themeColors.surfaceLight },
                                            selectedIcon === icon && {
                                                backgroundColor: `${selectedColor}20`,
                                                borderColor: selectedColor,
                                                borderWidth: 2,
                                            },
                                        ]}
                                        onPress={() => handleIconSelect(icon)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.iconEmoji}>{icon}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {/* Delete Button (only when editing) */}
                        {isEditing && onDelete && (
                            <TouchableOpacity
                                style={[styles.deleteButton, { borderColor: themeColors.error }]}
                                onPress={handleDelete}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="trash-outline" size={iconSize.md} color={themeColors.error} />
                                <Text style={[styles.deleteButtonText, { color: themeColors.error }]}>
                                    {t('groups.deleteGroup')}
                                </Text>
                            </TouchableOpacity>
                        )}
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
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
        maxHeight: '85%',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
    headerButton: {
        minWidth: 60,
    },
    headerButtonText: {
        fontSize: typography.fontSize.md,
    },
    headerTitle: {
        fontSize: typography.fontSize.lg,
        fontWeight: typography.fontWeight.semibold,
    },
    content: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
    },
    section: {
        marginBottom: spacing.xl,
    },
    sectionLabel: {
        fontSize: typography.fontSize.sm,
        fontWeight: typography.fontWeight.medium,
        marginBottom: spacing.sm,
    },
    nameInput: {
        fontSize: typography.fontSize.lg,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderRadius: borderRadius.lg,
        borderWidth: 1,
    },
    colorGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.md,
    },
    colorOption: {
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: 'transparent',
    },
    colorOptionSelected: {
        borderWidth: 3,
    },
    iconGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
    iconOption: {
        width: 48,
        height: 48,
        borderRadius: borderRadius.md,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconEmoji: {
        fontSize: 22,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.md,
        marginTop: spacing.lg,
        marginBottom: spacing.xl,
        borderWidth: 1,
        borderRadius: borderRadius.lg,
        gap: spacing.sm,
    },
    deleteButtonText: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.medium,
    },
});
