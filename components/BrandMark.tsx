import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

const BRAND_LOGO = require('@/assets/images/brand-logo.png');

interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 34 }: BrandMarkProps) {
  const radius = Math.round(size * 0.26);

  return (
    <View style={[styles.wrap, { width: size, height: size, borderRadius: radius }]}>
      <Image
        source={BRAND_LOGO}
        style={{ width: size, height: size, borderRadius: radius }}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
  },
});
