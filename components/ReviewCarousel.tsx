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
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${pad(d.getFullYear())}`;
}

function formatShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  return `${parts[0]} ${parts[1][0]}.`;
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
                backgroundColor: cardBackground ?? colors.raised,
                borderColor: colors.line,
                borderLeftColor: colors.accent,
              },
              Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
            ]}
          >
            {/* Quote + Stars Top Row */}
            <View style={styles.quoteTop}>
              <View style={styles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name={star <= rev.rating ? 'star' : 'star-outline'}
                    size={13}
                    color={star <= rev.rating ? colors.warn : colors.muted}
                  />
                ))}
              </View>
              <Text style={[styles.dateText, { color: colors.muted }]}>{dateLabel}</Text>
            </View>

            {/* Quote Body */}
            <Text style={[styles.comment, { color: colors.ink }]} numberOfLines={4}>
              “{rev.comment}”
            </Text>

            {/* Compact Client Author + Target Pro */}
            <View style={[styles.footer, { borderTopColor: colors.line }]}>
              <View style={styles.authorRow}>
                {rev.authorAvatarUrl ? (
                  <Image
                    source={{ uri: rev.authorAvatarUrl }}
                    style={[styles.avatar, { backgroundColor: colors.well }]}
                  />
                ) : (
                  <View style={[styles.avatarFallback, { backgroundColor: colors.well }]}>
                    <Text style={[styles.avatarText, { color: colors.ink }]}>{initials}</Text>
                  </View>
                )}
                <Text style={[styles.authorName, { color: colors.ink }]} numberOfLines={1}>
                  {formatShortName(rev.authorName)}
                </Text>
              </View>

              {provider && (
                <View style={[styles.providerChip, { backgroundColor: colors.card2 }]}>
                  <Text style={[styles.providerName, { color: colors.muted }]} numberOfLines={1}>
                    {formatShortName(provider.fullName)}
                  </Text>
                  <Ionicons name="arrow-forward" size={11} color={colors.accent} />
                </View>
              )}
            </View>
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
    width: 312,
    borderRadius: 18,
    borderWidth: 1,
    borderLeftWidth: 3,
    padding: 18,
    gap: 12,
    justifyContent: 'space-between',
  },
  quoteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  dateText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  comment: {
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 9999,
  },
  avatarFallback: {
    width: 28,
    height: 28,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 11,
    fontWeight: '700',
  },
  authorName: {
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  providerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9999,
    maxWidth: 140,
  },
  providerName: {
    fontSize: 11.5,
    fontWeight: '600',
    flexShrink: 1,
  },
});
