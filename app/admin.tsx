import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AdminCharts } from '@/components/AdminCharts';
import { PaginationBar } from '@/components/PaginationBar';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { SlidingSegmented } from '@/components/SlidingSegmented';
import { useResponsive } from '@/hooks/useResponsive';
import { useWebPullRefresh } from '@/hooks/useWebPullRefresh';
import { useI18n } from '@/lib/i18n';
import { getCategoryLabel } from '@/lib/mockData';
import { openPhoneCall } from '@/lib/phone';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { AdminUserProfile } from '@/lib/types';

type AdminTab = 'overview' | 'users' | 'pros' | 'orders' | 'reports';

export default function AdminScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const {
    session,
    providers,
    requests,
    reports,
    adminUsers,
    verifyProvider,
    toggleProviderFeatured,
    updateUserRole,
    resolveReport,
    refreshData,
  } = useAppData();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<AdminUserProfile | null>(null);
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const PAGE_SIZE = 8;

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshData();
    } finally {
      setRefreshing(false);
    }
  };
  const { pullOffset, trackScrollY, webTouchHandlers } = useWebPullRefresh(handleRefresh);

  const isAdmin = !session.isDemo && session.role === 'admin';

  const pendingProviders = useMemo(
    () => providers.filter((p) => p.verificationStatus === 'pending'),
    [providers]
  );

  const openReports = useMemo(
    () => reports.filter((r) => r.status === 'open'),
    [reports]
  );

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return adminUsers;
    return adminUsers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        (u.phone && u.phone.toLowerCase().includes(q))
    );
  }, [adminUsers, searchQuery]);

  const filteredProviders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return providers;
    return providers.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.district.toLowerCase().includes(q)
    );
  }, [providers, searchQuery]);

  if (!isAdmin) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]}>
        <View style={styles.center}>
          <Ionicons name="lock-closed-outline" size={32} color={colors.muted} />
          <Text style={[styles.deniedText, { color: colors.ink }]}>{t('admin.accessDenied')}</Text>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
            style={[styles.pillBtn, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.pillBtnText, { color: colors.accentInk }]}>{t('common.back')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        onScroll={(e) => trackScrollY(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={16}
        {...webTouchHandlers}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accent} />
        }
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 28, paddingTop: 10 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.inner}>
          {(pullOffset > 12 || refreshing) && (
            <View style={{ alignItems: 'center', paddingVertical: 6 }}>
              <ActivityIndicator size="small" color={colors.accent} />
            </View>
          )}

          {!isDesktop && (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
              style={styles.navBack}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={20} color={colors.ink} />
              <Text style={[styles.navBackText, { color: colors.ink }]}>{t('common.back')}</Text>
            </Pressable>
          )}

          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.ink }]}>{t('admin.title')}</Text>
              <Text style={[styles.sub, { color: colors.muted }]}>{t('admin.subtitle')}</Text>
            </View>
            <Pressable
              onPress={handleRefresh}
              style={[styles.refreshBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <Ionicons name="refresh" size={16} color={colors.ink} />
            </Pressable>
          </View>

          {/* Multi-Page Admin Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <SlidingSegmented
              variant="muted"
              value={tab}
              onChange={(next) => {
                setTab(next);
                setSearchQuery('');
                setPage(1);
              }}
              options={[
                { key: 'overview', label: t('admin.tabOverview') },
                { key: 'users', label: `${t('admin.tabUsers')} (${adminUsers.length})` },
                { key: 'pros', label: `${t('admin.tabPros')} (${providers.length})` },
                { key: 'orders', label: `${t('admin.tabOrders')} (${requests.length})` },
                { key: 'reports', label: `${t('admin.tabReports')} (${openReports.length})` },
              ]}
            />
          </ScrollView>

          {/* TAB 1: OVERVIEW + ANIMATED CHARTS */}
          {tab === 'overview' && (
            <View style={{ gap: 12 }}>
              <View style={styles.kpiGrid}>
                {[
                  { label: t('admin.kpiUsers'), val: adminUsers.length, icon: 'people-outline' as const, accent: colors.accent },
                  { label: t('admin.kpiPros'), val: providers.length, icon: 'construct-outline' as const, accent: colors.up },
                  { label: t('admin.kpiOrders'), val: requests.length, icon: 'chatbubbles-outline' as const, accent: colors.warn },
                  { label: t('admin.kpiReports'), val: openReports.length, icon: 'flag-outline' as const, accent: colors.down },
                ].map((kpi) => (
                  <View
                    key={kpi.label}
                    style={[
                      styles.kpiCard,
                      {
                        width: isDesktop ? '24%' : '48%',
                        backgroundColor: colors.card,
                        borderColor: colors.line,
                      },
                    ]}
                  >
                    <View style={styles.kpiTop}>
                      <Text style={[styles.kpiLabel, { color: colors.muted }]} numberOfLines={1}>
                        {kpi.label}
                      </Text>
                      <Ionicons name={kpi.icon} size={17} color={kpi.accent} />
                    </View>
                    <Text style={[styles.kpiVal, { color: colors.ink }]}>{kpi.val}</Text>
                  </View>
                ))}
              </View>

              <AdminCharts providers={providers} requests={requests} isDesktop={isDesktop} />
            </View>
          )}

          {/* TAB 2: REGISTERED USERS */}
          {tab === 'users' && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <TextInput
                value={searchQuery}
                onChangeText={(v) => {
                  setSearchQuery(v);
                  setPage(1);
                }}
                placeholder={t('admin.searchUsers')}
                placeholderTextColor={colors.muted}
                style={[
                  styles.searchInput,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
              />
              {filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((u) => {
                const isSelf = u.id === session.id;
                const nextRole = u.role === 'admin' ? 'client' : 'admin';
                return (
                  <View key={u.id} style={[styles.itemRow, { borderTopColor: colors.line }]}>
                    <Pressable
                      onPress={() => setSelectedUser(u)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}
                    >
                      {u.avatarUrl ? (
                        <Image source={{ uri: u.avatarUrl }} style={styles.userAvatar} />
                      ) : (
                        <View style={[styles.userAvatar, { backgroundColor: colors.accent }]}>
                          <Text style={{ color: colors.accentInk, fontSize: 12, fontWeight: '700' }}>
                            {u.fullName.slice(0, 2).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.itemTitle, { color: colors.ink }]} numberOfLines={1}>
                          {u.fullName}
                        </Text>
                        <Text style={[styles.itemSub, { color: colors.muted }]} numberOfLines={1}>
                          {u.role.toUpperCase()} · {u.preferredLanguage.toUpperCase()}
                          {u.phone ? ` · ${u.phone}` : ''}
                        </Text>
                      </View>
                    </Pressable>
                    {!isSelf && (
                      <Pressable
                        onPress={() => updateUserRole(u.id, nextRole)}
                        style={[
                          styles.actionBtn,
                          { backgroundColor: u.role === 'admin' ? colors.well : colors.accent },
                        ]}
                      >
                        <Text
                          style={[
                            styles.actionText,
                            { color: u.role === 'admin' ? colors.ink : colors.accentInk },
                          ]}
                        >
                          {u.role === 'admin' ? t('admin.makeClient') : t('admin.makeAdmin')}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                );
              })}
              <PaginationBar
                page={page}
                pageSize={PAGE_SIZE}
                totalItems={filteredUsers.length}
                onPageChange={setPage}
              />
            </View>
          )}

          {/* TAB 3: SPECIALISTS & VERIFICATION */}
          {tab === 'pros' && (
            <View style={{ gap: 12 }}>
              {pendingProviders.length > 0 && (
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
                  <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                    {t('admin.pendingVerifications')} ({pendingProviders.length})
                  </Text>
                  {pendingProviders.map((prov) => (
                    <View key={prov.id} style={[styles.itemRow, { borderTopColor: colors.line }]}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.itemTitle, { color: colors.ink }]}>{prov.fullName}</Text>
                        <Text style={[styles.itemSub, { color: colors.muted }]}>
                          {getCategoryLabel(prov.category, t)} · {prov.phone}
                        </Text>
                      </View>
                      <View style={styles.actions}>
                        <Pressable
                          onPress={() => verifyProvider(prov.id, 'verified')}
                          style={[styles.actionBtn, { backgroundColor: colors.accent }]}
                        >
                          <Text style={[styles.actionText, { color: colors.accentInk }]}>
                            {t('admin.approve')}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => verifyProvider(prov.id, 'unverified')}
                          style={[styles.actionBtn, { backgroundColor: colors.well }]}
                        >
                          <Text style={[styles.actionText, { color: colors.ink }]}>
                            {t('admin.reject')}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
                <TextInput
                  value={searchQuery}
                  onChangeText={(v) => {
                    setSearchQuery(v);
                    setPage(1);
                  }}
                  placeholder={t('common.searchPlaceholder')}
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.searchInput,
                    { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                  ]}
                />
                {filteredProviders.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((prov) => {
                  const verified = prov.isVerified || prov.verificationStatus === 'verified';
                  return (
                    <View key={prov.id} style={[styles.itemRow, { borderTopColor: colors.line }]}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.itemTitle, { color: colors.ink }]} numberOfLines={1}>
                          {prov.fullName} {verified ? '✓' : ''}
                        </Text>
                        <Text style={[styles.itemSub, { color: colors.muted }]} numberOfLines={1}>
                          {getCategoryLabel(prov.category, t)} · ★ {prov.ratingAvg.toFixed(1)}
                        </Text>
                      </View>
                      <View style={styles.actions}>
                        <Pressable
                          onPress={() => toggleProviderFeatured(prov.id, !prov.isFeatured)}
                          style={[
                            styles.actionBtn,
                            { backgroundColor: prov.isFeatured ? colors.accent : colors.well },
                          ]}
                        >
                          <Text
                            style={[
                              styles.actionText,
                              { color: prov.isFeatured ? colors.accentInk : colors.ink },
                            ]}
                          >
                            {t('admin.toggleFeatured')}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            verifyProvider(prov.id, verified ? 'unverified' : 'verified')
                          }
                          style={[styles.actionBtn, { backgroundColor: colors.well }]}
                        >
                          <Text style={[styles.actionText, { color: colors.ink }]}>
                            {verified ? t('admin.reject') : t('admin.approve')}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
                <PaginationBar
                  page={page}
                  pageSize={PAGE_SIZE}
                  totalItems={filteredProviders.length}
                  onPageChange={setPage}
                />
              </View>
            </View>
          )}

          {/* TAB 4: PLATFORM CHATS & ORDERS */}
          {tab === 'orders' && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                {t('admin.tabOrders')} ({requests.length})
              </Text>
              {requests.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((r) => (
                <View key={r.id} style={[styles.itemRow, { borderTopColor: colors.line }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.itemTitle, { color: colors.ink }]} numberOfLines={1}>
                      {r.title}
                    </Text>
                    <Text style={[styles.itemSub, { color: colors.muted }]} numberOfLines={1}>
                      {r.providerName} · {t(`requests.status.${r.status}`)} · {r.clientPhone}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accent }}>
                    {r.agreedPriceUzs ? `${r.agreedPriceUzs.toLocaleString()} UZS` : r.preferredDate}
                  </Text>
                </View>
              ))}
              <PaginationBar
                page={page}
                pageSize={PAGE_SIZE}
                totalItems={requests.length}
                onPageChange={setPage}
              />
            </View>
          )}

          {/* TAB 5: REPORTS */}
          {tab === 'reports' && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                {t('admin.reportsTitle')} ({openReports.length})
              </Text>
              {reports.length === 0 ? (
                <Text style={[styles.empty, { color: colors.muted }]}>{t('admin.noReports')}</Text>
              ) : (
                reports.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((rep) => (
                  <View key={rep.id} style={[styles.itemRow, { borderTopColor: colors.line }]}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.itemTitle, { color: colors.ink }]}>
                        {rep.providerName || rep.providerId} — {rep.reason}
                      </Text>
                      {Boolean(rep.details) && (
                        <Text style={[styles.itemSub, { color: colors.muted }]}>{rep.details}</Text>
                      )}
                    </View>
                    {rep.status === 'open' ? (
                      <View style={styles.actions}>
                        <Pressable
                          onPress={() => resolveReport(rep.id, 'resolved')}
                          style={[styles.actionBtn, { backgroundColor: colors.accent }]}
                        >
                          <Text style={[styles.actionText, { color: colors.accentInk }]}>
                            {t('admin.resolve')}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => resolveReport(rep.id, 'dismissed')}
                          style={[styles.actionBtn, { backgroundColor: colors.well }]}
                        >
                          <Text style={[styles.actionText, { color: colors.ink }]}>
                            {t('admin.dismiss')}
                          </Text>
                        </Pressable>
                      </View>
                    ) : (
                      <Text style={{ fontSize: 12, fontWeight: '600', color: colors.muted }}>
                        {rep.status}
                      </Text>
                    )}
                  </View>
                ))
              )}
              <PaginationBar
                page={page}
                pageSize={PAGE_SIZE}
                totalItems={reports.length}
                onPageChange={setPage}
              />
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>
      {/* User Profile Detail Modal */}
      <Modal
        visible={Boolean(selectedUser)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedUser(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setSelectedUser(null)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.line },
            ]}
          >
            {selectedUser && (() => {
              const linkedPro = providers.find((p) => p.userId === selectedUser.id);
              const userOrders = requests.filter((r) => r.clientId === selectedUser.id);
              const isSelf = selectedUser.id === session.id;
              const nextRole = selectedUser.role === 'admin' ? 'client' : 'admin';

              return (
                <>
                  <View style={styles.modalHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                      {selectedUser.avatarUrl ? (
                        <Image source={{ uri: selectedUser.avatarUrl }} style={styles.modalAvatar} />
                      ) : (
                        <View style={[styles.modalAvatar, { backgroundColor: colors.accent }]}>
                          <Text style={{ color: colors.accentInk, fontSize: 18, fontWeight: '800' }}>
                            {selectedUser.fullName.slice(0, 2).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.modalName, { color: colors.ink }]} numberOfLines={1}>
                          {selectedUser.fullName}
                        </Text>
                        <Text style={[styles.itemSub, { color: colors.muted }]}>
                          {selectedUser.role.toUpperCase()} · {selectedUser.preferredLanguage.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => setSelectedUser(null)}
                      style={[styles.refreshBtn, { backgroundColor: colors.well, borderColor: colors.line }]}
                    >
                      <Ionicons name="close" size={18} color={colors.ink} />
                    </Pressable>
                  </View>

                  <View style={[styles.detailBox, { backgroundColor: colors.raised, borderColor: colors.line }]}>
                    <Text style={[styles.itemSub, { color: colors.muted }]}>
                      ID: {selectedUser.id}
                    </Text>
                    <Text style={[styles.itemSub, { color: colors.muted }]}>
                      {selectedUser.createdAt.slice(0, 10)}
                    </Text>
                    {Boolean(selectedUser.phone) && (
                      <Pressable
                        onPress={() => openPhoneCall(selectedUser.phone!)}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}
                      >
                        <Ionicons name="call-outline" size={14} color={colors.accent} />
                        <Text style={{ fontSize: 13.5, fontWeight: '600', color: colors.accent }}>
                          {selectedUser.phone}
                        </Text>
                      </Pressable>
                    )}
                  </View>

                  <View style={[styles.detailBox, { backgroundColor: colors.raised, borderColor: colors.line }]}>
                    <Text style={[styles.itemTitle, { color: colors.ink }]}>
                      {t('admin.tabOrders')}: {userOrders.length}
                    </Text>
                    {linkedPro && (
                      <Pressable
                        onPress={() => {
                          setSelectedUser(null);
                          router.push(`/provider/${linkedPro.id}`);
                        }}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}
                      >
                        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.accent }}>
                          {t('tabs.proProfile')}: {linkedPro.fullName} (★ {linkedPro.ratingAvg.toFixed(1)})
                        </Text>
                        <Ionicons name="chevron-forward" size={15} color={colors.accent} />
                      </Pressable>
                    )}
                  </View>

                  {!isSelf && (
                    <Pressable
                      onPress={async () => {
                        await updateUserRole(selectedUser.id, nextRole);
                        setSelectedUser({ ...selectedUser, role: nextRole });
                      }}
                      style={[
                        styles.pillBtn,
                        {
                          backgroundColor: selectedUser.role === 'admin' ? colors.well : colors.accent,
                          alignItems: 'center',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pillBtnText,
                          { color: selectedUser.role === 'admin' ? colors.ink : colors.accentInk },
                        ]}
                      >
                        {selectedUser.role === 'admin' ? t('admin.makeClient') : t('admin.makeAdmin')}
                      </Text>
                    </Pressable>
                  )}
                </>
              );
            })()}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 48 },
  inner: { gap: 14 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12 },
  deniedText: { fontSize: 16, fontWeight: '600', textAlign: 'center' },
  pillBtn: { borderRadius: 9999, paddingHorizontal: 18, paddingVertical: 10 },
  pillBtnText: { fontSize: 14, fontWeight: '700' },
  navBack: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  navBackText: { fontSize: 15, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  sub: { fontSize: 14 },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 9999,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  kpiCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  kpiTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  kpiLabel: { fontSize: 12.5, fontWeight: '600', flex: 1 },
  kpiVal: { fontSize: 26, fontWeight: '800' },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  searchInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  empty: { fontSize: 13.5 },
  itemRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  itemSub: { fontSize: 12.5 },
  actions: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  actionBtn: { borderRadius: 9999, paddingHorizontal: 12, paddingVertical: 7 },
  actionText: { fontSize: 12, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalAvatar: {
    width: 52,
    height: 52,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalName: { fontSize: 17, fontWeight: '800' },
  detailBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
});
