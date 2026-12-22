import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { THEME } from '@/constants/theme';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { getDistrictLabel } from '@/lib/locations';
import { useAppData } from '@/lib/store';
import type { RequestStatus, ServiceRequest } from '@/lib/types';

const STATUS_COLORS: Record<RequestStatus, { bg: string; fg: string }> = {
  pending: { bg: THEME.warningSoft, fg: THEME.warning },
  accepted: { bg: THEME.primarySoft, fg: THEME.primary },
  in_progress: { bg: '#EEF2FF', fg: '#4F46E5' },
  completed: { bg: THEME.successSoft, fg: THEME.success },
  cancelled: { bg: THEME.dangerSoft, fg: THEME.danger },
};

export default function RequestsScreen() {
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { requests, myProviderId, session, updateRequestStatus, addReview } = useAppData();

  const [tab, setTab] = useState<'client' | 'provider'>('client');
  const [reviewTarget, setReviewTarget] = useState<ServiceRequest | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const clientRequests = useMemo(
    () => requests.filter((r) => r.clientId === session.id || session.isDemo),
    [requests, session.id, session.isDemo]
  );

  const providerRequests = useMemo(
    () =>
      myProviderId
        ? requests.filter((r) => r.providerId === myProviderId)
        : session.isDemo
          ? requests.slice(0, 2)
          : [],
    [myProviderId, requests, session.isDemo]
  );

  const list = tab === 'client' ? clientRequests : providerRequests;

  const submitReview = async () => {
    if (!reviewTarget) return;
    await addReview({
      requestId: reviewTarget.id,
      providerId: reviewTarget.providerId,
      rating,
      comment: comment.trim() || 'Great service!',
    });
    setReviewTarget(null);
    setRating(5);
    setComment('');
  };

  return (
    <SafeAreaView style={styles.safe} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 24, paddingTop: 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.inner}>
          <View style={styles.header}>
            <Text style={styles.title}>{t('requests.title')}</Text>
            {!isDesktop && <LanguageSwitcher />}
          </View>

          <View style={styles.segment}>
            <Pressable
              onPress={() => setTab('client')}
              style={[styles.segBtn, tab === 'client' && styles.segBtnActive]}
            >
              <Text style={[styles.segText, tab === 'client' && styles.segTextActive]}>
                {t('requests.myBookings')} ({clientRequests.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab('provider')}
              style={[styles.segBtn, tab === 'provider' && styles.segBtnActive]}
            >
              <Text style={[styles.segText, tab === 'provider' && styles.segTextActive]}>
                {t('requests.incomingJobs')} ({providerRequests.length})
              </Text>
            </Pressable>
          </View>

          {list.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="receipt-outline" size={32} color={THEME.textMuted} />
              <Text style={styles.emptyText}>
                {tab === 'client' ? t('requests.emptyClient') : t('requests.emptyProvider')}
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {list.map((req) => {
                const badge = STATUS_COLORS[req.status];
                return (
                  <View key={req.id} style={styles.card}>
                    <View style={styles.cardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reqTitle}>{req.title}</Text>
                        <Text style={styles.reqMeta}>
                          {req.providerName} · {t(`categories.${req.category}`)}
                        </Text>
                      </View>
                      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.badgeText, { color: badge.fg }]}>
                          {t(`requests.status.${req.status}`)}
                        </Text>
                      </View>
                    </View>

                    {Boolean(req.description) && (
                      <Text style={styles.desc}>{req.description}</Text>
                    )}

                    <View style={styles.infoGrid}>
                      <Text style={styles.infoLine}>
                        {getDistrictLabel(req.district, lang)}, {req.address}
                      </Text>
                      <Text style={styles.infoLine}>
                        {req.clientPhone} · {req.preferredDate}
                      </Text>
                    </View>

                    <View style={styles.actionsRow}>
                      {tab === 'provider' && req.status === 'pending' && (
                        <Pressable
                          onPress={() => updateRequestStatus(req.id, 'accepted')}
                          style={styles.primaryBtn}
                        >
                          <Text style={styles.primaryBtnText}>{t('requests.actions.accept')}</Text>
                        </Pressable>
                      )}
                      {tab === 'provider' && req.status === 'accepted' && (
                        <Pressable
                          onPress={() => updateRequestStatus(req.id, 'in_progress')}
                          style={styles.primaryBtn}
                        >
                          <Text style={styles.primaryBtnText}>{t('requests.actions.start')}</Text>
                        </Pressable>
                      )}
                      {(req.status === 'accepted' || req.status === 'in_progress') && (
                        <Pressable
                          onPress={() => updateRequestStatus(req.id, 'completed')}
                          style={styles.successBtn}
                        >
                          <Text style={styles.primaryBtnText}>
                            {t('requests.actions.complete')}
                          </Text>
                        </Pressable>
                      )}
                      {(req.status === 'pending' || req.status === 'accepted') && (
                        <Pressable
                          onPress={() => updateRequestStatus(req.id, 'cancelled')}
                          style={styles.ghostBtn}
                        >
                          <Text style={styles.ghostBtnText}>{t('requests.actions.cancel')}</Text>
                        </Pressable>
                      )}
                      {tab === 'client' && req.status === 'completed' && !req.hasReview && (
                        <Pressable
                          onPress={() => setReviewTarget(req)}
                          style={styles.primaryBtn}
                        >
                          <Text style={styles.primaryBtnText}>
                            {t('requests.actions.leaveReview')}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <Modal
        visible={Boolean(reviewTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('requests.reviewModalTitle')}</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable key={star} onPress={() => setRating(star)}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={28}
                    color={THEME.warning}
                  />
                </Pressable>
              ))}
            </View>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder={t('requests.reviewCommentPlaceholder')}
              placeholderTextColor={THEME.textMuted}
              multiline
              style={styles.reviewInput}
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setReviewTarget(null)} style={styles.ghostBtn}>
                <Text style={styles.ghostBtnText}>{t('common.cancel')}</Text>
              </Pressable>
              <Pressable onPress={submitReview} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>{t('common.submit')}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  inner: { gap: 14 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 22, fontWeight: '800', color: THEME.text },
  segment: {
    flexDirection: 'row',
    backgroundColor: THEME.surfaceMuted,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: THEME.surface,
  },
  segText: { fontSize: 13, fontWeight: '600', color: THEME.textMuted },
  segTextActive: { color: THEME.text },
  emptyCard: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  emptyText: { fontSize: 14, color: THEME.textMuted, textAlign: 'center', lineHeight: 20 },
  list: { gap: 12 },
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 10,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  reqTitle: { fontSize: 16, fontWeight: '700', color: THEME.text },
  reqMeta: { fontSize: 13, color: THEME.textSecondary, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11.5, fontWeight: '700' },
  desc: { fontSize: 13.5, color: THEME.textSecondary, lineHeight: 19 },
  infoGrid: {
    backgroundColor: THEME.bg,
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  infoLine: { fontSize: 12.5, color: THEME.textSecondary },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
  primaryBtn: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  successBtn: {
    backgroundColor: THEME.success,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  ghostBtn: {
    backgroundColor: THEME.surfaceMuted,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  ghostBtnText: { color: THEME.textSecondary, fontSize: 13, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: THEME.surface,
    borderRadius: 18,
    padding: 20,
    gap: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: THEME.text },
  starsRow: { flexDirection: 'row', gap: 10 },
  reviewInput: {
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 14,
    color: THEME.text,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
});

