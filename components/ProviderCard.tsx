import React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useI18n } from '@/lib/i18n';
import { getDistrictLabel } from '@/lib/locations';
import { getCategoryLabel } from '@/lib/mockData';
import { useThemeMode } from '@/lib/theme';
import type { Provider } from '@/lib/types';

interface ProviderCardProps {
  provider: Provider;
  distanceKm?: number | null;
  compact?: boolean;
  onPress: () => void;
  onBook: () => void;
}

export function formatUzs(amount: number): string {
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function ProviderCard({ provider, distanceKm, compact, onPress, onBook }: ProviderCardProps) {
  const { lang, t } = useI18n();
  const { colors } = useThemeMode();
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

  if (compact) {
    return (
      <View
        style={[
          styles.compactCard,
          { backgroundColor: colors.card, borderColor: colors.line },
          Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
        ]}
      >
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [styles.compactBody, pressed && styles.cardPressed]}
        >
          <View style={styles.compactAvatarWrap}>
            {provider.avatarUrl ? (
              <Image
                source={{ uri: provider.avatarUrl }}
                style={[styles.compactAvatar, { backgroundColor: colors.well }]}
              />
            ) : (
              <View style={[styles.compactAvatar, { backgroundColor: colors.accent }]}>
                <Text style={[styles.compactAvatarText, { color: colors.accentInk }]}>{initials}</Text>
              </View>
            )}
            <View
              style={[
                styles.compactAvailDot,
                {
                  backgroundColor: provider.isAvailable ? colors.up : colors.muted,
                  borderColor: colors.card,
                },
              ]}
            />
          </View>

          <View style={styles.compactNameRow}>
            <Text style={[styles.compactName, { color: colors.ink }]} numberOfLines={1}>
              {provider.fullName}
            </Text>
            {(provider.isVerified || provider.verificationStatus === 'verified') && (
              <Ionicons name="checkmark-circle" size={14} color={colors.accent} />
            )}
          </View>

          <Text style={[styles.compactMeta, { color: colors.muted }]} numberOfLines={1}>
            {getCategoryLabel(provider.category, t)} · {getDistrictLabel(provider.district, lang)}
          </Text>

          <View style={styles.compactStatsRow}>
            <Ionicons name="star" size={12} color={colors.warn} />
            <Text style={[styles.compactRating, styles.tabular, { color: colors.ink }]}>
              {provider.ratingAvg.toFixed(1)}
            </Text>
            <Text style={[styles.compactPrice, styles.tabular, { color: colors.muted }]} numberOfLines={1}>
              · {formatUzs(provider.hourlyRateUzs)} {t('common.currency')}
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={onBook}
          style={({ pressed }) => [
            styles.compactBookBtn,
            { backgroundColor: colors.accent },
            pressed && { opacity: 0.9 },
          ]}
        >
          <Text style={[styles.compactBookText, { color: colors.accentInk }]} numberOfLines={1}>
            {t('brand.contactPro')}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.line },
        Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
      ]}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.cardBody, pressed && styles.cardPressed]}
      >
        <View style={styles.topRow}>
          {provider.avatarUrl ? (
            <Image
              source={{ uri: provider.avatarUrl }}
              style={[styles.avatar, { backgroundColor: colors.well }]}
            />
          ) : (
            <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
              <Text style={[styles.avatarText, { color: colors.accentInk }]}>{initials}</Text>
            </View>
          )}

          <View style={styles.mainInfo}>
            <View style={styles.nameRow}>
              <Text style={[styles.name, { color: colors.ink }]} numberOfLines={1}>
                {provider.fullName}
              </Text>
              {(provider.isVerified || provider.verificationStatus === 'verified') && (
                <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
              )}
              {provider.isFeatured && (
                <View style={[styles.topBadge, { backgroundColor: colors.accent }]}>
                  <Ionicons name="flash" size={10} color={colors.accentInk} />
                  <Text style={[styles.topBadgeText, { color: colors.accentInk }]}>
                    {t('v1.topBadge')}
                  </Text>
                </View>
              )}
            </View>

            <Text style={[styles.metaText, { color: colors.muted }]}>
              {getCategoryLabel(provider.category, t)} · {getDistrictLabel(provider.district, lang)}
              {distanceKm != null ? ` · ${distanceKm.toFixed(1)} ${t('v1.kmAway')}` : ''}
            </Text>

            <View style={styles.ratingRow}>
              <Ionicons name="star" size={13} color={colors.ink} />
              <Text style={[styles.ratingValue, styles.tabular, { color: colors.ink }]}>
                {provider.ratingAvg.toFixed(1)}
              </Text>
              <Text style={[styles.reviewsCount, styles.tabular, { color: colors.muted }]}>
                ({provider.reviewsCount} {t('common.reviews')})
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.statusBadge,
              { backgroundColor: provider.isAvailable ? colors.upSoft : colors.well },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: provider.isAvailable ? colors.up : colors.muted },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: provider.isAvailable ? colors.up : colors.muted },
              ]}
            >
              {provider.isAvailable ? t('common.available') : t('common.busy')}
            </Text>
          </View>
        </View>

        <Text style={[styles.bio, { color: colors.muted }]} numberOfLines={2}>
          {bioText}
        </Text>

        {provider.skills.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {provider.skills.slice(0, 2).map((skill) => (
              <View
                key={skill}
                style={{
                  backgroundColor: colors.raised,
                  borderColor: colors.line,
                  borderWidth: 1,
                  borderRadius: 9999,
                  paddingHorizontal: 9,
                  paddingVertical: 3,
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.muted }}>
                  {skill}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Pressable>

      <View style={[styles.footerRow, { borderTopColor: colors.line }]}>
        <View>
          <Text style={[styles.priceLabel, { color: colors.muted }]}>{t('common.from')}</Text>
          <Text style={[styles.priceValue, styles.tabular, { color: colors.ink }]}>
            {formatUzs(provider.hourlyRateUzs)} {t('common.currency')}{' '}
            <Text style={[styles.priceUnit, { color: colors.muted }]}>{t('common.perHour')}</Text>
          </Text>
        </View>

        <Pressable
          onPress={onBook}
          style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
            styles.bookBtn,
            { backgroundColor: colors.accent },
            hovered && { opacity: 0.9 },
            pressed && { transform: [{ scale: 0.98 }] },
          ]}
        >
          <Text style={[styles.bookBtnText, { color: colors.accentInk }]}>{t('home.bookNow')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    gap: 12,
  },
  cardPressed: {
    opacity: 0.88,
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
    width: 46,
    height: 46,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  mainInfo: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  topBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  topBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  metaText: {
    fontSize: 13,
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
  },
  reviewsCount: {
    fontSize: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9999,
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
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  priceLabel: {
    fontSize: 11,
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  priceUnit: {
    fontSize: 12,
    fontWeight: '500',
  },
  bookBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9999,
    minHeight: 38,
    justifyContent: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  bookBtnPressed: {
    opacity: 0.88,
  },
  bookBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  compactCard: {
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    gap: 10,
    justifyContent: 'space-between',
  },
  compactBody: {
    alignItems: 'center',
    gap: 5,
  },
  compactAvatarWrap: {
    position: 'relative',
    marginBottom: 2,
  },
  compactAvatar: {
    width: 54,
    height: 54,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compactAvatarText: {
    fontSize: 17,
    fontWeight: '800',
  },
  compactAvailDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 12,
    height: 12,
    borderRadius: 9999,
    borderWidth: 2,
  },
  compactNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    maxWidth: '100%',
  },
  compactName: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
  compactMeta: {
    fontSize: 11.5,
    textAlign: 'center',
  },
  compactStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    marginTop: 1,
  },
  compactRating: {
    fontSize: 12,
    fontWeight: '700',
  },
  compactPrice: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  compactBookBtn: {
    borderRadius: 9999,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactBookText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});
