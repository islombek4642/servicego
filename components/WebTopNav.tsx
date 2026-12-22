import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { THEME } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

export function WebTopNav() {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();

  const navItems: {
    label: string;
    href: '/' | '/requests' | '/reports' | '/provider' | '/profile';
    match: string[];
  }[] = [
    { label: t('tabs.explore'), href: '/', match: ['/', '/index'] },
    { label: t('tabs.requests'), href: '/requests', match: ['/requests'] },
    { label: t('tabs.reports'), href: '/reports', match: ['/reports'] },
    { label: t('tabs.provider'), href: '/provider', match: ['/provider'] },
    { label: t('tabs.profile'), href: '/profile', match: ['/profile'] },
  ];

  return (
    <View style={styles.outer}>
      <View style={styles.bar}>
        <Pressable onPress={() => router.push('/')} style={styles.brand}>
          <View style={styles.logoMark}>
            <Ionicons name="flash" size={16} color="#FFFFFF" />
          </View>
          <Text style={styles.brandText}>{t('app.name')}</Text>
        </Pressable>

        <View style={styles.navLinks}>
          {navItems.map((item) => {
            const active =
              item.match.includes(pathname) ||
              (item.href === '/' && pathname.startsWith('/provider/'));
            return (
              <Pressable
                key={item.href}
                onPress={() => router.push(item.href as never)}
                style={[styles.navBtn, active && styles.navBtnActive]}
              >
                <Text style={[styles.navText, active && styles.navTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.rightActions}>
          <LanguageSwitcher />
          <Pressable onPress={() => router.push('/provider')} style={styles.newBtn}>
            <Text style={styles.newBtnText}>{t('reports.newAction')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: THEME.bg,
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 6,
  },
  bar: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    height: 60,
    backgroundColor: THEME.surface,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 4,
  },
  logoMark: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    backgroundColor: '#111111',
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandText: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.text,
    letterSpacing: -0.3,
  },
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
  },
  navBtnActive: {
    backgroundColor: '#111111',
  },
  navText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: THEME.textMuted,
  },
  navTextActive: {
    color: '#FFFFFF',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  newBtn: {
    backgroundColor: '#111111',
    borderRadius: 9999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  newBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});
