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
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { formatUzs } from '@/components/ProviderCard';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { SlidingSegmented } from '@/components/SlidingSegmented';
import { useInfiniteList } from '@/hooks/useInfiniteList';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { getDistrictLabel } from '@/lib/locations';
import { pickAndUploadImage } from '@/lib/media';
import { openPhoneCall } from '@/lib/phone';
import { getCategoryLabel } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { ServiceRequest } from '@/lib/types';

export default function RequestsScreen() {
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const router = useRouter();
  const { chatId } = useLocalSearchParams<{ chatId?: string }>();
  const {
    requests,
    myProviderId,
    session,
    orderMessages,
    updateRequestStatus,
    addReview,
    loadOrderMessages,
    sendOrderMessage,
    updateAgreedPrice,
  } = useAppData();

  const [tab, setTab] = useState<'client' | 'provider'>('client');
  const [reviewTarget, setReviewTarget] = useState<ServiceRequest | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [chatTarget, setChatTarget] = useState<ServiceRequest | null>(null);
  const [chatText, setChatText] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  useEffect(() => {
    if (!chatId) return;
    const target = requests.find((r) => r.id === chatId);
    if (target) {
      setChatTarget(target);
      setPriceInput(target.agreedPriceUzs ? String(target.agreedPriceUzs) : '');
      loadOrderMessages(target.id).catch(() => {});
    }
  }, [chatId, loadOrderMessages, requests]);

  const openChat = (req: ServiceRequest) => {
    setChatTarget(req);
    setPriceInput(req.agreedPriceUzs ? String(req.agreedPriceUzs) : '');
    loadOrderMessages(req.id).catch(() => {});
  };

  const handleSendMessage = async () => {
    if (!chatTarget || !chatText.trim()) return;
    setSendingChat(true);
    try {
      await sendOrderMessage(chatTarget.id, chatText.trim());
      setChatText('');
    } finally {
      setSendingChat(false);
    }
  };

  const handleSendChatPhoto = async () => {
    if (!chatTarget) return;
    setSendingChat(true);
    try {
      const url = await pickAndUploadImage('chat');
      if (url) await sendOrderMessage(chatTarget.id, undefined, url);
    } finally {
      setSendingChat(false);
    }
  };

  const handleSaveAgreedPrice = async () => {
    if (!chatTarget) return;
    const parsed = Number(priceInput.replace(/\s+/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    await updateAgreedPrice(chatTarget.id, parsed);
    setChatTarget({ ...chatTarget, agreedPriceUzs: parsed });
  };

  const clientRequests = useMemo(
    () => requests.filter((r) => r.clientId === session.id || session.isDemo),
    [requests, session.id, session.isDemo]
  );

  const providerRequests = useMemo(
    () => (myProviderId ? requests.filter((r) => r.providerId === myProviderId) : []),
    [myProviderId, requests]
  );

  const list = tab === 'client' ? clientRequests : providerRequests;
  const {
    visibleItems: visibleRequests,
    hasMore: hasMoreRequests,
    loadMore: loadMoreRequests,
    handleScroll,
  } = useInfiniteList(list, 10, tab);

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
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={200}
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 28, paddingTop: 10 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.inner}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.ink }]}>{t('requests.title')}</Text>
            {!isDesktop && <LanguageSwitcher />}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 2 }}
          >
            <SlidingSegmented
              variant="muted"
              value={tab}
              onChange={setTab}
              options={[
                {
                  key: 'client',
                  label: `${t('requests.myBookings')} (${clientRequests.length})`,
                },
                {
                  key: 'provider',
                  label: `${t('requests.incomingJobs')} (${providerRequests.length})`,
                },
              ]}
            />
          </ScrollView>

          {list.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.line },
              ]}
            >
              <Ionicons name="receipt-outline" size={32} color={colors.muted} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {tab === 'client' ? t('requests.emptyClient') : t('requests.emptyProvider')}
              </Text>
              {tab === 'client' && (
                <Pressable
                  onPress={() => router.push('/')}
                  style={[styles.primaryBtn, { backgroundColor: colors.accent, marginTop: 6 }]}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                    {t('common.browsePros')}
                  </Text>
                </Pressable>
              )}
              {tab === 'provider' && !myProviderId && (
                <Pressable
                  onPress={() => router.push('/become-pro')}
                  style={[styles.primaryBtn, { backgroundColor: colors.accent, marginTop: 6 }]}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                    {t('common.becomeProCta')}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <View style={isDesktop ? styles.grid : styles.list}>
              {visibleRequests.map((req) => {
                const isDone = req.status === 'completed';
                const isCancelled = req.status === 'cancelled';
                return (
                  <View
                    key={req.id}
                    style={[
                      styles.card,
                      isDesktop && { width: '49%' },
                      { backgroundColor: colors.card, borderColor: colors.line },
                      Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
                    ]}
                  >
                    <View style={styles.cardTop}>
                      <Pressable
                        onPress={() => router.push(`/provider/${req.providerId}`)}
                        style={{ flex: 1 }}
                      >
                        <Text style={[styles.reqTitle, { color: colors.ink }]}>{req.title}</Text>
                        <Text style={[styles.reqMeta, { color: colors.muted }]}>
                          {req.providerName} · {getCategoryLabel(req.category, t)}
                        </Text>
                      </Pressable>
                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor: isDone
                              ? colors.upSoft
                              : isCancelled
                                ? colors.downSoft
                                : colors.well,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            {
                              color: isDone
                                ? colors.up
                                : isCancelled
                                  ? colors.down
                                  : colors.ink,
                            },
                          ]}
                        >
                          {t(`requests.status.${req.status}`)}
                        </Text>
                      </View>
                    </View>

                    {Boolean(req.description) && (
                      <Text style={[styles.desc, { color: colors.muted }]}>{req.description}</Text>
                    )}

                    <View style={[styles.infoGrid, { backgroundColor: colors.card2 }]}>
                      <Text style={[styles.infoLine, { color: colors.muted }]}>
                        {getDistrictLabel(req.district, lang)}, {req.address}
                      </Text>
                      <Text style={[styles.infoLine, { color: colors.muted }]}>
                        {req.clientPhone} · {req.preferredDate}
                      </Text>
                      {Boolean(req.agreedPriceUzs) && (
                        <Text style={[styles.infoLine, { color: colors.ink, fontWeight: '700' }]}>
                          {t('v1.agreedPriceSet')}: {formatUzs(req.agreedPriceUzs!)} {t('common.currency')}
                        </Text>
                      )}
                    </View>

                    {Boolean(req.issuePhotoUrl) && (
                      <Image
                        source={{ uri: req.issuePhotoUrl }}
                        style={{
                          width: '100%',
                          height: 120,
                          borderRadius: 12,
                          backgroundColor: colors.well,
                        }}
                      />
                    )}

                    <View style={styles.actionsRow}>
                      <Pressable
                        onPress={() => openChat(req)}
                        style={[
                          styles.ghostBtn,
                          {
                            backgroundColor: colors.well,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                          },
                        ]}
                      >
                        <Ionicons name="chatbubble-outline" size={14} color={colors.ink} />
                        <Text style={[styles.ghostBtnText, { color: colors.ink }]}>
                          {t('v1.chatButton')}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          openPhoneCall(req.clientPhone).catch(() => {});
                        }}
                        style={[styles.ghostBtn, { backgroundColor: colors.well }]}
                      >
                        <Text style={[styles.ghostBtnText, { color: colors.ink }]}>
                          {t('common.call')}
                        </Text>
                      </Pressable>
                      {tab === 'provider' && req.status === 'pending' && (
                        <Pressable
                          onPress={() => updateRequestStatus(req.id, 'accepted')}
                          style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
                        >
                          <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                            {t('requests.actions.accept')}
                          </Text>
                        </Pressable>
                      )}
                      {tab === 'provider' && req.status === 'accepted' && (
                        <Pressable
                          onPress={() => updateRequestStatus(req.id, 'in_progress')}
                          style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
                        >
                          <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                            {t('requests.actions.start')}
                          </Text>
                        </Pressable>
                      )}
                      {(req.status === 'accepted' || req.status === 'in_progress') && (
                        <Pressable
                          onPress={async () => {
                            await updateRequestStatus(req.id, 'completed');
                            if (tab === 'client' && !req.hasReview) {
                              setReviewTarget(req);
                            }
                          }}
                          style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
                        >
                          <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                            {t('requests.actions.complete')}
                          </Text>
                        </Pressable>
                      )}
                      {(req.status === 'pending' || req.status === 'accepted') && (
                        <Pressable
                          onPress={() => updateRequestStatus(req.id, 'cancelled')}
                          style={[styles.ghostBtn, { backgroundColor: colors.well }]}
                        >
                          <Text style={[styles.ghostBtnText, { color: colors.ink }]}>
                            {t('requests.actions.cancel')}
                          </Text>
                        </Pressable>
                      )}
                      {tab === 'client' && req.status === 'completed' && !req.hasReview && (
                        <Pressable
                          onPress={() => setReviewTarget(req)}
                          style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
                        >
                          <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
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
          {hasMoreRequests && (
            <Pressable
              onPress={loadMoreRequests}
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
                +10 ({list.length - visibleRequests.length})
              </Text>
            </Pressable>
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
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.line },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.ink }]}>
              {t('requests.reviewModalTitle')}
            </Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  onPress={() => setRating(star)}
                  accessibilityRole="button"
                  accessibilityLabel={`${star} ★`}
                  hitSlop={8}
                >
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={28}
                    color={colors.ink}
                  />
                </Pressable>
              ))}
            </View>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder={t('requests.reviewCommentPlaceholder')}
              placeholderTextColor={colors.muted}
              multiline
              style={[
                styles.reviewInput,
                { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
              ]}
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setReviewTarget(null)}
                style={[styles.ghostBtn, { backgroundColor: colors.well }]}
              >
                <Text style={[styles.ghostBtnText, { color: colors.ink }]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={submitReview}
                style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                  {t('common.submit')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(chatTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setChatTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                maxWidth: 500,
                maxHeight: '85%',
                backgroundColor: colors.card,
                borderColor: colors.line,
              },
            ]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
                paddingBottom: 10,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: colors.ink }]} numberOfLines={1}>
                  {t('v1.chatTitle')}
                </Text>
                <Text style={{ fontSize: 12.5, color: colors.muted }} numberOfLines={1}>
                  {chatTarget?.title} · {chatTarget?.providerName}
                </Text>
              </View>
              <Pressable
                onPress={() => setChatTarget(null)}
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                hitSlop={10}
              >
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TextInput
                value={priceInput}
                onChangeText={setPriceInput}
                placeholder={t('v1.agreedPriceLabel')}
                placeholderTextColor={colors.muted}
                keyboardType="numeric"
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: colors.line,
                  backgroundColor: colors.raised,
                  color: colors.ink,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  fontSize: 13.5,
                }}
              />
              <Pressable
                onPress={handleSaveAgreedPrice}
                style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                  {t('v1.savePrice')}
                </Text>
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={{ gap: 8 }}>
              {(chatTarget ? orderMessages[chatTarget.id] ?? [] : []).length === 0 ? (
                <Text style={{ fontSize: 13, color: colors.muted, textAlign: 'center', paddingVertical: 20 }}>
                  {t('v1.chatEmpty')}
                </Text>
              ) : (
                (chatTarget ? orderMessages[chatTarget.id] ?? [] : []).map((msg) => {
                  const mine = msg.senderId === session.id;
                  return (
                    <View
                      key={msg.id}
                      style={{
                        alignSelf: mine ? 'flex-end' : 'flex-start',
                        maxWidth: '82%',
                        backgroundColor: mine ? colors.accent : colors.card2,
                        borderRadius: 14,
                        padding: 10,
                        gap: 6,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '600',
                          color: mine ? colors.accentInk : colors.muted,
                          opacity: 0.8,
                        }}
                      >
                        {msg.senderName}
                      </Text>
                      {Boolean(msg.imageUrl) && (
                        <Image
                          source={{ uri: msg.imageUrl }}
                          style={{ width: 180, height: 130, borderRadius: 10 }}
                        />
                      )}
                      {Boolean(msg.body) && (
                        <Text
                          style={{
                            fontSize: 13.5,
                            color: mine ? colors.accentInk : colors.ink,
                          }}
                        >
                          {msg.body}
                        </Text>
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Pressable
                onPress={handleSendChatPhoto}
                disabled={sendingChat}
                accessibilityRole="button"
                accessibilityLabel={t('v1.addIssuePhoto')}
                hitSlop={6}
                style={[styles.ghostBtn, { backgroundColor: colors.well, paddingHorizontal: 12 }]}
              >
                <Ionicons name="image-outline" size={18} color={colors.ink} />
              </Pressable>
              <TextInput
                value={chatText}
                onChangeText={setChatText}
                placeholder={t('v1.chatPlaceholder')}
                placeholderTextColor={colors.muted}
                returnKeyType="send"
                onSubmitEditing={handleSendMessage}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: colors.line,
                  backgroundColor: colors.raised,
                  color: colors.ink,
                  borderRadius: 9999,
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  fontSize: 13.5,
                }}
              />
              <Pressable
                onPress={handleSendMessage}
                disabled={sendingChat}
                style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                  {t('v1.send')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 96 },
  inner: { gap: 16 },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  title: { fontSize: 30, fontWeight: '600', letterSpacing: -0.6 },
  segment: {
    flexDirection: 'row',
    borderRadius: 9999,
    padding: 4,
    borderWidth: 1,
    alignSelf: 'flex-start',
    gap: 4,
  },
  segBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, alignItems: 'center' },
  segText: { fontSize: 13, fontWeight: '600' },
  emptyCard: {
    borderRadius: 24,
    padding: 36,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  list: { gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    gap: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  reqTitle: { fontSize: 16, fontWeight: '700' },
  reqMeta: { fontSize: 13, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 },
  badgeText: { fontSize: 11.5, fontWeight: '700' },
  desc: { fontSize: 13.5, lineHeight: 19 },
  infoGrid: { borderRadius: 12, padding: 12, gap: 4 },
  infoLine: { fontSize: 12.5 },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 },
  primaryBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 9999 },
  primaryBtnText: { fontSize: 13, fontWeight: '600' },
  ghostBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 9999 },
  ghostBtnText: { fontSize: 13, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  starsRow: { flexDirection: 'row', gap: 10 },
  reviewInput: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
});
