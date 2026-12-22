import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { LanguageCode } from '@/lib/types';

const LANG_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: 'uz', label: 'O‘zbekcha' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

export default function ProfileScreen() {
  const { lang, setLang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const { session, isSupabaseLive, signIn, signUp, signOut } = useAppData();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const handleAuth = async () => {
    setAuthError('');
    const err =
      mode === 'signin'
        ? await signIn(email.trim(), password)
        : await signUp(email.trim(), password, fullName.trim());
    if (err) setAuthError(err);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 28, paddingTop: 10 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer narrow style={styles.inner}>
          <Text style={[styles.title, { color: colors.ink }]}>{t('profile.title')}</Text>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('profile.language')}</Text>
            <View style={styles.langList}>
              {LANG_OPTIONS.map((item) => {
                const active = lang === item.code;
                return (
                  <Pressable
                    key={item.code}
                    onPress={() => setLang(item.code)}
                    style={[
                      styles.langBtn,
                      {
                        backgroundColor: active ? colors.accent : colors.raised,
                        borderColor: active ? colors.accent : colors.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langText,
                        { color: active ? colors.accentInk : colors.ink },
                      ]}
                    >
                      {item.label}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={18} color={colors.accentInk} />}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('profile.platformStatus')}</Text>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: isSupabaseLive ? colors.up : colors.warn },
                ]}
              />
              <Text style={[styles.statusText, { color: colors.ink }]}>
                {isSupabaseLive ? t('common.supabaseConnected') : t('common.demoMode')}
              </Text>
            </View>
            <Text style={[styles.notice, { color: colors.muted }]}>{t('profile.authNotice')}</Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('profile.account')}</Text>
            {!session.isDemo ? (
              <View style={styles.signedWrap}>
                <Text style={[styles.signedLabel, { color: colors.muted }]}>{t('profile.signedInAs')}</Text>
                <Text style={[styles.signedName, { color: colors.ink }]}>{session.fullName}</Text>
                <Text style={[styles.signedEmail, { color: colors.muted }]}>{session.email}</Text>
                <Pressable
                  onPress={signOut}
                  style={[styles.signOutBtn, { backgroundColor: colors.downSoft }]}
                >
                  <Text style={[styles.signOutText, { color: colors.down }]}>{t('profile.signOut')}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.authForm}>
                <View style={styles.modeTabs}>
                  <Pressable
                    onPress={() => setMode('signin')}
                    style={[
                      styles.modeTab,
                      {
                        backgroundColor: mode === 'signin' ? colors.accent : colors.raised,
                        borderColor: mode === 'signin' ? colors.accent : colors.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeText,
                        { color: mode === 'signin' ? colors.accentInk : colors.muted },
                      ]}
                    >
                      {t('profile.signIn')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setMode('signup')}
                    style={[
                      styles.modeTab,
                      {
                        backgroundColor: mode === 'signup' ? colors.accent : colors.raised,
                        borderColor: mode === 'signup' ? colors.accent : colors.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modeText,
                        { color: mode === 'signup' ? colors.accentInk : colors.muted },
                      ]}
                    >
                      {t('profile.signUp')}
                    </Text>
                  </Pressable>
                </View>

                {mode === 'signup' && (
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder={t('profile.fullName')}
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.input,
                      { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                    ]}
                  />
                )}
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('profile.email')}
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={[
                    styles.input,
                    { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                  ]}
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t('profile.password')}
                  placeholderTextColor={colors.muted}
                  secureTextEntry
                  style={[
                    styles.input,
                    { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                  ]}
                />

                {Boolean(authError) && (
                  <Text style={[styles.errorText, { color: colors.down }]}>{authError}</Text>
                )}

                <Pressable
                  onPress={handleAuth}
                  style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                    {mode === 'signin' ? t('profile.signIn') : t('profile.signUp')}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  inner: { gap: 16 },
  title: { fontSize: 30, fontWeight: '600', letterSpacing: -0.6 },
  card: { borderRadius: 24, padding: 20, borderWidth: 1, gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  langList: { gap: 8 },
  langBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  langText: { fontSize: 14.5, fontWeight: '600' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  statusText: { fontSize: 14, fontWeight: '600' },
  notice: { fontSize: 13, lineHeight: 19 },
  signedWrap: { gap: 6 },
  signedLabel: { fontSize: 12 },
  signedName: { fontSize: 17, fontWeight: '700' },
  signedEmail: { fontSize: 13.5 },
  signOutBtn: { marginTop: 8, paddingVertical: 11, borderRadius: 9999, alignItems: 'center' },
  signOutText: { fontWeight: '700', fontSize: 14 },
  authForm: { gap: 10 },
  modeTabs: { flexDirection: 'row', gap: 8 },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9999,
    alignItems: 'center',
    borderWidth: 1,
  },
  modeText: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  errorText: { fontSize: 13 },
  primaryBtn: { borderRadius: 9999, paddingVertical: 13, alignItems: 'center' },
  primaryBtnText: { fontSize: 14.5, fontWeight: '700' },
});
