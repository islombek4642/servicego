import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { CATEGORIES, getCategoryLabel } from '@/lib/mockData';
import { useThemeMode } from '@/lib/theme';
import type { Provider, ServiceRequest } from '@/lib/types';

interface AdminChartsProps {
  providers: Provider[];
  requests: ServiceRequest[];
  isDesktop: boolean;
}

const WEEK_DAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];

export function AdminCharts({ providers, requests, isDesktop }: AdminChartsProps) {
  const { t } = useI18n();
  const { colors } = useThemeMode();

  const animProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    animProgress.setValue(0);
    Animated.timing(animProgress, {
      toValue: 1,
      duration: 620,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
  }, [animProgress, providers.length, requests.length]);

  const weeklyCounts = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0, 0];
    for (const r of requests) {
      const d = new Date(r.createdAt);
      if (!Number.isNaN(d.getTime())) {
        const idx = (d.getDay() + 6) % 7;
        counts[idx] += 1;
      }
    }
    return counts;
  }, [requests]);

  const maxWeekly = Math.max(1, ...weeklyCounts);

  const categoryStats = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of CATEGORIES) map[c.key] = 0;
    for (const p of providers) {
      const key = CATEGORIES.some((c) => c.key === p.category) ? p.category : 'other';
      map[key] = (map[key] ?? 0) + 1;
    }
    return Object.entries(map)
      .map(([key, count]) => ({ key, label: getCategoryLabel(key, t), count }))
      .sort((a, b) => b.count - a.count);
  }, [providers, t]);

  const maxCat = Math.max(1, ...categoryStats.map((c) => c.count));

  const statusStats = useMemo(() => {
    const statuses = ['pending', 'accepted', 'in_progress', 'completed', 'cancelled'] as const;
    return statuses.map((s) => ({
      key: s,
      label: t(`requests.status.${s}`),
      count: requests.filter((r) => r.status === s).length,
      color:
        s === 'completed'
          ? colors.up
          : s === 'cancelled'
            ? colors.down
            : s === 'in_progress'
              ? colors.accent
              : s === 'accepted'
                ? colors.warn
                : colors.muted,
    }));
  }, [colors.accent, colors.down, colors.muted, colors.up, colors.warn, requests, t]);

  const totalOrders = Math.max(1, requests.length);

  return (
    <View style={styles.container}>
      <View style={isDesktop ? styles.rowDesktop : styles.colMobile}>
        {/* Weekly Activity Bar Chart */}
        <View style={[styles.card, isDesktop && { flex: 1 }, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('admin.weeklyChart')}</Text>
          <View style={styles.barsWrap}>
            {weeklyCounts.map((count, idx) => {
              const targetPct = Math.max(8, Math.round((count / maxWeekly) * 100));
              const barHeight = animProgress.interpolate({
                inputRange: [0, 1],
                outputRange: [4, Math.round((targetPct / 100) * 110)],
              });
              const isPeak = count === maxWeekly && count > 0;
              return (
                <View key={WEEK_DAYS[idx]} style={styles.barCol}>
                  <Text style={[styles.barValue, { color: colors.muted }]}>{count}</Text>
                  <View style={[styles.barTrack, { backgroundColor: colors.well }]}>
                    <Animated.View
                      style={[
                        styles.barFill,
                        {
                          height: barHeight,
                          backgroundColor: isPeak ? colors.accent : colors.barDefault,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, { color: colors.muted }]}>{WEEK_DAYS[idx]}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Category Distribution Horizontal Bars */}
        <View style={[styles.card, isDesktop && { flex: 1 }, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('admin.categoryChart')}</Text>
          <View style={styles.hBarsWrap}>
            {categoryStats.slice(0, 6).map((cat, idx) => {
              const pct = Math.max(6, Math.round((cat.count / maxCat) * 100));
              const barWidth = animProgress.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', `${pct}%`],
              });
              return (
                <View key={cat.key} style={styles.hBarRow}>
                  <View style={styles.hBarTop}>
                    <Text style={[styles.hBarLabel, { color: colors.ink }]} numberOfLines={1}>
                      {cat.label}
                    </Text>
                    <Text style={[styles.hBarCount, { color: colors.muted }]}>{cat.count}</Text>
                  </View>
                  <View style={[styles.hBarTrack, { backgroundColor: colors.well }]}>
                    <Animated.View
                      style={[
                        styles.hBarFill,
                        {
                          width: barWidth,
                          backgroundColor: idx === 0 ? colors.accent : colors.barDefault,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {/* Order Status Segmented Breakdown */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('admin.statusChart')}</Text>
        <View style={[styles.segTrack, { backgroundColor: colors.well }]}>
          {statusStats.map((st) => {
            if (st.count === 0) return null;
            const widthPct = `${Math.max(4, Math.round((st.count / totalOrders) * 100))}%` as const;
            return (
              <View
                key={st.key}
                style={{ width: widthPct, height: '100%', backgroundColor: st.color }}
              />
            );
          })}
        </View>
        <View style={styles.legendRow}>
          {statusStats.map((st) => (
            <View key={st.key} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: st.color }]} />
              <Text style={[styles.legendText, { color: colors.muted }]}>
                {st.label}: <Text style={{ color: colors.ink, fontWeight: '700' }}>{st.count}</Text>
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  rowDesktop: { flexDirection: 'row', gap: 12 },
  colMobile: { gap: 12 },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 12 },
  cardTitle: { fontSize: 15.5, fontWeight: '700' },
  barsWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 154,
    paddingTop: 10,
    gap: 6,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  barValue: { fontSize: 11, fontWeight: '700' },
  barTrack: {
    width: '68%',
    maxWidth: 28,
    height: 110,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barLabel: { fontSize: 11.5, fontWeight: '600' },
  hBarsWrap: { gap: 9 },
  hBarRow: { gap: 4 },
  hBarTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hBarLabel: { fontSize: 12.5, fontWeight: '600', flex: 1 },
  hBarCount: { fontSize: 12, fontWeight: '700' },
  hBarTrack: { height: 8, borderRadius: 9999, overflow: 'hidden' },
  hBarFill: { height: '100%', borderRadius: 9999 },
  segTrack: {
    height: 12,
    borderRadius: 9999,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 9, height: 9, borderRadius: 9999 },
  legendText: { fontSize: 12.5 },
});

