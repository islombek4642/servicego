import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { THEME } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import type { LanguageCode } from '@/lib/types';

const LANGS: { code: LanguageCode; label: string }[] = [
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

export function LanguageSwitcher() {
  const { lang, setLang } = useI18n();

  return (
    <View style={styles.wrap} accessibilityRole="tablist">
      {LANGS.map((item) => {
        const active = lang === item.code;
        return (
          <Pressable
            key={item.code}
            onPress={() => setLang(item.code)}
            style={[styles.pill, active && styles.pillActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    backgroundColor: THEME.surfaceMuted,
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillActive: {
    backgroundColor: THEME.surface,
    shadowColor: THEME.shadowColor,
    shadowOpacity: 0.06,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textMuted,
  },
  labelActive: {
    color: THEME.text,
  },
});

