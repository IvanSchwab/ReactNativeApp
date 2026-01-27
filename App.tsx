/**
 * QuickNotes App Entry Point
 */
import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppNavigator } from './src/navigation';
import { ThemeProvider, I18nProvider, SupabaseProvider, useTheme } from './src/contexts';
import { getColors } from './src/constants/theme';

/**
 * Inner app component that has access to theme and Supabase contexts
 */
function AppContent() {
  const { isDark } = useTheme();
  const colors = getColors(isDark);

  return (
    <SupabaseProvider>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <SafeAreaProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} />
          <AppNavigator />
        </SafeAreaProvider>
      </View>
    </SupabaseProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AppContent />
      </I18nProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
