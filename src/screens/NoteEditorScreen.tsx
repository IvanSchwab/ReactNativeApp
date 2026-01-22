/**
 * Note Editor Screen
 * Create and edit notes with category selection and reminders
 */

import React, { useState, useEffect, useLayoutEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';

import { colors, spacing, borderRadius, typography } from '../constants/theme';
import { Note, Category, RootStackParamList, CreateNoteInput, UpdateNoteInput } from '../types';
import { noteStorageService } from '../services/storage';
import { useI18n } from '../contexts/I18nContext';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'NoteEditor'>;
type EditorRouteProp = RouteProp<RootStackParamList, 'NoteEditor'>;

export default function NoteEditorScreen() {
    const navigation = useNavigation<NavigationProp>();
    const route = useRoute<EditorRouteProp>();
    const insets = useSafeAreaInsets();
    const { t } = useI18n();

    const { noteId, categoryId: initialCategoryId } = route.params ?? {};
    const isEditing = !!noteId;

    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [selectedCategoryId, setSelectedCategoryId] = useState<string>('cat_general');
    const [categories, setCategories] = useState<Category[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const [hasChanges, setHasChanges] = useState(false);
    const [originalNote, setOriginalNote] = useState<Note | null>(null);

    useEffect(() => {
        loadData();
    }, []);

    useLayoutEffect(() => {
        navigation.setOptions({
            title: isEditing ? t('noteEditor.editNote') : t('noteEditor.newNote'),
            headerRight: () => (
                <TouchableOpacity onPress={handleSave} disabled={isSaving}>
                    <Text style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}>
                        {isSaving ? t('noteEditor.saving') : t('noteEditor.save')}
                    </Text>
                </TouchableOpacity>
            ),
        });
    }, [navigation, isEditing, isSaving, title, content, selectedCategoryId, t]);

    const loadData = async () => {
        const loadedCategories = await noteStorageService.getAllCategories();
        setCategories(loadedCategories);

        if (noteId) {
            const note = await noteStorageService.getNoteById(noteId);
            if (note) {
                setOriginalNote(note);
                setTitle(note.title);
                setContent(note.content);
                setSelectedCategoryId(note.categoryId);
            }
        } else if (initialCategoryId) {
            setSelectedCategoryId(initialCategoryId);
        }
    };

    const handleSave = async () => {
        if (!title.trim() && !content.trim()) {
            Alert.alert(t('noteEditor.emptyNoteTitle'), t('noteEditor.emptyNoteMessage'));
            return;
        }

        setIsSaving(true);

        try {
            if (isEditing && noteId) {
                const updateInput: UpdateNoteInput = {
                    id: noteId,
                    title: title.trim() || 'Untitled',
                    content,
                    categoryId: selectedCategoryId,
                };
                const result = await noteStorageService.updateNote(updateInput);
                if (!result.success) {
                    throw new Error(result.error);
                }
            } else {
                const createInput: CreateNoteInput = {
                    title: title.trim() || 'Untitled',
                    content,
                    categoryId: selectedCategoryId,
                };
                const result = await noteStorageService.createNote(createInput);
                if (!result.success) {
                    throw new Error(result.error);
                }
            }

            navigation.goBack();
        } catch (error) {
            Alert.alert(t('noteEditor.errorTitle'), t('noteEditor.saveError'));
            console.error('Save error:', error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = () => {
        if (!noteId) return;

        Alert.alert(
            t('noteEditor.deleteTitle'),
            t('noteEditor.deleteMessage'),
            [
                { text: t('noteEditor.cancel'), style: 'cancel' },
                {
                    text: t('noteEditor.delete'),
                    style: 'destructive',
                    onPress: async () => {
                        const result = await noteStorageService.deleteNote(noteId);
                        if (result.success) {
                            navigation.goBack();
                        } else {
                            Alert.alert(t('noteEditor.errorTitle'), t('noteEditor.deleteError'));
                        }
                    },
                },
            ]
        );
    };

    const getCategoryIcon = (id: string) => {
        const category = categories.find((c) => c.id === id);
        return category?.icon ?? '📝';
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={100}
        >
            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
                keyboardShouldPersistTaps="handled"
            >
                {/* Title Input */}
                <TextInput
                    style={styles.titleInput}
                    placeholder={t('noteEditor.titlePlaceholder')}
                    placeholderTextColor={colors.textTertiary}
                    value={title}
                    onChangeText={(text) => {
                        setTitle(text);
                        setHasChanges(true);
                    }}
                    maxLength={100}
                    autoFocus={!isEditing}
                />

                {/* Category Selector */}
                <View style={styles.categorySection}>
                    <Text style={styles.sectionLabel}>{t('noteEditor.category')}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                        <View style={styles.categoryList}>
                            {categories.map((category) => (
                                <TouchableOpacity
                                    key={category.id}
                                    style={[
                                        styles.categoryOption,
                                        selectedCategoryId === category.id && styles.categoryOptionSelected,
                                        { borderColor: category.color },
                                    ]}
                                    onPress={() => {
                                        setSelectedCategoryId(category.id);
                                        setHasChanges(true);
                                    }}
                                >
                                    <Text style={styles.categoryIcon}>{category.icon}</Text>
                                    <Text
                                        style={[
                                            styles.categoryName,
                                            selectedCategoryId === category.id && styles.categoryNameSelected,
                                        ]}
                                    >
                                        {category.name}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </ScrollView>
                </View>

                {/* Content Input */}
                <TextInput
                    style={styles.contentInput}
                    placeholder={t('noteEditor.contentPlaceholder')}
                    placeholderTextColor={colors.textTertiary}
                    value={content}
                    onChangeText={(text) => {
                        setContent(text);
                        setHasChanges(true);
                    }}
                    multiline
                    textAlignVertical="top"
                />

                {/* Delete Button (only when editing) */}
                {isEditing && (
                    <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
                        <Text style={styles.deleteButtonText}>🗑️ {t('noteEditor.deleteNote')}</Text>
                    </TouchableOpacity>
                )}
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    scrollView: {
        flex: 1,
    },
    content: {
        padding: spacing.lg,
    },
    titleInput: {
        fontSize: typography.fontSize.xxl,
        fontWeight: typography.fontWeight.bold,
        color: colors.text,
        marginBottom: spacing.xl,
        paddingVertical: spacing.sm,
    },
    sectionLabel: {
        fontSize: typography.fontSize.sm,
        fontWeight: typography.fontWeight.medium,
        color: colors.textSecondary,
        marginBottom: spacing.sm,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    categorySection: {
        marginBottom: spacing.xl,
    },
    categoryList: {
        flexDirection: 'row',
        gap: spacing.sm,
    },
    categoryOption: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: borderRadius.full,
        borderWidth: 1,
        backgroundColor: colors.surface,
        marginRight: spacing.sm,
    },
    categoryOptionSelected: {
        backgroundColor: colors.surfaceLight,
    },
    categoryIcon: {
        fontSize: typography.fontSize.md,
        marginRight: spacing.xs,
    },
    categoryName: {
        fontSize: typography.fontSize.sm,
        color: colors.textSecondary,
    },
    categoryNameSelected: {
        color: colors.text,
        fontWeight: typography.fontWeight.medium,
    },
    contentInput: {
        fontSize: typography.fontSize.md,
        color: colors.text,
        lineHeight: 24,
        minHeight: 200,
        textAlignVertical: 'top',
    },
    saveButton: {
        fontSize: typography.fontSize.md,
        fontWeight: typography.fontWeight.semibold,
        color: colors.primary,
        paddingHorizontal: spacing.sm,
    },
    saveButtonDisabled: {
        opacity: 0.5,
    },
    deleteButton: {
        marginTop: spacing.xxxl,
        padding: spacing.lg,
        borderRadius: borderRadius.md,
        backgroundColor: colors.surface,
        alignItems: 'center',
    },
    deleteButtonText: {
        fontSize: typography.fontSize.md,
        color: colors.error,
        fontWeight: typography.fontWeight.medium,
    },
});
