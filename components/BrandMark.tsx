import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeMode } from '@/lib/theme';

interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 34 }: BrandMarkProps) {
  const { colors } = useThemeMode();
  const radius = Math.round(size * 0.32);

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: colors.accent,
        },
      ]}
    >
      <Ionicons name="construct" size={Math.round(size * 0.48)} color={colors.accentInk} />
      <View
        style={[
          styles.dot,
          {
            backgroundColor: colors.up,
            borderColor: colors.bg,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 10,
    height: 10,
    borderRadius: 9999,
    borderWidth: 2,
  },
});

