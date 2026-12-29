import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { BrandMark } from '@/components/BrandMark';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { useThemeMode } from '@/lib/theme';

export function WebFooter() {
  const router = useRouter();
  const { t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();

  if (Platform.OS !== 'web') return null;

  return (
    <View style={[styles.wrap, { borderTopColor: colors.line }]}>
      <View style={[styles.row, !isDesktop && styles.rowMobile]}>
        <View style={styles.brandCol}>
          <View style={styles.brandHeader}>
            <BrandMark size={28} />
            <Text style={[styles.brandName, { color: colors.ink }]}>{t('app.name')}</Text>
          </View>
          <Text style={[styles.desc, { color: colors.muted }]}>{t('brand.footerDesc')}</Text>
          <Text style={[styles.copy, { color: colors.muted }]}>
            support@servicego.uz · © {new Date().getFullYear()} Service Go
          </Text>
        </View>

        <View style={styles.linksCol}>
          <Pressable onPress={() => router.push('/' as Href)}>
            <Text style={[styles.link, { color: colors.ink }]}>{t('tabs.explore')}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/become-pro' as Href)}>
            <Text style={[styles.link, { color: colors.ink }]}>{t('tabs.provider')}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/reviews' as Href)}>
            <Text style={[styles.link, { color: colors.ink }]}>{t('v1.allReviews')}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/legal/privacy' as Href)}>
            <Text style={[styles.link, { color: colors.muted }]}>{t('legal.privacy')}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/legal/terms' as Href)}>
            <Text style={[styles.link, { color: colors.muted }]}>{t('legal.terms')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 1,
    paddingTop: 24,
    paddingBottom: 16,
    marginTop: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 24,
  },
  rowMobile: {
    flexDirection: 'column',
  },
  brandCol: {
    flex: 1,
    gap: 8,
    maxWidth: 360,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '800',
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
  },
  copy: {
    fontSize: 12,
    marginTop: 4,
  },
  linksCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    alignItems: 'center',
  },
  link: {
    fontSize: 13.5,
    fontWeight: '600',
  },
});

