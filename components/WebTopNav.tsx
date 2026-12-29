import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BrandMark } from '@/components/BrandMark';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import { useI18n } from '@/lib/i18n';

export function WebTopNav() {
  const { t } = useI18n();
  const { myProviderId } = useAppData();
  const { mode, colors, toggleTheme } = useThemeMode();
  const pathname = usePathname();
  const router = useRouter();

  const navItems: {
    label: string;
    href: '/' | '/requests' | '/become-pro' | '/profile';
    match: string[];
  }[] = [
    { label: t('tabs.explore'), href: '/', match: ['/', '/index'] },
    { label: t('tabs.requests'), href: '/requests', match: ['/requests'] },
    {
      label: myProviderId ? t('tabs.proProfile') : t('tabs.provider'),
      href: '/become-pro',
      match: ['/become-pro'],
    },
    {
      label: t('tabs.profile'),
      href: '/profile',
      match: ['/profile', '/admin', '/legal/privacy', '/legal/terms'],
    },
  ];

  const activeIndex = Math.max(
    0,
    navItems.findIndex(
      (item) =>
        item.match.includes(pathname) ||
        (item.href === '/' && pathname.startsWith('/provider/'))
    )
  );

  const [layouts, setLayouts] = useState<Record<number, { x: number; width: number }>>({});
  const pillX = useRef(new Animated.Value(6)).current;
  const pillW = useRef(new Animated.Value(90)).current;
  const initialized = useRef(false);

  const themeSpin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const target = layouts[activeIndex];
    if (!target) return;
    if (!initialized.current) {
      pillX.setValue(target.x);
      pillW.setValue(target.width);
      initialized.current = true;
      return;
    }
    Animated.parallel([
      Animated.timing(pillX, {
        toValue: target.x,
        duration: 210,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
        useNativeDriver: false,
      }),
      Animated.timing(pillW, {
        toValue: target.width,
        duration: 210,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
        useNativeDriver: false,
      }),
    ]).start();
  }, [activeIndex, layouts, pillW, pillX]);

  const handleToggleTheme = (e: { nativeEvent?: { pageX?: number; pageY?: number } }) => {
    themeSpin.setValue(0);
    Animated.timing(themeSpin, {
      toValue: 1,
      duration: 380,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
    const x = e?.nativeEvent?.pageX;
    const y = e?.nativeEvent?.pageY;
    toggleTheme(typeof x === 'number' && typeof y === 'number' ? { x, y } : undefined);
  };

  const rotate = themeSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const scale = themeSpin.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0.82, 1],
  });

  const activeLayout = layouts[activeIndex];

  return (
    <View style={[styles.outer, { backgroundColor: colors.bg }]}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.push('/')} style={styles.brand}>
          <BrandMark size={32} />
          <View>
            <Text style={[styles.brandText, { color: colors.ink }]}>{t('app.name')}</Text>
            <Text style={[styles.brandSub, { color: colors.muted }]}>Uzbekistan</Text>
          </View>
        </Pressable>

        <View
          style={[
            styles.navPillWrap,
            { backgroundColor: colors.raised, borderColor: colors.line },
            Platform.OS === 'web' ? { boxShadow: colors.pillShadow } : undefined,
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
                    transform: [{ translateX: activeLayout.x - 6 }],
                    transitionProperty: 'transform, width, background-color',
                    transitionDuration: '280ms',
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
          {navItems.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <Pressable
                key={item.href}
                onLayout={(e) => {
                  const { x, width } = e.nativeEvent.layout;
                  setLayouts((prev) => {
                    if (prev[idx]?.x === x && prev[idx]?.width === width) return prev;
                    return { ...prev, [idx]: { x, width } };
                  });
                }}
                onPress={() => router.push(item.href as never)}
                style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
                  styles.navBtn,
                  pressed && { transform: [{ scale: 0.97 }] },
                  hovered && !active && { opacity: 0.9 },
                ]}
              >
                {({ hovered }: { hovered?: boolean }) => (
                  <Text
                    style={[
                      styles.navText,
                      {
                        color: active ? colors.accentInk : hovered ? colors.ink : colors.muted,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.rightActions}>
          <Pressable
            onPress={handleToggleTheme}
            style={[
              styles.iconCircle,
              { backgroundColor: colors.raised, borderColor: colors.line },
              Platform.OS === 'web' ? { boxShadow: colors.pillShadow } : undefined,
            ]}
            accessibilityLabel="Toggle theme"
          >
            <Animated.View style={{ transform: [{ rotate }, { scale }] }}>
              <Ionicons
                name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={18}
                color={colors.ink}
              />
            </Animated.View>
          </Pressable>
          <LanguageSwitcher />
          <Pressable
            onPress={() => router.push('/become-pro')}
            style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
              styles.newBtn,
              { backgroundColor: colors.accent },
              hovered && { opacity: 0.9 },
              pressed && { transform: [{ scale: 0.98 }] },
            ]}
          >
            <Text style={[styles.newBtnText, { color: colors.accentInk }]}>
              {myProviderId ? t('tabs.proProfile') : t('tabs.provider')}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 10,
  },
  bar: {
    width: '100%',
    maxWidth: 1480,
    alignSelf: 'center',
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandText: {
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 20,
  },
  brandSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  navPillWrap: {
    position: 'relative',
    height: 54,
    padding: 6,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  slidingPill: {
    position: 'absolute',
    top: 6,
    left: 6,
    height: 40,
    borderRadius: 9999,
  },
  navBtn: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  navText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 9999,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newBtn: {
    height: 42,
    borderRadius: 9999,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});
