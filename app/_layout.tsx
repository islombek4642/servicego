import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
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
  const pathname = usePathname();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0.15);
    Animated.timing(progress, {
      toValue: 1,
      duration: 280,
      useNativeDriver: false,
    }).start(() => {
      progress.setValue(0);
    });
  }, [pathname, progress]);

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          height: 2.5,
          width: barWidth,
          backgroundColor: colors.accent,
          zIndex: 999,
        }}
      />
      {isDesktop && <WebTopNav />}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="category/[key]" options={{ headerShown: false }} />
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
