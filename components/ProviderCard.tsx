import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { getDistrictLabel } from '@/lib/locations';
import type { Provider } from '@/lib/types';

interface ProviderCardProps {
  provider: Provider;
  onPress: () => void;
  onBook: () => void;
}

export function formatUzs(amount: number): string {
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function ProviderCard({ provider, onPress, onBook }: ProviderCardProps) {
  const { lang, t } = useI18n();
  const initials = provider.fullName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const bioText =
    typeof provider.bio === 'string'
      ? provider.bio
      : provider.bio[lang] ?? provider.bio.uz;

  return (
    <View style={styles.card}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.cardBody, pressed && styles.cardPressed]}
      >
        <View style={styles.topRow}>
          <View style={[styles.avatar, { backgroundColor: provider.avatarColor }]}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>

          <View style={styles.mainInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.name} numberOfLines={1}>
                {provider.fullName}
              </Text>
              {provider.isVerified && (
                <Ionicons name="checkmark-circle" size={16} color={THEME.primary} />
              )}
            </View>

            <Text style={styles.metaText}>
              {t(`categories.${provider.category}`)} · {getDistrictLabel(provider.district, lang)}
            </Text>

            <View style={styles.ratingRow}>
              <Ionicons name="star" size={14} color={THEME.warning} />
              <Text style={styles.ratingValue}>{provider.ratingAvg.toFixed(1)}</Text>
              <Text style={styles.reviewsCount}>
                ({provider.reviewsCount} {t('common.reviews')})
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              provider.isAvailable ? styles.statusAvailable : styles.statusBusy,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: provider.isAvailable ? THEME.success : THEME.textMuted },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: provider.isAvailable ? THEME.success : THEME.textMuted },
              ]}
            >
              {provider.isAvailable ? t('common.available') : t('common.busy')}
            </Text>
          </View>
        </View>

        <Text style={styles.bio} numberOfLines={2}>
          {bioText}
        </Text>
      </Pressable>

      <View style={styles.footerRow}>
        <View>
          <Text style={styles.priceLabel}>{t('common.from')}</Text>
          <Text style={styles.priceValue}>
            {formatUzs(provider.hourlyRateUzs)} {t('common.currency')}{' '}
            <Text style={styles.priceUnit}>{t('common.perHour')}</Text>
          </Text>
        </View>

        <Pressable
          onPress={onBook}
          style={({ pressed }) => [styles.bookBtn, pressed && styles.bookBtnPressed]}
        >
          <Text style={styles.bookBtnText}>{t('home.bookNow')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 12,
    shadowColor: THEME.shadowColor,
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  cardPressed: {
    opacity: 0.9,
  },
  cardBody: {
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  mainInfo: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.text,
    flexShrink: 1,
  },
  metaText: {
    fontSize: 13,
    color: THEME.textSecondary,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  ratingValue: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.text,
  },
  reviewsCount: {
    fontSize: 12,
    color: THEME.textMuted,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusAvailable: {
    backgroundColor: THEME.successSoft,
  },
  statusBusy: {
    backgroundColor: THEME.surfaceMuted,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  bio: {
    fontSize: 13.5,
    lineHeight: 19,
    color: THEME.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: THEME.surfaceMuted,
  },
  priceLabel: {
    fontSize: 11,
    color: THEME.textMuted,
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.text,
  },
  priceUnit: {
    fontSize: 12,
    fontWeight: '500',
    color: THEME.textMuted,
  },
  bookBtn: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 40,
    justifyContent: 'center',
  },
  bookBtnPressed: {
    opacity: 0.9,
  },
  bookBtnText: {
    color: THEME.primaryText,
    fontSize: 13.5,
    fontWeight: '600',
  },
});

