import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';

export default function AdminScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const { session, providers, reports, verifyProvider, resolveReport, refreshData } = useAppData();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshData();
    } finally {
      setRefreshing(false);
    }
  };

  const isAdmin = !session.isDemo && session.role === 'admin';

  const pendingProviders = useMemo(
    () => providers.filter((p) => p.verificationStatus === 'pending'),
    [providers]
  );

  const openReports = useMemo(
    () => reports.filter((r) => r.status === 'open'),
    [reports]
  );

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
        <ResponsiveContainer narrow style={styles.inner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
            style={styles.navBack}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
            <Text style={[styles.navBackText, { color: colors.ink }]}>{t('common.back')}</Text>
          </Pressable>

          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.ink }]}>{t('admin.title')}</Text>
            <Text style={[styles.sub, { color: colors.muted }]}>{t('admin.subtitle')}</Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>
              {t('admin.pendingVerifications')} ({pendingProviders.length})
            </Text>
            {pendingProviders.length === 0 ? (
              <Text style={[styles.empty, { color: colors.muted }]}>{t('admin.noPending')}</Text>
            ) : (
              pendingProviders.map((prov) => (
                <View key={prov.id} style={[styles.itemRow, { borderTopColor: colors.line }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.itemTitle, { color: colors.ink }]}>{prov.fullName}</Text>
                    <Text style={[styles.itemSub, { color: colors.muted }]}>
                      {prov.category} · {prov.phone}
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
              ))
            )}
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>
              {t('admin.reportsTitle')} ({openReports.length})
            </Text>
            {openReports.length === 0 ? (
              <Text style={[styles.empty, { color: colors.muted }]}>{t('admin.noReports')}</Text>
            ) : (
              openReports.map((rep) => (
                <View key={rep.id} style={[styles.itemRow, { borderTopColor: colors.line }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.itemTitle, { color: colors.ink }]}>
                      {rep.providerName || rep.providerId} — {rep.reason}
                    </Text>
                    {Boolean(rep.details) && (
                      <Text style={[styles.itemSub, { color: colors.muted }]}>{rep.details}</Text>
                    )}
                  </View>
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
                </View>
              ))
            )}
          </View>
        </ResponsiveContainer>
      </ScrollView>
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
  header: { gap: 4 },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5 },
  sub: { fontSize: 14 },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  empty: { fontSize: 13.5 },
  itemRow: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  itemSub: { fontSize: 12.5 },
  actions: { flexDirection: 'row', gap: 6 },
  actionBtn: { borderRadius: 9999, paddingHorizontal: 12, paddingVertical: 7 },
  actionText: { fontSize: 12.5, fontWeight: '600' },
});

