import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { formatUzs } from '@/components/ProviderCard';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { getDistrictLabel } from '@/lib/locations';
import { CATEGORIES } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';

function SlidingSeg<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
}) {
  const { colors } = useThemeMode();
  const activeIdx = Math.max(0, options.findIndex((o) => o.key === value));
  const [layouts, setLayouts] = useState<Record<number, { x: number; width: number }>>({});
  const thumbX = useRef(new Animated.Value(3)).current;
  const thumbW = useRef(new Animated.Value(60)).current;
  const init = useRef(false);

  useEffect(() => {
    const target = layouts[activeIdx];
    if (!target) return;
    if (!init.current) {
      thumbX.setValue(target.x);
      thumbW.setValue(target.width);
      init.current = true;
      return;
    }
    Animated.parallel([
      Animated.timing(thumbX, {
        toValue: target.x,
        duration: 240,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: false,
      }),
      Animated.timing(thumbW, {
        toValue: target.width,
        duration: 240,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: false,
      }),
    ]).start();
  }, [activeIdx, layouts, thumbW, thumbX]);

  return (
    <View
      style={[
        styles.segWrap,
        { backgroundColor: colors.segBg, borderColor: colors.line },
      ]}
    >
      {layouts[activeIdx] &&
        (Platform.OS === 'web' ? (
          <View
            pointerEvents="none"
            style={[
              styles.segThumb,
              {
                backgroundColor: colors.segThumb,
                borderColor: colors.line,
                width: layouts[activeIdx].width,
                left: 3,
                transform: [{ translateX: layouts[activeIdx].x - 3 }],
                transitionProperty: 'transform, width, background-color',
                transitionDuration: '240ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              },
            ]}
          />
        ) : (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.segThumb,
              {
                backgroundColor: colors.segThumb,
                borderColor: colors.line,
                left: thumbX,
                width: thumbW,
              },
            ]}
          />
        ))}
      {options.map((opt, idx) => {
        const active = idx === activeIdx;
        return (
          <Pressable
            key={opt.key}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout;
              setLayouts((prev) =>
                prev[idx]?.x === x && prev[idx]?.width === width
                  ? prev
                  : { ...prev, [idx]: { x, width } }
              );
            }}
            onPress={() => onChange(opt.key)}
            style={styles.segBtn}
          >
            <Text style={[styles.segText, { color: active ? colors.ink : colors.muted }]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export default function ReportsScreen() {
  const { lang, t } = useI18n();
  const { isDesktop, width } = useResponsive();
  const { providers, requests } = useAppData();
  const { colors } = useThemeMode();

  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'active'>('all');
  const [range, setRange] = useState<'12w' | 'month'>('12w');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverBarIdx, setHoverBarIdx] = useState<number | null>(null);

  const barAnim = useRef(new Animated.Value(0)).current;
  const markAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    markAnim.setValue(0);
    Animated.timing(markAnim, {
      toValue: 1,
      duration: 500,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
  }, [markAnim]);

  useEffect(() => {
    barAnim.setValue(0.05);
    Animated.timing(barAnim, {
      toValue: 1,
      duration: 420,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
  }, [barAnim, range, statusFilter]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'completed') return requests.filter((r) => r.status === 'completed');
    if (statusFilter === 'active') {
      return requests.filter(
        (r) => r.status === 'pending' || r.status === 'accepted' || r.status === 'in_progress'
      );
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
        ? [
            { label: 'W1', total: 118, completed: 96 },
            { label: 'W2', total: 134, completed: 112 },
            { label: 'W3', total: 126, completed: 105 },
            { label: 'W4', total: 158, completed: 132 },
            { label: 'W5', total: 175, completed: 148 },
            { label: 'W6', total: 168, completed: 141 },
            { label: 'W7', total: 196, completed: 169 },
            { label: 'W8', total: 214, completed: 184 },
            { label: 'W9', total: 205, completed: 177 },
            { label: 'W10', total: 229, completed: 198 },
            { label: 'W11', total: 242, completed: 211 },
            { label: 'W12', total: 251 + filteredRequests.length, completed: 224 },
          ]
        : [
            { label: 'W9', total: 182, completed: 154 },
            { label: 'W10', total: 204, completed: 172 },
            { label: 'W11', total: 219, completed: 189 },
            { label: 'W12', total: 251 + filteredRequests.length, completed: 224 },
          ],
    [filteredRequests.length, range]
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
    return items.map((i) => ({
      ...i,
      isPeak: i.value === maxVal,
      ratio: Math.max(0.14, i.value / maxVal),
    }));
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

  // SVG geometry
  const svgW = 797;
  const svgH = 220;
  const padX = 14;
  const padY = 18;
  const maxTrend = Math.max(...trendSeries.map((d) => d.total), 1);
  const mainPts = trendSeries.map((d, idx) => ({
    x: padX + (idx / Math.max(trendSeries.length - 1, 1)) * (svgW - padX * 2),
    y: svgH - padY - (d.total / maxTrend) * (svgH - padY * 2),
  }));
  const cmpPts = trendSeries.map((d, idx) => ({
    x: padX + (idx / Math.max(trendSeries.length - 1, 1)) * (svgW - padX * 2),
    y: svgH - padY - (d.completed / maxTrend) * (svgH - padY * 2),
  }));
  const linePath = buildSmoothPath(mainPts);
  const cmpPath = buildSmoothPath(cmpPts);
  const areaPath = `${linePath} L ${mainPts[mainPts.length - 1].x.toFixed(1)} ${(svgH - padY).toFixed(1)} L ${mainPts[0].x.toFixed(1)} ${(svgH - padY).toFixed(1)} Z`;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && styles.scrollDesktop]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.inner}>
          {/* Page Header */}
          <View style={styles.headerRow}>
            <View style={{ gap: 6 }}>
              <View style={styles.h1Wrap}>
                <Text style={[styles.title, { color: colors.ink }]}>{t('reports.title')}</Text>
                <Animated.View
                  style={[
                    styles.h1Mark,
                    {
                      backgroundColor: colors.muted,
                      transform: [{ scaleX: markAnim }],
                    },
                  ]}
                />
              </View>
              <Text style={[styles.subtitle, { color: colors.muted }]}>{t('reports.subtitle')}</Text>
            </View>

            <View style={styles.headerRight}>
              {!isDesktop && <LanguageSwitcher />}
              <Pressable
                onPress={handleExportCsv}
                style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
                  styles.exportBtn,
                  { backgroundColor: colors.accent },
                  hovered && { opacity: 0.9 },
                  pressed && { transform: [{ scale: 0.98 }] },
                ]}
              >
                <Text style={[styles.exportBtnText, { color: colors.accentInk }]}>
                  {t('reports.exportCsv')}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Filter Bar */}
          <View style={styles.filterBar}>
            <SlidingSeg
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { key: 'all', label: t('reports.filterAll') },
                { key: 'completed', label: t('reports.filterCompleted') },
                { key: 'active', label: t('reports.filterActive') },
              ]}
            />
            <SlidingSeg
              value={range}
              onChange={setRange}
              options={[
                { key: '12w', label: t('reports.range12w') },
                { key: 'month', label: t('reports.rangeMonth') },
              ]}
            />
          </View>

          {/* 4-Column KPI Row */}
          <View style={styles.kpiGrid}>
            <View
              style={[
                styles.kpiCard,
                {
                  width: kpiWidth,
                  backgroundColor: colors.inkCard,
                  borderColor: 'rgba(255,255,255,0.1)',
                },
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={[styles.kpiLabel, { color: colors.inkCardMuted }]}>
                  {t('reports.kpiVolume')}
                </Text>
                <View style={[styles.deltaPill, { backgroundColor: colors.upSoft }]}>
                  <Text style={[styles.deltaText, { color: colors.up }]}>↑ 18%</Text>
                </View>
              </View>
              <Text style={[styles.kpiValue, styles.tabular, { color: colors.inkCardText }]}>
                {formatUzs(totalVolume)} {t('common.currency')}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.inkCardMuted }]}>
                {t('reports.kpiVolumeSub')}
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { width: kpiWidth, backgroundColor: colors.card, borderColor: colors.line },
              ]}
            >
              <Text style={[styles.kpiLabel, { color: colors.muted }]}>
                {t('reports.kpiBookings')}
              </Text>
              <Text style={[styles.kpiValue, styles.tabular, { color: colors.ink }]}>
                {filteredRequests.length}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.muted }]}>
                {t('reports.kpiBookingsSub')}
              </Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { width: kpiWidth, backgroundColor: colors.card, borderColor: colors.line },
              ]}
            >
              <Text style={[styles.kpiLabel, { color: colors.muted }]}>{t('reports.kpiPros')}</Text>
              <Text style={[styles.kpiValue, styles.tabular, { color: colors.ink }]}>
                {providers.length}
              </Text>
              <Text style={[styles.kpiSub, { color: colors.muted }]}>{t('reports.kpiProsSub')}</Text>
            </View>

            <View
              style={[
                styles.kpiCard,
                { width: kpiWidth, backgroundColor: colors.card, borderColor: colors.line },
              ]}
            >
              <Text style={[styles.kpiLabel, { color: colors.muted }]}>
                {t('reports.kpiCompletion')}
              </Text>
              <Text style={[styles.kpiValue, styles.tabular, { color: colors.ink }]}>
                {completionRate}%
              </Text>
              <Text style={[styles.kpiSub, { color: colors.muted }]}>
                {t('reports.kpiCompletionSub')}
              </Text>
            </View>
          </View>

          {/* 2-Column Analytics Section (1.7fr : 1fr) */}
          <View style={isDesktop ? styles.analyticsRow : styles.analyticsCol}>
            {/* Left Area/Line Chart */}
            <View
              style={[
                styles.chartCard,
                isDesktop && { flex: 1.7 },
                { backgroundColor: colors.card, borderColor: colors.line },
              ]}
            >
              <View style={styles.chartHeader}>
                <Text style={[styles.chartTitle, { color: colors.ink }]}>
                  {t('reports.trendTitle')}
                </Text>
                <Text style={[styles.chartSub, { color: colors.muted }]}>
                  {t('reports.trendSub')}
                </Text>
              </View>

              {Platform.OS === 'web' ? (
                <View
                  style={styles.svgWrap}
                  // @ts-expect-error web pointer events for interactive chart hover
                  onMouseMove={(e: { currentTarget: HTMLElement; clientX: number }) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    const idx = Math.round(rel * (trendSeries.length - 1));
                    setHoverIdx(idx);
                  }}
                  onMouseLeave={() => setHoverIdx(null)}
                >
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', height: 210, overflow: 'visible' }}>
                    {[0.2, 0.4, 0.6, 0.8].map((ratio) => {
                      const y = padY + ratio * (svgH - padY * 2);
                      return (
                        <line
                          key={ratio}
                          x1={padX}
                          y1={y}
                          x2={svgW - padX}
                          y2={y}
                          stroke={colors.line2}
                          strokeWidth="1"
                          strokeDasharray="4 4"
                        />
                      );
                    })}
                    <line
                      x1={padX}
                      y1={svgH - padY}
                      x2={svgW - padX}
                      y2={svgH - padY}
                      stroke={colors.line2}
                      strokeWidth="1"
                    />
                    <path d={areaPath} fill={colors.well} opacity={0.65} />
                    <path
                      d={cmpPath}
                      fill="none"
                      stroke={colors.barDefault}
                      strokeWidth="1.6"
                      strokeDasharray="4 5"
                    />
                    <path
                      d={linePath}
                      fill="none"
                      stroke={colors.ink}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {hoverIdx !== null && mainPts[hoverIdx] && (
                      <>
                        <line
                          x1={mainPts[hoverIdx].x}
                          y1={padY}
                          x2={mainPts[hoverIdx].x}
                          y2={svgH - padY}
                          stroke={colors.line2}
                          strokeWidth="1"
                        />
                        <circle
                          cx={mainPts[hoverIdx].x}
                          cy={mainPts[hoverIdx].y}
                          r={5}
                          fill={colors.card}
                          stroke={colors.ink}
                          strokeWidth={2.5}
                        />
                      </>
                    )}
                  </svg>

                  {hoverIdx !== null && trendSeries[hoverIdx] && (
                    <View
                      style={[
                        styles.chartTip,
                        {
                          backgroundColor: colors.tooltipBg,
                          left: `${Math.min(82, Math.max(8, (hoverIdx / (trendSeries.length - 1)) * 88))}%`,
                        },
                      ]}
                    >
                      <Text style={[styles.chartTipVal, { color: colors.tooltipText }]}>
                        {trendSeries[hoverIdx].total}
                      </Text>
                      <Text style={[styles.chartTipSub, { color: colors.tooltipText }]}>
                        {trendSeries[hoverIdx].label}
                      </Text>
                    </View>
                  )}
                </View>
              ) : (
                <View style={styles.nativeBars}>
                  {trendSeries.map((item, idx) => (
                    <View key={idx} style={styles.nativeBarCol}>
                      <View
                        style={[
                          styles.nativeBar,
                          {
                            height: Math.max(12, Math.round((item.total / maxTrend) * 120)),
                            backgroundColor: idx === trendSeries.length - 1 ? colors.ink : colors.barDefault,
                          },
                        ]}
                      />
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Right Bar Chart */}
            <View
              style={[
                styles.chartCard,
                isDesktop && { flex: 1 },
                { backgroundColor: colors.card, borderColor: colors.line },
              ]}
            >
              <View style={styles.chartHeader}>
                <Text style={[styles.chartTitle, { color: colors.ink }]}>
                  {t('reports.categoryTitle')}
                </Text>
                <Text style={[styles.chartSub, { color: colors.muted }]}>
                  {t('reports.categorySub')}
                </Text>
              </View>

              <View style={styles.barChartArea}>
                {categoryBars.map((bar, idx) => {
                  const highlighted = hoverBarIdx === idx || (hoverBarIdx === null && bar.isPeak);
                  const dimmed = hoverBarIdx !== null && hoverBarIdx !== idx;
                  return (
                    <Pressable
                      key={bar.key}
                      onHoverIn={() => setHoverBarIdx(idx)}
                      onHoverOut={() => setHoverBarIdx(null)}
                      style={[styles.barCol, dimmed && { opacity: 0.45 }]}
                    >
                      {hoverBarIdx === idx && (
                        <View style={[styles.barTip, { backgroundColor: colors.tooltipBg }]}>
                          <Text style={[styles.chartTipVal, { color: colors.tooltipText }]}>
                            {bar.value}
                          </Text>
                        </View>
                      )}
                      <Text style={[styles.barVal, styles.tabular, { color: colors.muted }]}>
                        {bar.value}
                      </Text>
                      <View style={styles.barTrack}>
                        <Animated.View
                          style={[
                            styles.barFill,
                            {
                              height: `${Math.round(bar.ratio * 100)}%`,
                              backgroundColor: highlighted ? colors.ink : colors.barDefault,
                              transform: [{ scaleY: barAnim }],
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          styles.barLabel,
                          {
                            color: highlighted ? colors.ink : colors.muted,
                            fontWeight: highlighted ? '700' : '500',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {bar.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Flush Table Card */}
          <View
            style={[
              styles.tableCard,
              { backgroundColor: colors.card, borderColor: colors.line },
            ]}
          >
            <View style={styles.tableHead}>
              <Text style={[styles.chartTitle, { color: colors.ink }]}>{t('requests.title')}</Text>
            </View>
            {filteredRequests.slice(0, 6).map((req) => {
              const pct =
                req.status === 'completed'
                  ? 1
                  : req.status === 'in_progress'
                    ? 0.65
                    : req.status === 'accepted'
                      ? 0.35
                      : 0.15;
              return (
                <Pressable
                  key={req.id}
                  style={({ hovered }: { hovered?: boolean }) => [
                    styles.tableRow,
                    { borderTopColor: colors.line },
                    hovered && { backgroundColor: colors.card2 },
                  ]}
                >
                  <Text style={[styles.tableCellMain, { color: colors.ink }]} numberOfLines={1}>
                    {req.title}
                  </Text>
                  <Text style={[styles.tableCellSub, { color: colors.muted }]} numberOfLines={1}>
                    {req.providerName}
                  </Text>
                  <Text style={[styles.tableCellSub, { color: colors.muted }]} numberOfLines={1}>
                    {getDistrictLabel(req.district, lang)}
                  </Text>
                  <View style={[styles.meterTrack, { backgroundColor: colors.well }]}>
                    <View
                      style={[
                        styles.meterFill,
                        { width: `${Math.round(pct * 100)}%`, backgroundColor: colors.ink },
                      ]}
                    />
                  </View>
                  <Text style={[styles.tableStatus, { color: colors.ink }]}>
                    {t(`requests.status.${req.status}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 36 },
  scrollDesktop: { paddingHorizontal: 28, paddingTop: 10, paddingBottom: 56 },
  inner: { gap: 16 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 6,
  },
  h1Wrap: { alignSelf: 'flex-start', position: 'relative' },
  title: { fontSize: 34, fontWeight: '600', letterSpacing: -0.9, lineHeight: 38 },
  h1Mark: {
    height: 5,
    borderRadius: 3,
    marginTop: 2,
    opacity: 0.45,
  },
  subtitle: { fontSize: 13.5, fontWeight: '500' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exportBtn: {
    height: 42,
    borderRadius: 9999,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  exportBtnText: { fontSize: 13.5, fontWeight: '600' },
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  segWrap: {
    position: 'relative',
    height: 36,
    padding: 3,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  segThumb: {
    position: 'absolute',
    top: 3,
    height: 28,
    borderRadius: 9999,
    borderWidth: 1,
  },
  segBtn: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  segText: { fontSize: 12.5, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  kpiCard: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    minHeight: 124,
    justifyContent: 'space-between',
  },
  kpiTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kpiLabel: { fontSize: 12.5, fontWeight: '600' },
  deltaPill: { borderRadius: 9999, paddingHorizontal: 8, paddingVertical: 2 },
  deltaText: { fontSize: 11, fontWeight: '700' },
  kpiValue: { fontSize: 22, fontWeight: '600', letterSpacing: -0.3, marginTop: 8 },
  kpiSub: { fontSize: 12, fontWeight: '600', marginTop: 8 },
  tabular: { fontVariant: ['tabular-nums'] },
  analyticsRow: { flexDirection: 'row', gap: 16 },
  analyticsCol: { gap: 16 },
  chartCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    gap: 14,
  },
  chartHeader: { gap: 2 },
  chartTitle: { fontSize: 16, fontWeight: '700' },
  chartSub: { fontSize: 12.5, fontWeight: '500' },
  svgWrap: { width: '100%', position: 'relative', paddingTop: 4 },
  chartTip: {
    position: 'absolute',
    top: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chartTipVal: { fontSize: 13, fontWeight: '700' },
  chartTipSub: { fontSize: 11, opacity: 0.8 },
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
    height: 205,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingTop: 14,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    position: 'relative',
  },
  barTip: {
    position: 'absolute',
    top: -4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    zIndex: 2,
  },
  barVal: { fontSize: 11.5, fontWeight: '600' },
  barTrack: {
    flex: 1,
    width: '100%',
    maxWidth: 46,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: '64%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  barLabel: { fontSize: 11 },
  tableCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  tableHead: { paddingHorizontal: 20, paddingVertical: 16 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    minHeight: 44,
    borderTopWidth: 1,
    gap: 12,
  },
  tableCellMain: { flex: 2, fontSize: 13.5, fontWeight: '600' },
  tableCellSub: { flex: 1.2, fontSize: 12.5 },
  meterTrack: {
    width: 80,
    height: 6,
    borderRadius: 6,
    overflow: 'hidden',
  },
  meterFill: { height: '100%', borderRadius: 6 },
  tableStatus: { width: 90, fontSize: 12, fontWeight: '600', textAlign: 'right' },
});
