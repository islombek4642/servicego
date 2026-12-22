import React, { useMemo, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { formatReviewDateTime } from '@/components/ReviewCarousel';
import { useInfiniteList } from '@/hooks/useInfiniteList';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { getCategoryLabel } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';

export default function AllReviewsScreen() {
  const { providerId } = useLocalSearchParams<{ providerId?: string | string[] }>();
  const targetProviderId = Array.isArray(providerId) ? providerId[0] : providerId;
  const router = useRouter();
  const { t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const { reviews, providers } = useAppData();

  const [selectedStar, setSelectedStar] = useState<number>(0);

  const targetProvider = useMemo(
    () => (targetProviderId ? providers.find((p) => p.id === targetProviderId) : undefined),
    [providers, targetProviderId]
  );

  const filtered = useMemo(() => {
    return reviews.filter((rev) => {
      if (targetProviderId && rev.providerId !== targetProviderId) return false;
      if (selectedStar > 0 && rev.rating !== selectedStar) return false;
      return true;
    });
  }, [reviews, selectedStar, targetProviderId]);

  const avgRating = useMemo(() => {
    if (filtered.length === 0) return 0;
    return filtered.reduce((acc, r) => acc + r.rating, 0) / filtered.length;
  }, [filtered]);

  const {
    visibleItems: visibleReviews,
    hasMore: hasMoreReviews,
    loadMore: loadMoreReviews,
    handleScroll,
  } = useInfiniteList(filtered, 10, `${targetProviderId ?? 'all'}|${selectedStar}`);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={200}
        contentContainerStyle={[
          styles.scroll,
          isDesktop && { paddingHorizontal: 28, paddingTop: 10, paddingBottom: 48 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer narrow style={styles.inner}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            hitSlop={8}
            style={styles.navBack}
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
            <Text style={[styles.navBackText, { color: colors.ink }]}>{t('common.back')}</Text>
          </Pressable>

          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.ink }]}>
                {targetProvider ? `${targetProvider.fullName} · ${t('v1.allReviews')}` : t('v1.allReviews')}
              </Text>
              <Text style={[styles.sub, { color: colors.muted }]}>
                {filtered.length > 0 ? `★ ${avgRating.toFixed(1)} · ` : ''}
                {filtered.length} {t('common.reviews')}
              </Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.starsFilterRow}
          >
            {[0, 5, 4, 3, 2, 1].map((star) => {
              const active = selectedStar === star;
              return (
                <Pressable
                  key={star}
                  onPress={() => setSelectedStar(star)}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active ? colors.accent : colors.card,
                      borderColor: active ? colors.accent : colors.line,
                    },
                  ]}
                >
                  {star > 0 && (
                    <Ionicons
                      name="star"
                      size={13}
                      color={active ? colors.accentInk : colors.ink}
                    />
                  )}
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: active ? colors.accentInk : colors.ink,
                    }}
                  >
                    {star === 0 ? t('common.all') : star}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {filtered.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={30} color={colors.muted} />
              <Text style={{ fontSize: 14, color: colors.muted }}>{t('providerDetail.noReviews')}</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {visibleReviews.map((rev) => {
                const provider = providers.find((p) => p.id === rev.providerId);
                const initials = rev.authorName
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')
                  .toUpperCase();

                return (
                  <View
                    key={rev.id}
                    style={[
                      styles.card,
                      { backgroundColor: colors.card, borderColor: colors.line },
                      Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
                    ]}
                  >
                    <View style={styles.cardTop}>
                      {rev.authorAvatarUrl ? (
                        <Image
                          source={{ uri: rev.authorAvatarUrl }}
                          style={[styles.avatar, { backgroundColor: colors.well }]}
                        />
                      ) : (
                        <View style={[styles.avatarFallback, { backgroundColor: colors.accent }]}>
                          <Text style={[styles.avatarText, { color: colors.accentInk }]}>{initials}</Text>
                        </View>
                      )}
                      <View style={{ flex: 1, gap: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Text style={[styles.authorName, { color: colors.ink }]} numberOfLines={1}>
                            {rev.authorName}
                          </Text>
                          {Boolean(rev.requestId) && (
                            <Ionicons name="checkmark-circle" size={13} color={colors.up} />
                          )}
                        </View>
                        <Text style={[styles.dateText, { color: colors.muted }]}>
                          {formatReviewDateTime(rev.createdAt)}
                        </Text>
                      </View>
                      <View style={[styles.ratingPill, { backgroundColor: colors.well }]}>
                        <Ionicons name="star" size={12} color={colors.ink} />
                        <Text style={[styles.ratingText, { color: colors.ink }]}>{rev.rating}.0</Text>
                      </View>
                    </View>

                    <Text style={[styles.comment, { color: colors.muted }]}>“{rev.comment}”</Text>

                    {provider && !targetProvider && (
                      <Pressable
                        onPress={() => router.push(`/provider/${provider.id}`)}
                        style={[styles.providerLink, { borderTopColor: colors.line }]}
                      >
                        <View style={[styles.miniAvatar, { backgroundColor: colors.accent }]}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: colors.accentInk }}>
                            {provider.fullName
                              .split(' ')
                              .slice(0, 2)
                              .map((p) => p[0])
                              .join('')
                              .toUpperCase()}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.providerName, { color: colors.ink }]} numberOfLines={1}>
                            {provider.fullName}
                          </Text>
                          <Text style={{ fontSize: 11.5, color: colors.muted }} numberOfLines={1}>
                            {getCategoryLabel(provider.category, t)}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={15} color={colors.muted} />
                      </Pressable>
                    )}
                  </View>
                );
              })}
            </View>
          )}
          {hasMoreReviews && (
            <Pressable
              onPress={loadMoreReviews}
              style={{
                alignSelf: 'center',
                paddingHorizontal: 18,
                paddingVertical: 10,
                borderRadius: 9999,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.line,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>
                +10 ({filtered.length - visibleReviews.length})
              </Text>
            </Pressable>
          )}
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 96 },
  inner: { gap: 14 },
  navBack: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 6 },
  navBackText: { fontSize: 15, fontWeight: '600' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sub: { fontSize: 13.5, marginTop: 2 },
  starsFilterRow: { gap: 8, paddingVertical: 2 },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
  },
  emptyCard: { borderRadius: 24, padding: 36, alignItems: 'center', gap: 10, borderWidth: 1 },
  list: { gap: 12 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  avatarFallback: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 13.5, fontWeight: '700' },
  authorName: { fontSize: 14.5, fontWeight: '700' },
  dateText: { fontSize: 11.5 },
  ratingPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9999 },
  ratingText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  comment: { fontSize: 13.5, lineHeight: 19 },
  providerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  miniAvatar: { width: 26, height: 26, borderRadius: 13, justifyContent: 'center', alignItems: 'center' },
  providerName: { fontSize: 13, fontWeight: '700' },
});
