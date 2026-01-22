/**
 * Settings Screen
 * Allows users to configure appearance (dark/light mode), language, and view app info
 */

import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { getColors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import { RootStackParamList } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { useI18n } from '../contexts/I18nContext';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Settings'>;

const APP_VERSION = '1.0.0';

export default function SettingsScreen() {
    const navigation = useNavigation<NavigationProp>();
    const insets = useSafeAreaInsets();
    const { isDark, toggleTheme } = useTheme();
    const { language, setLanguage, t } = useI18n();

    const colors = getColors(isDark);

    const styles = createStyles(colors);

    const renderSectionHeader = (title: string) => (
        <Text style={styles.sectionHeader}>{title}</Text>
    );

    const renderSettingRow = (
        label: string,
        rightElement: React.ReactNode,
        onPress?: () => void
    ) => (
        <TouchableOpacity
            style={styles.settingRow}
            onPress={onPress}
            disabled={!onPress}
            activeOpacity={onPress ? 0.7 : 1}
        >
            <Text style={styles.settingLabel}>{label}</Text>
            {rightElement}
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.backIcon}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t('settings.title')}</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Appearance Section */}
                {renderSectionHeader(t('settings.appearance'))}
                <View style={styles.section}>
                    {renderSettingRow(
                        isDark ? t('settings.darkMode') : t('settings.lightMode'),
                        <Switch
                            value={isDark}
                            onValueChange={toggleTheme}
                            trackColor={{ false: colors.border, true: colors.primary }}
                            thumbColor={colors.surface}
                            ios_backgroundColor={colors.border}
                        />
                    )}
                </View>

                {/* Language Section */}
                {renderSectionHeader(t('settings.language'))}
                <View style={styles.section}>
                    <TouchableOpacity
                        style={[
                            styles.languageOption,
                            language === 'en' && styles.languageOptionActive,
                        ]}
                        onPress={() => setLanguage('en')}
                    >
                        <Text style={styles.languageFlag}>🇺🇸</Text>
                        <Text
                            style={[
                                styles.languageText,
                                language === 'en' && styles.languageTextActive,
                            ]}
                        >
                            {t('settings.english')}
                        </Text>
                        {language === 'en' && (
                            <Text style={styles.checkmark}>✓</Text>
                        )}
                    </TouchableOpacity>
                    <View style={styles.divider} />
                    <TouchableOpacity
                        style={[
                            styles.languageOption,
                            language === 'es' && styles.languageOptionActive,
                        ]}
                        onPress={() => setLanguage('es')}
                    >
                        <Text style={styles.languageFlag}>🇪🇸</Text>
                        <Text
                            style={[
                                styles.languageText,
                                language === 'es' && styles.languageTextActive,
                            ]}
                        >
                            {t('settings.spanish')}
                        </Text>
                        {language === 'es' && (
                            <Text style={styles.checkmark}>✓</Text>
                        )}
                    </TouchableOpacity>
                </View>

                {/* About Section */}
                {renderSectionHeader(t('settings.about'))}
                <View style={styles.section}>
                    {renderSettingRow(
                        t('settings.version'),
                        <Text style={styles.settingValue}>{APP_VERSION}</Text>
                    )}
                    <View style={styles.divider} />
                    <View style={styles.aboutRow}>
                        <Text style={styles.aboutText}>
                            {t('settings.appDescription')}
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const createStyles = (colors: ReturnType<typeof getColors>) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        backButton: {
            padding: spacing.sm,
            marginRight: spacing.sm,
        },
        backIcon: {
            fontSize: typography.fontSize.xl,
            color: colors.text,
        },
        headerTitle: {
            flex: 1,
            fontSize: typography.fontSize.xl,
            fontWeight: typography.fontWeight.bold,
            color: colors.text,
        },
        headerSpacer: {
            width: 40,
        },
        scrollView: {
            flex: 1,
        },
        content: {
            paddingVertical: spacing.xl,
        },
        sectionHeader: {
            fontSize: typography.fontSize.xs,
            fontWeight: typography.fontWeight.semibold,
            color: colors.textSecondary,
            textTransform: 'uppercase',
            letterSpacing: 1,
            paddingHorizontal: spacing.lg,
            marginBottom: spacing.sm,
            marginTop: spacing.lg,
        },
        section: {
            backgroundColor: colors.surface,
            marginHorizontal: spacing.md,
            borderRadius: borderRadius.lg,
            ...shadows.sm,
        },
        settingRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.lg,
        },
        settingLabel: {
            fontSize: typography.fontSize.md,
            color: colors.text,
        },
        settingValue: {
            fontSize: typography.fontSize.md,
            color: colors.textSecondary,
        },
        languageOption: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.lg,
        },
        languageOptionActive: {
            backgroundColor: colors.surfaceLight,
        },
        languageFlag: {
            fontSize: typography.fontSize.xl,
            marginRight: spacing.md,
        },
        languageText: {
            flex: 1,
            fontSize: typography.fontSize.md,
            color: colors.text,
        },
        languageTextActive: {
            fontWeight: typography.fontWeight.semibold,
            color: colors.primary,
        },
        checkmark: {
            fontSize: typography.fontSize.lg,
            color: colors.primary,
            fontWeight: typography.fontWeight.bold,
        },
        divider: {
            height: 1,
            backgroundColor: colors.border,
            marginHorizontal: spacing.lg,
        },
        aboutRow: {
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.lg,
        },
        aboutText: {
            fontSize: typography.fontSize.sm,
            color: colors.textSecondary,
            lineHeight: 20,
        },
    });
