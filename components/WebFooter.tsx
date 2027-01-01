import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { FontAwesome5, Ionicons } from '@expo/vector-icons';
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
          <View style={styles.socialRow}>
            <Pressable
              onPress={() => Linking.openURL('https://t.me/xamidullayev_i')}
              style={[styles.socialBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <FontAwesome5 name="telegram-plane" size={14} color="#229ED9" />
              <Text style={[styles.socialText, { color: colors.ink }]}>@xamidullayev_i</Text>
            </Pressable>
            <Pressable
              onPress={() => Linking.openURL('https://instagram.com/xamidullayev.i')}
              style={[styles.socialBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <Ionicons name="logo-instagram" size={15} color="#E4405F" />
              <Text style={[styles.socialText, { color: colors.ink }]}>@xamidullayev.i</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.linksWrap, !isDesktop && styles.linksWrapMobile]}>
          <View style={[styles.linkGroup, !isDesktop && styles.linkGroupMobile]}>
            <Text style={[styles.groupTitle, { color: colors.ink }]}>
              {t('brand.footerPlatform')}
            </Text>
            <Pressable onPress={() => router.push('/' as Href)}>
              <Text style={[styles.link, { color: colors.muted }]}>{t('tabs.explore')}</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/become-pro' as Href)}>
              <Text style={[styles.link, { color: colors.muted }]}>{t('tabs.provider')}</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/reviews' as Href)}>
              <Text style={[styles.link, { color: colors.muted }]}>{t('v1.allReviews')}</Text>
            </Pressable>
          </View>

          <View style={[styles.linkGroup, !isDesktop && styles.linkGroupMobile]}>
            <Text style={[styles.groupTitle, { color: colors.ink }]}>{t('legal.title')}</Text>
            <Pressable onPress={() => router.push('/legal/privacy' as Href)}>
              <Text style={[styles.link, { color: colors.muted }]}>{t('legal.privacy')}</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/legal/terms' as Href)}>
              <Text style={[styles.link, { color: colors.muted }]}>{t('legal.terms')}</Text>
            </Pressable>
          </View>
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
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 9999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  socialText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  linksWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 56,
    paddingTop: 2,
  },
  linksWrapMobile: {
    width: '100%',
    gap: 24,
    paddingTop: 4,
  },
  linkGroup: {
    gap: 10,
    minWidth: 130,
  },
  linkGroupMobile: {
    flex: 1,
    minWidth: 0,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  link: {
    fontSize: 13.5,
    fontWeight: '500',
    lineHeight: 20,
  },
});

