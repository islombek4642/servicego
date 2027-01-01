import React from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { useThemeMode } from '@/lib/theme';

const HERO_BANNER_IMG = require('@/assets/images/hero-banner.jpg');
const PROMO_CHAT_IMG = require('@/assets/images/promo-chat.jpg');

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
      image: HERO_BANNER_IMG,
      darkLeftPhoto: true,
      ctaBg: colors.accent,
      ctaFg: colors.accentInk,
      onPress: () => router.push('/become-pro' as Href),
    },
    {
      id: 'fast-chat',
      title: t('brand.promo2Title'),
      sub: t('brand.promo2Sub'),
      cta: t('brand.promo2Cta'),
      image: PROMO_CHAT_IMG,
      darkLeftPhoto: false,
      ctaBg: '#FFFFFF',
      ctaFg: '#111111',
      onPress: () => {
        onBrowsePros?.();
        router.push('/requests' as Href);
      },
    },
  ];

  const renderCard = (b: (typeof banners)[number], mobile: boolean) => (
    <Pressable
      key={b.id}
      onPress={b.onPress}
      style={({ pressed }) => [
        styles.cardWrap,
        mobile ? styles.cardMobile : styles.cardDesktop,
        {
          borderColor: colors.line,
          backgroundColor: b.darkLeftPhoto ? '#081326' : '#111111',
        },
        Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
        pressed && { opacity: 0.92 },
      ]}
    >
      {b.darkLeftPhoto ? (
        <Image
          source={b.image}
          resizeMode="contain"
          style={
            Platform.OS === 'web'
              ? ([
                  styles.rightFitImg,
                  { objectFit: 'contain', objectPosition: 'right center' },
                ] as unknown as object)
              : styles.rightFitImg
          }
        />
      ) : (
        <Image source={b.image} resizeMode="cover" style={StyleSheet.absoluteFill} />
      )}

      <View
        style={[
          styles.scrim,
          b.darkLeftPhoto && styles.scrimClear,
          Platform.OS === 'web'
            ? ({
                backgroundImage: b.darkLeftPhoto
                  ? 'linear-gradient(90deg, rgba(8, 19, 38, 0.92) 0%, rgba(8, 19, 38, 0.72) 52%, rgba(8, 19, 38, 0.22) 100%)'
                  : 'linear-gradient(90deg, rgba(10, 12, 18, 0.86) 0%, rgba(10, 12, 18, 0.68) 60%, rgba(10, 12, 18, 0.45) 100%)',
              } as unknown as object)
            : undefined,
        ]}
      >
        <View style={{ gap: 4, maxWidth: b.darkLeftPhoto ? '58%' : '88%' }}>
          <Text style={styles.title} numberOfLines={2}>
            {b.title}
          </Text>
          <Text style={styles.sub} numberOfLines={2}>
            {b.sub}
          </Text>
        </View>
        <View style={[styles.ctaPill, { backgroundColor: b.ctaBg }]}>
          <Text style={[styles.ctaText, { color: b.ctaFg }]}>{b.cta}</Text>
          <Ionicons name="arrow-forward" size={13} color={b.ctaFg} />
        </View>
      </View>
    </Pressable>
  );

  if (isDesktop) {
    return <View style={styles.desktopRow}>{banners.map((b) => renderCard(b, false))}</View>;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.mobileTrack}
    >
      {banners.map((b) => renderCard(b, true))}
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
  cardWrap: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    height: 156,
    position: 'relative',
  },
  cardDesktop: {
    flex: 1,
    height: 156,
  },
  cardMobile: {
    width: 300,
    height: 144,
  },
  rightFitImg: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '65%',
    height: '100%',
  },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 18, 0.7)',
    padding: 16,
    justifyContent: 'space-between',
    zIndex: 1,
  },
  scrimClear: {
    backgroundColor: 'rgba(8, 19, 38, 0.42)',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sub: {
    fontSize: 12.5,
    lineHeight: 17.5,
    color: 'rgba(255, 255, 255, 0.88)',
  },
  ctaPill: {
    alignSelf: 'flex-start',
    borderRadius: 9999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
