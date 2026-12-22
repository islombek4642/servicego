import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BookingModal } from '@/components/BookingModal';
import { formatUzs } from '@/components/ProviderCard';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { WebTopNav } from '@/components/WebTopNav';
import { THEME } from '@/constants/theme';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { getDistrictLabel } from '@/lib/locations';
import { useAppData } from '@/lib/store';

export default function ProviderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { providers, reviews } = useAppData();

  const [bookingOpen, setBookingOpen] = useState(false);
  const [toast, setToast] = useState('');

  const provider = useMemo(() => providers.find((p) => p.id === id), [id, providers]);
  const providerReviews = useMemo(
    () => reviews.filter((r) => r.providerId === id),
    [id, reviews]
  );

  if (!provider) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.notFound}>{t('providerDetail.notFound')}</Text>
          <Pressable onPress={() => router.back()} style={styles.backPill}>
            <Text style={styles.backPillText}>{t('common.back')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const bioText =
    typeof provider.bio === 'string'
      ? provider.bio
      : provider.bio[lang] ?? provider.bio.uz;

  const initials = provider.fullName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <SafeAreaView style={styles.safe} edges={isDesktop ? [] : ['top']}>
      {isDesktop && <WebTopNav />}
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 48 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.inner}>
          <Pressable onPress={() => router.back()} style={styles.navBack}>
            <Ionicons name="arrow-back" size={20} color={THEME.text} />
            <Text style={styles.navBackText}>{t('common.back')}</Text>
          </Pressable>

          {Boolean(toast) && (
            <View style={styles.toast}>
              <Ionicons name="checkmark-circle" size={18} color={THEME.success} />
              <Text style={styles.toastText}>{toast}</Text>
            </View>
          )}

          {/* Main Layout: 2 columns on desktop */}
          <View style={isDesktop ? { flexDirection: 'row', gap: 20, alignItems: 'flex-start' } : { gap: 14 }}>
            <View style={{ flex: 1, gap: 14 }}>
              {/* Profile Header Card */}
              <View style={styles.card}>
                <View style={styles.topRow}>
                  <View style={[styles.avatar, { backgroundColor: provider.avatarColor }]}>
                    <Text style={styles.avatarText}>{initials}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.nameRow}>
                      <Text style={styles.name}>{provider.fullName}</Text>
                      {provider.isVerified && (
                        <Ionicons name="checkmark-circle" size={18} color={THEME.primary} />
                      )}
                    </View>
                    <Text style={styles.meta}>
                      {t(`categories.${provider.category}`)} · {getDistrictLabel(provider.district, lang)}
                    </Text>
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={15} color={THEME.warning} />
                      <Text style={styles.ratingText}>{provider.ratingAvg.toFixed(1)}</Text>
                      <Text style={styles.reviewsCount}>
                        ({provider.reviewsCount} {t('common.reviews')})
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.statsGrid}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>{t('providerDetail.startingPrice')}</Text>
                    <Text style={styles.statVal}>
                      {formatUzs(provider.hourlyRateUzs)} {t('common.currency')}
                    </Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>{t('providerDetail.responseTime')}</Text>
                    <Text style={styles.statVal}>
                      ~{provider.responseMinutes} {t('providerDetail.minutes')}
                    </Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>{t('providerDetail.completedJobs')}</Text>
                    <Text style={styles.statVal}>{provider.completedJobs}</Text>
                  </View>
                </View>
              </View>

              {/* Bio & Skills */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{t('providerDetail.about')}</Text>
                <Text style={styles.bio}>{bioText}</Text>

                <Text style={[styles.sectionTitle, { marginTop: 6 }]}>
                  {t('providerDetail.skills')}
                </Text>
                <View style={styles.skillsWrap}>
                  {provider.skills.map((skill) => (
                    <View key={skill} style={styles.skillChip}>
                      <Text style={styles.skillText}>{skill}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Reviews */}
              <View style={styles.card}>
                <Text style={styles.sectionTitle}>{t('providerDetail.reviewsTitle')}</Text>
                {providerReviews.length === 0 ? (
                  <Text style={styles.emptyReviews}>{t('providerDetail.noReviews')}</Text>
                ) : (
                  <View style={styles.reviewsList}>
                    {providerReviews.map((rev) => (
                      <View key={rev.id} style={styles.reviewItem}>
                        <View style={styles.reviewTop}>
                          <Text style={styles.reviewAuthor}>{rev.authorName}</Text>
                          <View style={styles.ratingRow}>
                            <Ionicons name="star" size={13} color={THEME.warning} />
                            <Text style={styles.reviewScore}>{rev.rating}</Text>
                          </View>
                        </View>
                        <Text style={styles.reviewComment}>{rev.comment}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>

            {isDesktop && (
              <View style={[styles.card, { width: 340 }]}>
                <Text style={styles.statLabel}>{t('providerDetail.startingPrice')}</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: THEME.text }}>
                  {formatUzs(provider.hourlyRateUzs)} {t('common.currency')}{' '}
                  <Text style={{ fontSize: 13, fontWeight: '500', color: THEME.textMuted }}>
                    {t('common.perHour')}
                  </Text>
                </Text>
                <Text style={{ fontSize: 13, color: THEME.textSecondary }}>
                  {t('providerDetail.responseTime')}: ~{provider.responseMinutes} {t('providerDetail.minutes')}
                </Text>
                <Pressable onPress={() => setBookingOpen(true)} style={styles.ctaBtn}>
                  <Text style={styles.ctaText}>{t('providerDetail.requestService')}</Text>
                </Pressable>
              </View>
            )}
          </View>
        </ResponsiveContainer>
      </ScrollView>

      {!isDesktop && (
        <View style={styles.bottomBar}>
          <ResponsiveContainer>
            <Pressable onPress={() => setBookingOpen(true)} style={styles.ctaBtn}>
              <Text style={styles.ctaText}>{t('providerDetail.requestService')}</Text>
            </Pressable>
          </ResponsiveContainer>
        </View>
      )}

      <BookingModal
        visible={bookingOpen}
        provider={provider}
        onClose={() => setBookingOpen(false)}
        onSuccess={() => {
          setToast(t('booking.submitSuccess'));
          setTimeout(() => setToast(''), 4000);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 100 },
  inner: { gap: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  notFound: { fontSize: 16, fontWeight: '600', color: THEME.text },
  backPill: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backPillText: { color: '#FFFFFF', fontWeight: '600' },
  navBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  navBackText: { fontSize: 15, fontWeight: '600', color: THEME.text },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.successSoft,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  toastText: { fontSize: 13.5, fontWeight: '600', color: THEME.success },
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 12,
  },
  topRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 20, fontWeight: '800' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 19, fontWeight: '800', color: THEME.text },
  meta: { fontSize: 13.5, color: THEME.textSecondary },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 14, fontWeight: '700', color: THEME.text },
  reviewsCount: { fontSize: 13, color: THEME.textMuted },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: THEME.surfaceMuted,
  },
  statBox: {
    flex: 1,
    backgroundColor: THEME.bg,
    borderRadius: 12,
    padding: 10,
    gap: 3,
  },
  statLabel: { fontSize: 11, color: THEME.textMuted },
  statVal: { fontSize: 13.5, fontWeight: '700', color: THEME.text },
  sectionTitle: { fontSize: 15.5, fontWeight: '700', color: THEME.text },
  bio: { fontSize: 14, lineHeight: 20, color: THEME.textSecondary },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: {
    backgroundColor: THEME.primarySoft,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  skillText: { fontSize: 12.5, fontWeight: '600', color: THEME.primary },
  emptyReviews: { fontSize: 13.5, color: THEME.textMuted },
  reviewsList: { gap: 10 },
  reviewItem: {
    backgroundColor: THEME.bg,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewAuthor: { fontSize: 13.5, fontWeight: '700', color: THEME.text },
  reviewScore: { fontSize: 12.5, fontWeight: '700', color: THEME.text },
  reviewComment: { fontSize: 13.5, color: THEME.textSecondary, lineHeight: 18 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: THEME.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  ctaBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: { color: '#FFFFFF', fontSize: 15.5, fontWeight: '700' },
});

