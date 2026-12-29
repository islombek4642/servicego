import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeMode } from '@/lib/theme';

interface PaginationBarProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}

export function PaginationBar({
  page,
  pageSize,
  totalItems,
  onPageChange,
}: PaginationBarProps) {
  const { colors } = useThemeMode();
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <View style={[styles.wrap, { borderTopColor: colors.line }]}>
      <Text style={[styles.rangeText, { color: colors.muted }]}>
        {start}–{end} / {totalItems}
      </Text>

      <View style={styles.controls}>
        <Pressable
          disabled={page <= 1}
          onPress={() => onPageChange(Math.max(1, page - 1))}
          style={[
            styles.btn,
            { backgroundColor: colors.well },
            page <= 1 && { opacity: 0.4 },
          ]}
        >
          <Ionicons name="chevron-back" size={16} color={colors.ink} />
        </Pressable>

        <View style={[styles.pagePill, { backgroundColor: colors.accent }]}>
          <Text style={[styles.pageText, { color: colors.accentInk }]}>
            {page} / {totalPages}
          </Text>
        </View>

        <Pressable
          disabled={page >= totalPages}
          onPress={() => onPageChange(Math.min(totalPages, page + 1))}
          style={[
            styles.btn,
            { backgroundColor: colors.well },
            page >= totalPages && { opacity: 0.4 },
          ]}
        >
          <Ionicons name="chevron-forward" size={16} color={colors.ink} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rangeText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pagePill: {
    borderRadius: 9999,
    paddingHorizontal: 12,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});

