import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '@/lib/i18n';
import { useThemeMode } from '@/lib/theme';
import type { LanguageCode } from '@/lib/types';

const LANGS: { code: LanguageCode; label: string }[] = [
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

export function LanguageSwitcher() {
  const { lang, setLang } = useI18n();
  const { colors } = useThemeMode();

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: colors.segBg, borderColor: colors.line },
      ]}
      accessibilityRole="tablist"
    >
      {LANGS.map((item) => {
        const active = lang === item.code;
        return (
          <Pressable
            key={item.code}
            onPress={() => setLang(item.code)}
            style={[
              styles.pill,
              active && { backgroundColor: colors.accent },
            ]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[
                styles.label,
                { color: active ? colors.accentInk : colors.muted },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderRadius: 9999,
    padding: 3,
    borderWidth: 1,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
  },
});
