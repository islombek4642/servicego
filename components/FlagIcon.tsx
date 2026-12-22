import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import type { LanguageCode } from '@/lib/types';

const FLAG_URLS: Record<LanguageCode, string> = {
  uz: 'https://flagcdn.com/w40/uz.png',
  ru: 'https://flagcdn.com/w40/ru.png',
  en: 'https://flagcdn.com/w40/gb.png',
};

export function FlagIcon({ code, size = 18 }: { code: LanguageCode; size?: number }) {
  const height = Math.round(size * 0.72);

  return (
    <View style={[styles.wrap, { width: size, height }]}>
      <Image
        source={{ uri: FLAG_URLS[code] }}
        style={{ width: size, height }}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 3,
    overflow: 'hidden',
  },
});
