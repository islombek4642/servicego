import React, { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { formatUzs } from '@/components/ProviderCard';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { THEME } from '@/constants/theme';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { CATEGORIES } from '@/lib/mockData';
import { useAppData } from '@/lib/store';

export default function ReportsScreen() {
  const { t } = useI18n();
  const { isDesktop, width } = useResponsive();
  const { providers, requests } = useAppData();

  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [range, setRange] = useState<'12w' | 'month'>('12w');

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'completed') return requests.filter((r) => r.status === 'completed');
    if (statusFilter === 'active') {
      return requests.filter((r) => r.status === 'pending' || r.status === 'accepted' || r.status === 'in_progress');
    }
    return requests;
  }, [requests, statusFilter]);

  const totalVolume = useMemo(() => {
    const avgRate =
      providers.reduce((sum, p) => sum + p.hourlyRateUzs, 0) / Math.max(providers.length, 1);
    const jobsSum = providers.reduce((sum, p) => sum + p.completedJobs, 0);
    return Math.round((jobsSum + filteredRequests.length) * avgRate);
  }, [filteredRequests.length, providers]);

  const completionRate = useMemo(() => {
    if (requests.length === 0) return 96;
    const done = requests.filter((r) => r.status === 'completed').length;
    return Math.max(82, Math.round(((done + 12) / (requests.length + 12)) * 100));
  }, [requests]);

  const trendSeries = useMemo(
    () =>
      range === '12w'
        ? [18, 24, 21, 30, 35, 33, 42, 46, 44, 53, 58, 64]
        : [38, 44, 41, 49, 52, 57, 61, 64],
    [range]
  );

  const categoryBars = useMemo(() => {
    const items = CATEGORIES.map((c) => {
      const provCount = providers.filter((p) => p.category === c.key).length;
      const reqCount = filteredRequests.filter((r) => r.category === c.key).length;
      const jobs = providers
        .filter((p) => p.category === c.key)
        .reduce((acc, p) => acc + p.completedJobs, 0);
      return {
        key: c.key,
        label: t(`categories.${c.key}`),
        value: jobs + reqCount * 5 + provCount * 10,
      };
    });
    const maxVal = Math.max(...items.map((i) => i.value), 1);
    return items.map((i) => ({ ...i, isPeak: i.value === maxVal, pct: Math.round((i.value / maxVal) * 100) }));
  }, [filteredRequests, providers, t]);

  const handleExportCsv = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const header = 'id,title,provider,category,district,status,created_at\n';
    const rows = filteredRequests
      .map(
        (r) =>
          `"${r.id}","${r.title.replace(/"/g, '""')}","${r.providerName}","${r.category}","${r.district}","${r.status}","${r.createdAt}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'service-go-reports.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const kpiColumns = width >= 1020 ? 4 : width >= 640 ? 2 : 1;
  const kpiWidth = kpiColumns === 4 ? '23.9%' : kpiColumns === 2 ? '48.9%' : '100%';

  // Build SVG path for monochrome area/line chart on web
  const svgW = 520;
  const svgH = 180;
  const padX = 12;
  const padY = 16;
  const maxTrend = Math.max(...trendSeries, 1);
  const minTrend = Math.min(...trendSeries, 0);
  const pts = trendSeries.map((val, idx) => {
    const x = padX + (idx / Math.max(trendSeries.length - 1, 1)) * (svgW - padX * 2);
    const norm = (val - minTrend) / Math.max(maxTrend - minTrend, 1);
    const y = svgH - padY - norm * (svgH - padY * 2);
    return { x, y };
  });
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(svgH - padY).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(svgH - padY).toFixed(1)} Z`;

  return (
    <SafeAreaView style={styles.safe} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && styles.scrollDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.inner}>
          {/* Page Header */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.title}>{t('reports.title')}</Text>
              <Text style={styles.subtitle}>{t('reports.subtitle')}</Text>
            </View>
            <View style={styles.headerRight}>
              {!isDesktop && <LanguageSwitcher />}
              <Pressable onPress={handleExportCsv} style={styles.exportBtn}>
                <Text style={styles.exportBtnText}>{t('reports.exportCsv')}</Text>
              </Pressable>
            </View>
          </View>

          {/* Filter Bar */}
          <View style={styles.filterBar}>
            <View style={styles.pillGroup}>
              {(['all', 'completed', 'active'] as const).map((key) => {
                const active = statusFilter === key;
                const label =
                  key === 'all'
                    ? t('reports.filterAll')
                    : key === 'completed'
                      ? t('reports.filterCompleted')
                      : t('reports.filterActive');
                return (
                  <Pressable
                    key={key}
                    onPress={() => setStatusFilter(key)}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.pillGroup}>
              {(['12w', 'month'] as const).map((key) => {
                const active = range === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setRange(key)}
                    style={[styles.filterPill, active && styles.filterPillActive]}
                  >
                    <Text style={[styles.filterText, active && styles.filterTextActive]}>
                      {key === '12w' ? t('reports.range12w') : t('reports.rangeMonth')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* 4-Column KPI Row */}
          <View style={styles.kpiGrid}>
            <View style={[styles.kpiCard, styles.kpiCardFeatured, { width: kpiWidth }]}>
              <Text style={styles.kpiLabelFeatured}>{t('reports.kpiVolume')}</Text>
              <Text style={[styles.kpiValueFeatured, styles.tabular]}>
                {formatUzs(totalVolume)} {t('common.currency')}
              </Text>
              <Text style={styles.kpiSubFeatured}>{t('reports.kpiVolumeSub')}</Text>
            </View>

            <View style={[styles.kpiCard, { width: kpiWidth }]}>
              <Text style={styles.kpiLabel}>{t('reports.kpiBookings')}</Text>
              <Text style={[styles.kpiValue, styles.tabular]}>{filteredRequests.length}</Text>
              <Text style={styles.kpiSub}>{t('reports.kpiBookingsSub')}</Text>
            </View>

            <View style={[styles.kpiCard, { width: kpiWidth }]}>
              <Text style={styles.kpiLabel}>{t('reports.kpiPros')}</Text>
              <Text style={[styles.kpiValue, styles.tabular]}>{providers.length}</Text>
              <Text style={styles.kpiSub}>{t('reports.kpiProsSub')}</Text>
            </View>

            <View style={[styles.kpiCard, { width: kpiWidth }]}>
              <Text style={styles.kpiLabel}>{t('reports.kpiCompletion')}</Text>
              <Text style={[styles.kpiValue, styles.tabular]}>{completionRate}%</Text>
              <Text style={styles.kpiSub}>{t('reports.kpiCompletionSub')}</Text>
            </View>
          </View>

          {/* 2-Column Analytics Section */}
          <View style={isDesktop ? styles.analyticsRow : styles.analyticsCol}>
            {/* Area / Line Chart */}
            <View style={[styles.chartCard, isDesktop && { flex: 1 }]}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartTitle}>{t('reports.trendTitle')}</Text>
                <Text style={styles.chartSub}>{t('reports.trendSub')}</Text>
              </View>

              {Platform.OS === 'web' ? (
                <View style={styles.svgWrap}>
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', height: 190 }}>
                    <defs>
                      <linearGradient id="sgArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#111111" stopOpacity="0.14" />
                        <stop offset="100%" stopColor="#111111" stopOpacity="0.01" />
                      </linearGradient>
                    </defs>
                    {[0.25, 0.5, 0.75].map((ratio) => {
                      const y = padY + ratio * (svgH - padY * 2);
                      return (
                        <line
                          key={ratio}
                          x1={padX}
                          y1={y}
                          x2={svgW - padX}
                          y2={y}
                          stroke="#E5E5E5"
                          strokeWidth="1"
                        />
                      );
                    })}
                    <path d={areaPath} fill="url(#sgArea)" />
                    <path d={linePath} fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </View>
              ) : (
                <View style={styles.nativeBars}>
                  {trendSeries.map((val, idx) => (
                    <View key={idx} style={styles.nativeBarCol}>
                      <View
                        style={[
                          styles.nativeBar,
                          {
                            height: Math.max(12, Math.round((val / maxTrend) * 120)),
                            backgroundColor: idx === trendSeries.length - 1 ? '#111111' : '#D4D4D4',
                          },
                        ]}
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Monochrome Bar Chart */}
            <View style={[styles.chartCard, isDesktop && { flex: 1 }]}>
              <View style={styles.chartHeader}>
                <Text style={styles.chartTitle}>{t('reports.categoryTitle')}</Text>
                <Text style={styles.chartSub}>{t('reports.categorySub')}</Text>
              </View>

              <View style={styles.barChartArea}>
                {categoryBars.map((bar) => (
                  <View key={bar.key} style={styles.barCol}>
                    <Text style={[styles.barVal, styles.tabular]}>{bar.value}</Text>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          {
                            height: `${Math.max(14, bar.pct)}%`,
                            backgroundColor: bar.isPeak ? '#111111' : '#D4D4D4',
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.barLabel} numberOfLines={1}>
                      {bar.label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 36 },
  scrollDesktop: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 56 },
  inner: { gap: 18 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  title: { fontSize: 28, fontWeight: '800', color: THEME.text, letterSpacing: -0.5 },
  subtitle: { fontSize: 13.5, color: THEME.textMuted },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exportBtn: {
    backgroundColor: '#111111',
    borderRadius: 9999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  exportBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  pillGroup: {
    flexDirection: 'row',
    backgroundColor: THEME.surface,
    borderRadius: 9999,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 4,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 9999,
  },
  filterPillActive: { backgroundColor: '#111111' },
  filterText: { fontSize: 12.5, fontWeight: '600', color: THEME.textMuted },
  filterTextActive: { color: '#FFFFFF' },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kpiCard: {
    backgroundColor: THEME.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 8,
  },
  kpiCardFeatured: {
    backgroundColor: '#111111',
    borderColor: '#111111',
  },
  kpiLabelFeatured: { fontSize: 13, fontWeight: '600', color: '#A3A3A3' },
  kpiValueFeatured: { fontSize: 24, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.4 },
  kpiSubFeatured: { fontSize: 12, color: '#D4D4D4' },
  kpiLabel: { fontSize: 13, fontWeight: '600', color: THEME.textMuted },
  kpiValue: { fontSize: 26, fontWeight: '800', color: THEME.text, letterSpacing: -0.4 },
  kpiSub: { fontSize: 12, color: THEME.textMuted },
  tabular: { fontVariant: ['tabular-nums'] },
  analyticsRow: { flexDirection: 'row', gap: 16 },
  analyticsCol: { gap: 16 },
  chartCard: {
    backgroundColor: THEME.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 14,
  },
  chartHeader: { gap: 2 },
  chartTitle: { fontSize: 16, fontWeight: '700', color: THEME.text },
  chartSub: { fontSize: 12.5, color: THEME.textMuted },
  svgWrap: { width: '100%', paddingTop: 4 },
  nativeBars: {
    height: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingTop: 12,
  },
  nativeBarCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  nativeBar: { width: '100%', borderRadius: 6 },
  barChartArea: {
    height: 190,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingTop: 10,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barVal: { fontSize: 11.5, fontWeight: '600', color: THEME.textMuted },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: '72%',
    borderRadius: 8,
  },
  barLabel: { fontSize: 11, fontWeight: '600', color: THEME.textSecondary },
});
