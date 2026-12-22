import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { THEME } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { useAppData } from '@/lib/store';

export function WebTopNav() {
  const { t } = useI18n();
  const { isSupabaseLive } = useAppData();
  const pathname = usePathname();
  const router = useRouter();

  const navItems: { label: string; href: '/' | '/requests' | '/provider' | '/profile'; match: string[] }[] = [
    { label: t('tabs.explore'), href: '/', match: ['/', '/index'] },
    { label: t('tabs.requests'), href: '/requests', match: ['/requests'] },
    { label: t('tabs.provider'), href: '/provider', match: ['/provider'] },
    { label: t('tabs.profile'), href: '/profile', match: ['/profile'] },
  ];

  return (
    <View style={styles.bar}>
      <View style={styles.inner}>
        <Pressable onPress={() => router.push('/')} style={styles.brand}>
          <View style={styles.logoMark}>
            <Ionicons name="flash" size={18} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.brandText}>{t('app.name')}</Text>
            <Text style={styles.statusText}>
              {isSupabaseLive ? t('common.supabaseConnected') : t('common.demoMode')}
            </Text>
          </View>
        </Pressable>

        <View style={styles.navLinks}>
          {navItems.map((item) => {
            const active =
              item.match.includes(pathname) ||
              (item.href === '/' && pathname.startsWith('/provider/'));
            return (
              <Pressable
                key={item.href}
                onPress={() => router.push(item.href)}
                style={[styles.navBtn, active && styles.navBtnActive]}
              >
                <Text style={[styles.navText, active && styles.navTextActive]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <LanguageSwitcher />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: THEME.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    paddingHorizontal: 24,
  },
  inner: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: THEME.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandText: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.text,
  },
  statusText: {
    fontSize: 11,
    color: THEME.textMuted,
  },
  navLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  navBtnActive: {
    backgroundColor: THEME.primarySoft,
  },
  navText: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  navTextActive: {
    color: THEME.primary,
  },
});

