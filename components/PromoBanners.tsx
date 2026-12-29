import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { useThemeMode } from '@/lib/theme';

interface PromoBannersProps {
  onBrowsePros?: () => void;
}

export function PromoBanners({ onBrowsePros }: PromoBannersProps) {
  const router = useRouter();
  const { t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();

  const banners = [
    {
      id: 'pro-zero',
      title: t('brand.promo1Title'),
      sub: t('brand.promo1Sub'),
      cta: t('brand.promo1Cta'),
      icon: 'flash' as const,
      bg: colors.accent,
      fg: colors.accentInk,
      subFg: colors.accentInk,
      ctaBg: colors.accentInk,
      ctaFg: colors.accent,
      onPress: () => router.push('/become-pro' as Href),
    },
    {
      id: 'fast-chat',
      title: t('brand.promo2Title'),
      sub: t('brand.promo2Sub'),
      cta: t('brand.promo2Cta'),
      icon: 'chatbubbles' as const,
      bg: colors.card,
      fg: colors.ink,
      subFg: colors.muted,
      ctaBg: colors.well,
      ctaFg: colors.ink,
      onPress: () => onBrowsePros?.(),
    },
  ];

  if (isDesktop) {
    return (
      <View style={styles.desktopRow}>
        {banners.map((b) => (
          <Pressable
            key={b.id}
            onPress={b.onPress}
            style={({ pressed }) => [
              styles.card,
              styles.cardDesktop,
              { backgroundColor: b.bg, borderColor: colors.line },
              Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
              pressed && { opacity: 0.92 },
            ]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.title, { color: b.fg }]}>{b.title}</Text>
              <Text style={[styles.sub, { color: b.subFg, opacity: 0.88 }]} numberOfLines={2}>
                {b.sub}
              </Text>
              <View style={[styles.ctaPill, { backgroundColor: b.ctaBg }]}>
                <Text style={[styles.ctaText, { color: b.ctaFg }]}>{b.cta}</Text>
                <Ionicons name="arrow-forward" size={13} color={b.ctaFg} />
              </View>
            </View>
            <View style={[styles.artCircle, { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
              <Ionicons name={b.icon} size={28} color={b.fg} />
            </View>
          </Pressable>
        ))}
      </View>
    );
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.mobileTrack}
    >
      {banners.map((b) => (
        <Pressable
          key={b.id}
          onPress={b.onPress}
          style={[
            styles.card,
            styles.cardMobile,
            { backgroundColor: b.bg, borderColor: colors.line },
          ]}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.title, { color: b.fg }]} numberOfLines={1}>
              {b.title}
            </Text>
            <Text style={[styles.sub, { color: b.subFg, opacity: 0.88 }]} numberOfLines={2}>
              {b.sub}
            </Text>
            <View style={[styles.ctaPill, { backgroundColor: b.ctaBg }]}>
              <Text style={[styles.ctaText, { color: b.ctaFg }]}>{b.cta}</Text>
              <Ionicons name="arrow-forward" size={12} color={b.ctaFg} />
            </View>
          </View>
          <View style={[styles.artCircleSmall, { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
            <Ionicons name={b.icon} size={22} color={b.fg} />
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  desktopRow: {
    flexDirection: 'row',
    gap: 12,
  },
  mobileTrack: {
    gap: 10,
    paddingRight: 4,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  cardDesktop: {
    flex: 1,
  },
  cardMobile: {
    width: 288,
    padding: 14,
  },
  title: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  ctaPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  artCircle: {
    width: 58,
    height: 58,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  artCircleSmall: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
