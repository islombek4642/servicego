import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AuthModal } from '@/components/AuthModal';
import { BookingModal } from '@/components/BookingModal';
import { formatUzs } from '@/components/ProviderCard';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { ReviewCarousel } from '@/components/ReviewCarousel';
import { useResponsive } from '@/hooks/useResponsive';
import { trackEvent } from '@/lib/analytics';
import { useI18n } from '@/lib/i18n';
import { findRegionByDistrict, getDistrictLabel } from '@/lib/locations';
import { getCategoryLabel } from '@/lib/mockData';
import { openPhoneCall } from '@/lib/phone';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';

export default function ProviderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const { providers, reviews, isSupabaseLive, session, submitReport } = useAppData();

  const [bookingOpen, setBookingOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [toast, setToast] = useState('');

  const handleSendReport = async () => {
    if (!provider || !reportReason.trim()) return;
    await submitReport({
      providerId: provider.id,
      reason: reportReason.trim(),
      details: reportDetails.trim(),
    });
    setReportOpen(false);
    setReportReason('');
    setReportDetails('');
    setToast(t('report.sent'));
    setTimeout(() => setToast(''), 4000);
  };

  const handleRequestPress = () => {
    if (isSupabaseLive && session.isDemo) {
      setAuthOpen(true);
      return;
    }
    setBookingOpen(true);
  };

  const provider = useMemo(() => providers.find((p) => p.id === id), [id, providers]);

  useEffect(() => {
    if (provider) {
      trackEvent('provider_viewed', {
        provider_id: provider.id,
        category: provider.category,
        district: provider.district,
      });
    }
  }, [provider]);
  const providerReviews = useMemo(
    () => reviews.filter((r) => r.providerId === id),
    [id, reviews]
  );

  if (!provider) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
        <View style={styles.center}>
          <Text style={[styles.notFound, { color: colors.ink }]}>{t('providerDetail.notFound')}</Text>
          <Pressable onPress={() => router.back()} style={[styles.backPill, { backgroundColor: colors.accent }]}>
            <Text style={[styles.backPillText, { color: colors.accentInk }]}>{t('common.back')}</Text>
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
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          isDesktop && { paddingHorizontal: 28, paddingTop: 10, paddingBottom: 48 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.inner}>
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

          {Boolean(toast) && (
            <View style={[styles.toast, { backgroundColor: colors.upSoft, borderColor: colors.line }]}>
              <Ionicons name="checkmark-circle" size={18} color={colors.up} />
              <Text style={[styles.toastText, { color: colors.up, flex: 1 }]}>{toast}</Text>
              <Pressable
                onPress={() => router.push('/requests')}
                style={{
                  backgroundColor: colors.accent,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 9999,
                }}
              >
                <Text style={{ color: colors.accentInk, fontSize: 12, fontWeight: '600' }}>
                  {t('common.viewOrder')}
                </Text>
              </Pressable>
            </View>
          )}

          <View style={isDesktop ? { flexDirection: 'row', gap: 20, alignItems: 'flex-start' } : { gap: 14 }}>
            <View style={{ flex: 1, gap: 16 }}>
              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
                <View style={styles.topRow}>
                  <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
                    <Text style={[styles.avatarText, { color: colors.accentInk }]}>{initials}</Text>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.name, { color: colors.ink }]}>{provider.fullName}</Text>
                      {(provider.isVerified || provider.verificationStatus === 'verified') && (
                        <Ionicons name="checkmark-circle" size={18} color={colors.ink} />
                      )}
                      {provider.isFeatured && (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 3,
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 9999,
                            backgroundColor: colors.accent,
                          }}
                        >
                          <Ionicons name="flash" size={11} color={colors.accentInk} />
                          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.accentInk }}>
                            {t('v1.topBadge')}
                          </Text>
                        </View>
                      )}
                      <View
                        style={{
                          marginLeft: 'auto',
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 5,
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 9999,
                          backgroundColor: provider.isAvailable ? colors.upSoft : colors.well,
                        }}
                      >
                        <View
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: provider.isAvailable ? colors.up : colors.muted,
                          }}
                        />
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '600',
                            color: provider.isAvailable ? colors.up : colors.muted,
                          }}
                        >
                          {provider.isAvailable ? t('common.available') : t('common.busy')}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.meta, { color: colors.muted }]}>
                      {getCategoryLabel(provider.category, t)} · {getDistrictLabel(provider.district, lang)}
                      {findRegionByDistrict(provider.district)
                        ? `, ${findRegionByDistrict(provider.district)?.name[lang]}`
                        : ''}
                    </Text>
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={14} color={colors.ink} />
                      <Text style={[styles.ratingText, { color: colors.ink }]}>
                        {provider.ratingAvg.toFixed(1)}
                      </Text>
                      <Text style={[styles.reviewsCount, { color: colors.muted }]}>
                        ({provider.reviewsCount} {t('common.reviews')})
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.statsGrid, { borderTopColor: colors.line }]}>
                  <View style={[styles.statBox, { backgroundColor: colors.card2 }]}>
                    <Text style={[styles.statLabel, { color: colors.muted }]}>
                      {t('providerDetail.startingPrice')}
                    </Text>
                    <Text style={[styles.statVal, { color: colors.ink }]}>
                      {formatUzs(provider.hourlyRateUzs)} {t('common.currency')}
                    </Text>
                  </View>
                  <View style={[styles.statBox, { backgroundColor: colors.card2 }]}>
                    <Text style={[styles.statLabel, { color: colors.muted }]}>
                      {t('providerDetail.responseTime')}
                    </Text>
                    <Text style={[styles.statVal, { color: colors.ink }]}>
                      ~{provider.responseMinutes} {t('providerDetail.minutes')}
                    </Text>
                  </View>
                  <View style={[styles.statBox, { backgroundColor: colors.card2 }]}>
                    <Text style={[styles.statLabel, { color: colors.muted }]}>
                      {t('providerDetail.completedJobs')}
                    </Text>
                    <Text style={[styles.statVal, { color: colors.ink }]}>{provider.completedJobs}</Text>
                  </View>
                </View>
              </View>

              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
                <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                  {t('providerDetail.about')}
                </Text>
                <Text style={[styles.bio, { color: colors.muted }]}>{bioText}</Text>

                <Text style={[styles.sectionTitle, { marginTop: 6, color: colors.ink }]}>
                  {t('providerDetail.skills')}
                </Text>
                <View style={styles.skillsWrap}>
                  {provider.skills.map((skill) => (
                    <View key={skill} style={[styles.skillChip, { backgroundColor: colors.well }]}>
                      <Text style={[styles.skillText, { color: colors.ink }]}>{skill}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {Boolean(provider.portfolioUrls && provider.portfolioUrls.length > 0) && (
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
                  <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                    {t('v1.portfolioTitle')}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 10 }}
                  >
                    {provider.portfolioUrls?.map((uri, idx) => (
                      <Image
                        key={`${uri}-${idx}`}
                        source={{ uri }}
                        style={{
                          width: 132,
                          height: 100,
                          borderRadius: 14,
                          backgroundColor: colors.well,
                        }}
                      />
                    ))}
                  </ScrollView>
                </View>
              )}

              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                    {t('providerDetail.reviewsTitle')}
                  </Text>
                  <Pressable
                    onPress={() => router.push(`/reviews?providerId=${provider.id}`)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>
                      {t('v1.allReviews')}
                    </Text>
                    <Ionicons name="chevron-forward" size={14} color={colors.ink} />
                  </Pressable>
                </View>
                {providerReviews.length === 0 ? (
                  <Text style={[styles.emptyReviews, { color: colors.muted }]}>
                    {t('providerDetail.noReviews')}
                  </Text>
                ) : (
                  <ReviewCarousel
                    reviews={providerReviews}
                    cardBackground={colors.card2}
                  />
                )}
              </View>

              <Pressable
                onPress={() => setReportOpen(true)}
                style={{
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingVertical: 6,
                }}
              >
                <Ionicons name="flag-outline" size={15} color={colors.muted} />
                <Text style={{ fontSize: 13, color: colors.muted, fontWeight: '600' }}>
                  {t('report.button')}
                </Text>
              </Pressable>
            </View>

            {isDesktop && (
              <View style={[styles.card, { width: 340, backgroundColor: colors.card, borderColor: colors.line }]}>
                <Text style={[styles.statLabel, { color: colors.muted }]}>
                  {t('providerDetail.startingPrice')}
                </Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink }}>
                  {formatUzs(provider.hourlyRateUzs)} {t('common.currency')}{' '}
                  <Text style={{ fontSize: 13, fontWeight: '500', color: colors.muted }}>
                    {t('common.perHour')}
                  </Text>
                </Text>
                <Text style={{ fontSize: 13, color: colors.muted }}>
                  {t('providerDetail.responseTime')}: ~{provider.responseMinutes} {t('providerDetail.minutes')}
                </Text>
                <Pressable onPress={handleRequestPress} style={[styles.ctaBtn, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.ctaText, { color: colors.accentInk }]}>
                    {t('providerDetail.requestService')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={async () => {
                    trackEvent('call_tapped', { provider_id: provider.id });
                    const res = await openPhoneCall(provider.phone);
                    if (res === 'copied') {
                      setToast(provider.phone);
                      setTimeout(() => setToast(''), 3000);
                    }
                  }}
                  style={[styles.ctaBtn, { backgroundColor: colors.well }]}
                >
                  <Text style={[styles.ctaText, { color: colors.ink }]}>
                    {t('common.call')} · {provider.phone}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </ResponsiveContainer>
      </ScrollView>

      {!isDesktop && (
        <View style={[styles.bottomBar, { backgroundColor: colors.card, borderTopColor: colors.line }]}>
          <ResponsiveContainer style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              onPress={async () => {
                const res = await openPhoneCall(provider.phone);
                if (res === 'copied') {
                  setToast(provider.phone);
                  setTimeout(() => setToast(''), 3000);
                }
              }}
              style={[styles.ctaBtn, { backgroundColor: colors.well, paddingHorizontal: 18 }]}
            >
              <Text style={[styles.ctaText, { color: colors.ink }]}>{t('common.call')}</Text>
            </Pressable>
            <Pressable
              onPress={handleRequestPress}
              style={[styles.ctaBtn, { flex: 1, backgroundColor: colors.accent }]}
            >
              <Text style={[styles.ctaText, { color: colors.accentInk }]}>
                {t('providerDetail.requestService')}
              </Text>
            </Pressable>
          </ResponsiveContainer>
        </View>
      )}

      <AuthModal
        visible={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={() => setBookingOpen(true)}
      />

      <BookingModal
        visible={bookingOpen}
        provider={provider}
        onClose={() => setBookingOpen(false)}
        onSuccess={() => {
          setToast(t('booking.submitSuccess'));
          setTimeout(() => setToast(''), 4000);
        }}
      />

      <Modal
        visible={reportOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setReportOpen(false)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            padding: 20,
          }}
          onPress={() => setReportOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: colors.card,
              borderColor: colors.line,
              borderWidth: 1,
              borderRadius: 20,
              padding: 18,
              gap: 10,
              maxWidth: 440,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            <Text style={{ fontSize: 17, fontWeight: '700', color: colors.ink }}>
              {t('report.title')}
            </Text>
            <TextInput
              value={reportReason}
              onChangeText={setReportReason}
              placeholder={t('report.reasonPlaceholder')}
              placeholderTextColor={colors.muted}
              style={{
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.raised,
                color: colors.ink,
                borderRadius: 12,
                padding: 12,
                fontSize: 14,
              }}
            />
            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder={t('report.detailsPlaceholder')}
              placeholderTextColor={colors.muted}
              multiline
              style={{
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.raised,
                color: colors.ink,
                borderRadius: 12,
                padding: 12,
                fontSize: 14,
                minHeight: 72,
              }}
            />
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              <Pressable
                onPress={() => setReportOpen(false)}
                style={[styles.ctaBtn, { flex: 1, backgroundColor: colors.well }]}
              >
                <Text style={[styles.ctaText, { color: colors.ink }]}>{t('common.cancel')}</Text>
              </Pressable>
              <Pressable
                onPress={handleSendReport}
                style={[styles.ctaBtn, { flex: 1, backgroundColor: colors.accent }]}
              >
                <Text style={[styles.ctaText, { color: colors.accentInk }]}>{t('common.submit')}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 100 },
  inner: { gap: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  notFound: { fontSize: 16, fontWeight: '600' },
  backPill: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 9999 },
  backPillText: { fontWeight: '600' },
  navBack: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 6 },
  navBackText: { fontSize: 15, fontWeight: '600' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 16, padding: 12, borderWidth: 1 },
  toastText: { fontSize: 13.5, fontWeight: '600' },
  card: { borderRadius: 24, padding: 20, borderWidth: 1, gap: 12 },
  topRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  avatar: { width: 58, height: 58, borderRadius: 9999, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 20, fontWeight: '800' },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  name: { fontSize: 19, fontWeight: '800', flexShrink: 1 },
  meta: { fontSize: 13.5 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 14, fontWeight: '700' },
  reviewsCount: { fontSize: 13 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 10, borderTopWidth: 1 },
  statBox: { flex: 1, minWidth: 96, borderRadius: 14, padding: 10, gap: 3 },
  statLabel: { fontSize: 11 },
  statVal: { fontSize: 13.5, fontWeight: '700' },
  sectionTitle: { fontSize: 15.5, fontWeight: '700' },
  bio: { fontSize: 14, lineHeight: 20 },
  skillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skillChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 9999 },
  skillText: { fontSize: 12.5, fontWeight: '600' },
  emptyReviews: { fontSize: 13.5 },
  reviewsList: { gap: 10 },
  reviewItem: { borderRadius: 14, padding: 12, gap: 4 },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reviewAuthor: { fontSize: 13.5, fontWeight: '700' },
  reviewScore: { fontSize: 12.5, fontWeight: '700' },
  reviewComment: { fontSize: 13.5, lineHeight: 18 },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 12 },
  ctaBtn: { borderRadius: 9999, paddingVertical: 14, alignItems: 'center' },
  ctaText: { fontSize: 15.5, fontWeight: '700' },
});
