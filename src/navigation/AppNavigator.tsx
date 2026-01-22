/**
 * App Navigator
 * Main navigation configuration using React Navigation
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { colors, typography } from '../constants/theme';
import { RootStackParamList } from '../types';
import { HomeScreen, NoteEditorScreen } from '../screens';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Default screen options for consistent styling
 */
const screenOptions = {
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
};

export default function AppNavigator() {
    return (
        <NavigationContainer>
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
            </Stack.Navigator>
        </NavigationContainer>
    );
}
