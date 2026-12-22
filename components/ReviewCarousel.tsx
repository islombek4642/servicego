import React from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeMode } from '@/lib/theme';
import type { Provider, Review } from '@/lib/types';

interface ReviewCarouselProps {
  reviews: Review[];
  providers?: Provider[];
  onPressProvider?: (providerId: string) => void;
  cardBackground?: string;
}

export function formatReviewDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ReviewCarousel({
  reviews,
  providers,
  onPressProvider,
  cardBackground,
}: ReviewCarouselProps) {
  const { colors } = useThemeMode();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      contentContainerStyle={styles.track}
    >
      {reviews.map((rev) => {
        const provider = providers?.find((p) => p.id === rev.providerId);
        const initials = rev.authorName
          .split(' ')
          .slice(0, 2)
          .map((p) => p[0])
          .join('')
          .toUpperCase();
        const dateLabel = formatReviewDateTime(rev.createdAt);

        const content = (
          <View
            style={[
              styles.card,
              {
                backgroundColor: cardBackground ?? colors.card,
                borderColor: colors.line,
              },
              Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
            ]}
          >
            <View style={styles.header}>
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

              <View style={styles.authorMeta}>
                <Text style={[styles.authorName, { color: colors.ink }]} numberOfLines={1}>
                  {rev.authorName}
                </Text>
                <Text style={[styles.dateText, { color: colors.muted }]}>{dateLabel}</Text>
              </View>

              <View style={[styles.ratingPill, { backgroundColor: colors.well }]}>
                <Ionicons name="star" size={12} color={colors.ink} />
                <Text style={[styles.ratingText, { color: colors.ink }]}>{rev.rating}.0</Text>
              </View>
            </View>

            <Text style={[styles.comment, { color: colors.muted }]} numberOfLines={4}>
              “{rev.comment}”
            </Text>

            {provider && (
              <View style={[styles.providerRow, { borderTopColor: colors.line }]}>
                <Ionicons name="person-outline" size={13} color={colors.muted} />
                <Text style={[styles.providerName, { color: colors.ink }]} numberOfLines={1}>
                  {provider.fullName}
                </Text>
                <Ionicons name="chevron-forward" size={13} color={colors.muted} />
              </View>
            )}
          </View>
        );

        if (onPressProvider) {
          return (
            <Pressable
              key={rev.id}
              onPress={() => onPressProvider(rev.providerId)}
              style={({ pressed }) => [pressed && { opacity: 0.9 }]}
            >
              {content}
            </Pressable>
          );
        }

        return <View key={rev.id}>{content}</View>;
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  track: {
    gap: 12,
    paddingVertical: 4,
    paddingRight: 4,
  },
  card: {
    width: 288,
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
  },
  authorMeta: {
    flex: 1,
    gap: 1,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 11.5,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  comment: {
    fontSize: 13.5,
    lineHeight: 19,
    minHeight: 57,
  },
  providerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  providerName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
});

