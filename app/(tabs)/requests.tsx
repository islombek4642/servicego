import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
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
import { useWebPullRefresh } from '@/hooks/useWebPullRefresh';
import { useI18n } from '@/lib/i18n';
import { pickAndUploadImage } from '@/lib/media';
import { openPhoneCall } from '@/lib/phone';
import { getCategoryLabel } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { ServiceRequest } from '@/lib/types';

export default function RequestsScreen() {
  const { t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const router = useRouter();
  const { chatId } = useLocalSearchParams<{ chatId?: string }>();
  const {
    providers,
    requests,
    myProviderId,
    session,
    orderMessages,
    updateRequestStatus,
    addReview,
    loadOrderMessages,
    sendOrderMessage,
    updateAgreedPrice,
    refreshData,
  } = useAppData();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshData();
    } finally {
      setRefreshing(false);
    }
  };
  const { pullOffset, trackScrollY, webTouchHandlers } = useWebPullRefresh(handleRefresh);

  const [tab, setTab] = useState<'client' | 'provider'>('client');
  const [reviewTarget, setReviewTarget] = useState<ServiceRequest | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [chatTarget, setChatTarget] = useState<ServiceRequest | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [priceFeedback, setPriceFeedback] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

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
  } = useInfiniteList(list, 15, tab);

  const openChat = (req: ServiceRequest, openModalOnMobile = true) => {
    setChatTarget(req);
    setPriceInput(req.agreedPriceUzs ? String(req.agreedPriceUzs) : '');
    loadOrderMessages(req.id).catch(() => {});
    if (!isDesktop && openModalOnMobile) {
      setMobileChatOpen(true);
    }
  };

  useEffect(() => {
    if (chatId) {
      const target = requests.find((r) => r.id === chatId);
      if (target) {
        setChatTarget(target);
        setPriceInput(target.agreedPriceUzs ? String(target.agreedPriceUzs) : '');
        loadOrderMessages(target.id).catch(() => {});
        if (!isDesktop) setMobileChatOpen(true);
      }
      return;
    }
    if (isDesktop && !chatTarget && list.length > 0) {
      const first = list[0];
      setChatTarget(first);
      setPriceInput(first.agreedPriceUzs ? String(first.agreedPriceUzs) : '');
      loadOrderMessages(first.id).catch(() => {});
    }
  }, [chatId, chatTarget, isDesktop, list, loadOrderMessages, requests]);

  const activeChat = useMemo(
    () => (chatTarget ? requests.find((r) => r.id === chatTarget.id) ?? chatTarget : null),
    [chatTarget, requests]
  );

  const handleSendMessage = async (presetText?: string) => {
    const body = (presetText ?? chatText).trim();
    if (!activeChat || !body) return;
    setSendingChat(true);
    try {
      await sendOrderMessage(activeChat.id, body);
      if (!presetText) setChatText('');
    } finally {
      setSendingChat(false);
    }
  };

  const handleSendChatPhoto = async () => {
    if (!activeChat) return;
    setSendingChat(true);
    try {
      const url = await pickAndUploadImage('chat');
      if (url) await sendOrderMessage(activeChat.id, undefined, url);
    } finally {
      setSendingChat(false);
    }
  };

  const handleSaveAgreedPrice = async () => {
    if (!activeChat) return;
    const parsed = Number(priceInput.replace(/[^\d]/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setPriceFeedback('!');
      setTimeout(() => setPriceFeedback(''), 2000);
      return;
    }
    await updateAgreedPrice(activeChat.id, parsed);
    setPriceFeedback(`✓ ${formatUzs(parsed)} ${t('common.currency')}`);
    setTimeout(() => setPriceFeedback(''), 3000);
  };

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

  const renderChatBody = (req: ServiceRequest) => {
    const msgs = orderMessages[req.id] ?? [];
    const targetProvider = providers.find((p) => p.id === req.providerId);
    const callNumber = tab === 'client' ? (targetProvider?.phone || req.clientPhone) : req.clientPhone;
    const isDone = req.status === 'completed';
    const isCancelled = req.status === 'cancelled';

    return (
      <View style={styles.chatPane}>
        {/* Chat Header */}
        <View style={[styles.chatHeader, { borderBottomColor: colors.line }]}>
          <Pressable
            onPress={() => router.push(`/provider/${req.providerId}`)}
            style={{ flex: 1, gap: 2 }}
          >
            <Text style={[styles.chatTitle, { color: colors.ink }]} numberOfLines={1}>
              {req.providerName}
            </Text>
            <Text style={[styles.chatSub, { color: colors.muted }]} numberOfLines={1}>
              {getCategoryLabel(req.category, t)} · {t(`requests.status.${req.status}`)}
              {req.agreedPriceUzs ? ` · ${formatUzs(req.agreedPriceUzs)} ${t('common.currency')}` : ''}
            </Text>
          </Pressable>

          {Boolean(callNumber && callNumber !== '-') && (
            <Pressable
              onPress={() => openPhoneCall(callNumber).catch(() => {})}
              style={[styles.chatHeaderBtn, { backgroundColor: colors.well }]}
            >
              <Ionicons name="call-outline" size={16} color={colors.ink} />
              <Text style={[styles.chatHeaderBtnText, { color: colors.ink }]}>
                {t('common.call')}
              </Text>
            </Pressable>
          )}

          {!isDesktop && (
            <Pressable
              onPress={() => setMobileChatOpen(false)}
              style={[styles.closeBtn, { backgroundColor: colors.well }]}
            >
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
          )}
        </View>

        {/* Status & Agreed Price Bar */}
        <View style={[styles.dealBar, { borderBottomColor: colors.line, backgroundColor: colors.card2 }]}>
          <View style={styles.dealActions}>
            {tab === 'provider' && req.status === 'pending' && (
              <Pressable
                onPress={() => updateRequestStatus(req.id, 'accepted')}
                style={[styles.miniBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.miniBtnText, { color: colors.accentInk }]}>
                  {t('requests.actions.accept')}
                </Text>
              </Pressable>
            )}
            {tab === 'provider' && req.status === 'accepted' && (
              <Pressable
                onPress={() => updateRequestStatus(req.id, 'in_progress')}
                style={[styles.miniBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.miniBtnText, { color: colors.accentInk }]}>
                  {t('requests.actions.start')}
                </Text>
              </Pressable>
            )}
            {(req.status === 'accepted' || req.status === 'in_progress') && (
              <Pressable
                onPress={async () => {
                  await updateRequestStatus(req.id, 'completed');
                  if (tab === 'client' && !req.hasReview) setReviewTarget(req);
                }}
                style={[styles.miniBtn, { backgroundColor: colors.up }]}
              >
                <Text style={[styles.miniBtnText, { color: '#FFFFFF' }]}>
                  {t('requests.actions.complete')}
                </Text>
              </Pressable>
            )}
            {(req.status === 'pending' || req.status === 'accepted') && (
              <Pressable
                onPress={() => updateRequestStatus(req.id, 'cancelled')}
                style={[styles.miniBtn, { backgroundColor: colors.well }]}
              >
                <Text style={[styles.miniBtnText, { color: colors.ink }]}>
                  {t('requests.actions.cancel')}
                </Text>
              </Pressable>
            )}
            {tab === 'client' && isDone && !req.hasReview && (
              <Pressable
                onPress={() => setReviewTarget(req)}
                style={[styles.miniBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.miniBtnText, { color: colors.accentInk }]}>
                  {t('requests.actions.leaveReview')}
                </Text>
              </Pressable>
            )}
            {isCancelled && (
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.down }}>
                {t('requests.status.cancelled')}
              </Text>
            )}
          </View>

          <View style={styles.priceInline}>
            <TextInput
              value={priceInput}
              onChangeText={setPriceInput}
              placeholder={t('v1.agreedPriceLabel')}
              placeholderTextColor={colors.muted}
              keyboardType="numeric"
              style={[
                styles.priceInput,
                { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
              ]}
            />
            <Pressable
              onPress={handleSaveAgreedPrice}
              style={[styles.miniBtn, { backgroundColor: colors.accent }]}
            >
              <Text style={[styles.miniBtnText, { color: colors.accentInk }]}>
                {priceFeedback || t('v1.savePrice')}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Messages */}
        <ScrollView
          style={styles.messagesScroll}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
        >
          {msgs.length === 0 ? (
            <View style={{ gap: 10, paddingVertical: 12 }}>
              <Text style={[styles.chatEmpty, { color: colors.muted }]}>{t('v1.chatEmpty')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {[t('brand.chatQuick1'), t('brand.chatQuick2'), t('brand.chatQuick3')].map((q) => (
                  <Pressable
                    key={q}
                    onPress={() => handleSendMessage(q)}
                    style={{
                      backgroundColor: colors.raised,
                      borderColor: colors.line,
                      borderWidth: 1,
                      borderRadius: 9999,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                    }}
                  >
                    <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.ink }}>{q}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            msgs.map((msg) => {
              const mine = msg.senderId === session.id;
              return (
                <View
                  key={msg.id}
                  style={[
                    styles.bubble,
                    mine
                      ? { alignSelf: 'flex-end', backgroundColor: colors.accent }
                      : {
                          alignSelf: 'flex-start',
                          backgroundColor: colors.raised,
                          borderWidth: 1,
                          borderColor: colors.line,
                        },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: mine ? colors.accentInk : colors.muted,
                      opacity: 0.8,
                    }}
                  >
                    {msg.senderName}
                  </Text>
                  {Boolean(msg.imageUrl) && (
                    <Image
                      source={{ uri: msg.imageUrl }}
                      style={{ width: 190, height: 140, borderRadius: 10, marginTop: 4 }}
                    />
                  )}
                  {Boolean(msg.body) && (
                    <Text
                      style={{
                        fontSize: 14,
                        color: mine ? colors.accentInk : colors.ink,
                        marginTop: 2,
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

        {/* Composer */}
        <View style={[styles.composerRow, { borderTopColor: colors.line }]}>
          <Pressable
            onPress={handleSendChatPhoto}
            disabled={sendingChat}
            style={[styles.photoBtn, { backgroundColor: colors.well }]}
          >
            <Ionicons name="image-outline" size={20} color={colors.ink} />
          </Pressable>
          <TextInput
            value={chatText}
            onChangeText={setChatText}
            placeholder={t('v1.chatPlaceholder')}
            placeholderTextColor={colors.muted}
            onSubmitEditing={() => handleSendMessage()}
            returnKeyType="send"
            style={[
              styles.composerInput,
              { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
            ]}
          />
          <Pressable
            onPress={() => handleSendMessage()}
            disabled={sendingChat || !chatText.trim()}
            style={[
              styles.sendBtn,
              { backgroundColor: colors.accent },
              (!chatText.trim() || sendingChat) && { opacity: 0.5 },
            ]}
          >
            <Ionicons name="send" size={16} color={colors.accentInk} />
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        onScroll={(e) => {
          trackScrollY(e.nativeEvent.contentOffset.y);
          handleScroll(e);
        }}
        scrollEventThrottle={16}
        {...webTouchHandlers}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
          />
        }
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 28, paddingTop: 10 }]}
        showsVerticalScrollIndicator={false}
      >
        {(pullOffset > 12 || refreshing) && (
          <View style={{ alignItems: 'center', paddingVertical: 8 }}>
            <ActivityIndicator size="small" color={colors.accent} />
          </View>
        )}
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
              onChange={(next) => {
                setTab(next);
                setChatTarget(null);
              }}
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
              <Ionicons name="chatbubbles-outline" size={32} color={colors.muted} />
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
            <View style={isDesktop ? styles.splitWrap : styles.list}>
              {/* Conversation List */}
              <View style={isDesktop ? styles.threadCol : styles.list}>
                {visibleRequests.map((req) => {
                  const active = isDesktop && activeChat?.id === req.id;
                  const isDone = req.status === 'completed';
                  const isCancelled = req.status === 'cancelled';
                  const msgs = orderMessages[req.id] ?? [];
                  const lastMsg = msgs[msgs.length - 1];
                  const initials = req.providerName
                    .split(' ')
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join('')
                    .toUpperCase();

                  return (
                    <Pressable
                      key={req.id}
                      onPress={() => openChat(req, true)}
                      style={[
                        styles.threadCard,
                        {
                          backgroundColor: active ? colors.card2 : colors.card,
                          borderColor: active ? colors.accent : colors.line,
                        },
                        Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
                      ]}
                    >
                      <View style={[styles.threadAvatar, { backgroundColor: colors.accent }]}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.accentInk }}>
                          {initials}
                        </Text>
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <View style={styles.threadTopRow}>
                          <Text style={[styles.reqTitle, { color: colors.ink }]} numberOfLines={1}>
                            {req.providerName}
                          </Text>
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '700',
                              color: isDone
                                ? colors.up
                                : isCancelled
                                  ? colors.down
                                  : colors.muted,
                            }}
                          >
                            {t(`requests.status.${req.status}`)}
                          </Text>
                        </View>
                        <Text style={[styles.reqMeta, { color: colors.muted }]} numberOfLines={1}>
                          {lastMsg?.body || getCategoryLabel(req.category, t)}
                        </Text>
                        {Boolean(req.agreedPriceUzs) && (
                          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accent }}>
                            {formatUzs(req.agreedPriceUzs!)} {t('common.currency')}
                          </Text>
                        )}
                      </View>
                    </Pressable>
                  );
                })}
                {hasMoreRequests && (
                  <Pressable
                    onPress={loadMoreRequests}
                    style={[
                      styles.loadMoreBtn,
                      { backgroundColor: colors.card, borderColor: colors.line },
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>
                      +10 ({list.length - visibleRequests.length})
                    </Text>
                  </Pressable>
                )}
              </View>

              {/* Desktop Active Chat Pane */}
              {isDesktop && (
                <View
                  style={[
                    styles.desktopChatCard,
                    { backgroundColor: colors.card, borderColor: colors.line },
                    Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
                  ]}
                >
                  {activeChat ? (
                    renderChatBody(activeChat)
                  ) : (
                    <View style={styles.emptyChatCenter}>
                      <Ionicons name="chatbubble-ellipses-outline" size={30} color={colors.muted} />
                      <Text style={{ color: colors.muted, fontSize: 14 }}>
                        {t('brand.selectChat')}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      {/* Mobile Full Chat Modal */}
      <Modal
        visible={!isDesktop && mobileChatOpen && Boolean(activeChat)}
        transparent
        animationType="fade"
        onRequestClose={() => setMobileChatOpen(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: colors.bg }]}>
          <SafeAreaView style={{ flex: 1 }}>
            {activeChat && renderChatBody(activeChat)}
          </SafeAreaView>
        </View>
      </Modal>

      {/* Review Modal */}
      <Modal
        visible={Boolean(reviewTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setReviewTarget(null)}
      >
        <Pressable style={styles.reviewBackdrop} onPress={() => setReviewTarget(null)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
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
                <Pressable key={star} onPress={() => setRating(star)}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={28}
                    color={star <= rating ? colors.warn : colors.muted}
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
                styles.commentInput,
                { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
              ]}
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setReviewTarget(null)}
                style={[styles.ghostBtn, { flex: 1, alignItems: 'center', backgroundColor: colors.well }]}
              >
                <Text style={[styles.ghostBtnText, { color: colors.ink }]}>{t('common.cancel')}</Text>
              </Pressable>
              <Pressable
                onPress={submitReview}
                style={[styles.primaryBtn, { flex: 1, alignItems: 'center', backgroundColor: colors.accent }]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>{t('common.submit')}</Text>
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
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 96 },
  inner: { gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 30, fontWeight: '600', letterSpacing: -0.6 },
  splitWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  threadCol: {
    width: 350,
    gap: 8,
  },
  list: { gap: 8 },
  threadCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  threadAvatar: {
    width: 42,
    height: 42,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  threadTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  reqTitle: { fontSize: 14.5, fontWeight: '700', flex: 1 },
  reqMeta: { fontSize: 12.5 },
  desktopChatCard: {
    flex: 1,
    height: 580,
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emptyChatCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  chatPane: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  chatTitle: { fontSize: 16, fontWeight: '700' },
  chatSub: { fontSize: 12.5 },
  chatHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chatHeaderBtnText: { fontSize: 12.5, fontWeight: '700' },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dealBar: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dealActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  priceInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priceInput: {
    width: 135,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12.5,
  },
  miniBtn: {
    borderRadius: 9999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  miniBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  messagesScroll: {
    flex: 1,
  },
  messagesList: {
    padding: 16,
    gap: 10,
  },
  chatEmpty: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  photoBtn: {
    width: 38,
    height: 38,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  composerInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 9999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCard: {
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  emptyText: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  loadMoreBtn: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9999,
    borderWidth: 1,
    marginTop: 4,
  },
  modalBackdrop: {
    flex: 1,
  },
  reviewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 24,
    padding: 20,
    gap: 14,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
    borderWidth: 1,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  starsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  commentInput: {
    borderRadius: 14,
    padding: 12,
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: 14.5,
    borderWidth: 1,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
  primaryBtn: { borderRadius: 9999, paddingVertical: 10, paddingHorizontal: 16 },
  primaryBtnText: { fontWeight: '600', fontSize: 13.5 },
  ghostBtn: { borderRadius: 9999, paddingVertical: 10, paddingHorizontal: 14 },
  ghostBtnText: { fontWeight: '600', fontSize: 13.5 },
});
