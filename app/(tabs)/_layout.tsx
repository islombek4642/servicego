import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

interface FloatingTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  descriptors: Record<string, { options: { title?: string } }>;
}
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';

const TAB_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'search-outline',
  requests: 'receipt-outline',
  provider: 'construct-outline',
  profile: 'person-outline',
};

function FloatingTabBar({ state, descriptors }: FloatingTabBarProps) {
  const { colors } = useThemeMode();
  const { isDesktop } = useResponsive();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [layouts, setLayouts] = useState<Record<number, { x: number; width: number }>>({});
  const pillX = useRef(new Animated.Value(5)).current;
  const pillW = useRef(new Animated.Value(70)).current;
  const init = useRef(false);

  const activeIdx = state.index;

  useEffect(() => {
    const target = layouts[activeIdx];
    if (!target) return;
    if (!init.current) {
      pillX.setValue(target.x);
      pillW.setValue(target.width);
      init.current = true;
      return;
    }
    Animated.parallel([
      Animated.timing(pillX, {
        toValue: target.x,
        duration: 260,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: false,
      }),
      Animated.timing(pillW, {
        toValue: target.width,
        duration: 260,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: false,
      }),
    ]).start();
  }, [activeIdx, layouts, pillW, pillX]);

  if (isDesktop) return null;

  const activeLayout = layouts[activeIdx];

  return (
    <View
      pointerEvents="box-none"
      style={[styles.outer, { bottom: Math.max(12, insets.bottom + 8) }]}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.raised,
            borderColor: colors.line,
          },
          Platform.OS === 'web'
            ? { boxShadow: colors.pillShadow }
            : {
                shadowColor: colors.ink,
                shadowOpacity: 0.16,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 6 },
                elevation: 8,
              },
        ]}
      >
        {activeLayout &&
          (Platform.OS === 'web' ? (
            <View
              pointerEvents="none"
              style={[
                styles.slidingPill,
                {
                  backgroundColor: colors.accent,
                  width: activeLayout.width,
                  transform: [{ translateX: activeLayout.x - 5 }],
                  transitionProperty: 'transform, width, background-color',
                  transitionDuration: '260ms',
                  transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                },
              ]}
            />
          ) : (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingPill,
                {
                  backgroundColor: colors.accent,
                  left: pillX,
                  width: pillW,
                },
              ]}
            />
          ))}

        {state.routes.map((route, idx) => {
          const { options } = descriptors[route.key];
          const label = options.title ?? route.name;
          const focused = idx === activeIdx;
          const iconName = TAB_ICONS[route.name] ?? 'ellipse-outline';

          return (
            <Pressable
              key={route.key}
              onLayout={(e) => {
                const { x, width } = e.nativeEvent.layout;
                setLayouts((prev) =>
                  prev[idx]?.x === x && prev[idx]?.width === width
                    ? prev
                    : { ...prev, [idx]: { x, width } }
                );
              }}
              onPress={() => {
                if (!focused) {
                  const href = route.name === 'index' ? '/' : `/${route.name}`;
                  router.push(href as never);
                }
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              style={[styles.tabBtn, { flex: focused ? 1.45 : 0.85 }]}
            >
              <Ionicons
                name={iconName}
                size={19}
                color={focused ? colors.accentInk : colors.muted}
              />
              {focused && (
                <Text
                  style={[
                    styles.tabLabel,
                    { color: colors.accentInk },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const { t } = useI18n();
  const { colors } = useThemeMode();
  const { myProviderId } = useAppData();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...(props as unknown as FloatingTabBarProps)} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.bg },
        }}
      >
        <Tabs.Screen name="index" options={{ title: t('tabs.explore') }} />
        <Tabs.Screen name="requests" options={{ title: t('tabs.requests') }} />
        <Tabs.Screen
          name="provider"
          options={{ title: myProviderId ? t('tabs.proProfile') : t('tabs.provider') }}
        />
        <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    maxWidth: 480,
    height: 62,
    padding: 5,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  slidingPill: {
    position: 'absolute',
    top: 5,
    left: 5,
    height: 50,
    borderRadius: 9999,
  },
  tabBtn: {
    flex: 1,
    height: 50,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
