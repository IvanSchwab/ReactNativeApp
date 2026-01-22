/**
 * App Navigator
 * Main navigation configuration using React Navigation
 */

import React, { useMemo } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { getColors, typography } from '../constants/theme';
import { RootStackParamList } from '../types';
import { HomeScreen, NoteEditorScreen, SettingsScreen } from '../screens';
import { useTheme } from '../contexts/ThemeContext';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
    const { isDark } = useTheme();
    const colors = getColors(isDark);

    /**
     * Custom navigation theme matching app theme
     */
    const navigationTheme = useMemo(() => ({
        ...(isDark ? DarkTheme : DefaultTheme),
        colors: {
            ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
            primary: colors.primary,
            background: colors.background,
            card: colors.surface,
            text: colors.text,
            border: colors.border,
            notification: colors.primary,
        },
    }), [isDark, colors]);

    /**
     * Dynamic screen options for consistent styling
     */
    const screenOptions = useMemo(() => ({
        headerStyle: {
            backgroundColor: colors.surface,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
            fontWeight: typography.fontWeight.semibold as '600',
        },
        headerShadowVisible: false,
        contentStyle: {
            backgroundColor: colors.background,
        },
        animation: 'slide_from_right' as const,
    }), [colors]);

    return (
        <NavigationContainer theme={navigationTheme}>
            <Stack.Navigator
                initialRouteName="Home"
                screenOptions={screenOptions}
            >
                <Stack.Screen
                    name="Home"
                    component={HomeScreen}
                    options={{
                        headerShown: false, // HomeScreen has its own header
                    }}
                />
                <Stack.Screen
                    name="NoteEditor"
                    component={NoteEditorScreen}
                    options={{
                        title: 'Note',
                        presentation: 'card',
                    }}
                />
                <Stack.Screen
                    name="Settings"
                    component={SettingsScreen}
                    options={{
                        headerShown: false, // SettingsScreen has its own header
                        presentation: 'card',
                    }}
                />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
