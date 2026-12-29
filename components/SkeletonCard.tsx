import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useThemeMode } from '@/lib/theme';

interface SkeletonCardProps {
  compact?: boolean;
}

export function SkeletonCard({ compact }: SkeletonCardProps) {
  const { colors } = useThemeMode();
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.9, duration: 750, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  if (compact) {
    return (
      <View style={[styles.compactCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
        <Animated.View style={[styles.compactBody, { opacity: pulse }]}>
          <View style={[styles.compactAvatar, { backgroundColor: colors.well }]} />
          <View style={[styles.compactLineLg, { backgroundColor: colors.well }]} />
          <View style={[styles.compactLineSm, { backgroundColor: colors.well }]} />
          <View style={[styles.compactLineXs, { backgroundColor: colors.well }]} />
        </Animated.View>
        <Animated.View
          style={[styles.compactBtn, { backgroundColor: colors.well, opacity: pulse }]}
        />
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <Animated.View style={[styles.row, { opacity: pulse }]}>
        <View style={[styles.avatar, { backgroundColor: colors.well }]} />
        <View style={styles.lines}>
          <View style={[styles.lineLg, { backgroundColor: colors.well }]} />
          <View style={[styles.lineSm, { backgroundColor: colors.well }]} />
          <View style={[styles.lineXs, { backgroundColor: colors.well }]} />
        </View>
      </Animated.View>
      <Animated.View style={[styles.bioLine, { backgroundColor: colors.well, opacity: pulse }]} />
      <Animated.View style={[styles.footerRow, { opacity: pulse }]}>
        <View style={[styles.priceBlock, { backgroundColor: colors.well }]} />
        <View style={[styles.btnBlock, { backgroundColor: colors.well }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 9999,
  },
  lines: {
    flex: 1,
    gap: 6,
  },
  lineLg: { height: 14, width: '62%', borderRadius: 7 },
  lineSm: { height: 11, width: '48%', borderRadius: 6 },
  lineXs: { height: 10, width: '34%', borderRadius: 5 },
  bioLine: { height: 12, width: '92%', borderRadius: 6 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  priceBlock: { height: 18, width: 110, borderRadius: 8 },
  btnBlock: { height: 34, width: 96, borderRadius: 9999 },
  compactCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    gap: 10,
    justifyContent: 'space-between',
  },
  compactBody: {
    alignItems: 'center',
    gap: 6,
  },
  compactAvatar: {
    width: 54,
    height: 54,
    borderRadius: 9999,
    marginBottom: 2,
  },
  compactLineLg: { height: 13, width: '74%', borderRadius: 6 },
  compactLineSm: { height: 10, width: '60%', borderRadius: 5 },
  compactLineXs: { height: 10, width: '48%', borderRadius: 5 },
  compactBtn: {
    height: 34,
    width: '100%',
    borderRadius: 9999,
  },
});
