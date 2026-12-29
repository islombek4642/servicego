import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WebTopNav } from '@/components/WebTopNav';
import { useResponsive } from '@/hooks/useResponsive';
import { I18nProvider } from '@/lib/i18n';
import { AppDataProvider } from '@/lib/store';
import { ThemeModeProvider, useThemeMode } from '@/lib/theme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { mode, colors } = useThemeMode();
  const { isDesktop } = useResponsive();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      {isDesktop && <WebTopNav />}
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="provider/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="become-pro" options={{ headerShown: false }} />
        <Stack.Screen name="reviews" options={{ headerShown: false }} />
        <Stack.Screen name="admin" options={{ headerShown: false }} />
        <Stack.Screen name="legal/privacy" options={{ headerShown: false }} />
        <Stack.Screen name="legal/terms" options={{ headerShown: false }} />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeModeProvider>
        <I18nProvider>
          <AppDataProvider>
            <RootNavigator />
          </AppDataProvider>
        </I18nProvider>
      </ThemeModeProvider>
    </SafeAreaProvider>
  );
}
