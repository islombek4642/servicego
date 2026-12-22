import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { THEME } from '@/constants/theme';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { useAppData } from '@/lib/store';
import type { LanguageCode } from '@/lib/types';

const LANG_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: 'uz', label: 'O‘zbekcha' },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
];

export default function ProfileScreen() {
  const { lang, setLang, t } = useI18n();
  const { isDesktop } = useResponsive();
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
    <SafeAreaView style={styles.safe} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 24, paddingTop: 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer narrow style={styles.inner}>
          <Text style={styles.title}>{t('profile.title')}</Text>

          {/* Language Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('profile.language')}</Text>
            <View style={styles.langList}>
              {LANG_OPTIONS.map((item) => {
                const active = lang === item.code;
                return (
                  <Pressable
                    key={item.code}
                    onPress={() => setLang(item.code)}
                    style={[styles.langBtn, active && styles.langBtnActive]}
                  >
                    <Text style={[styles.langText, active && styles.langTextActive]}>
                      {item.label}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={18} color={THEME.primary} />}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Platform Status */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('profile.platformStatus')}</Text>
            <View style={styles.statusRow}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: isSupabaseLive ? THEME.success : THEME.warning },
                ]}
              />
              <Text style={styles.statusText}>
                {isSupabaseLive ? t('common.supabaseConnected') : t('common.demoMode')}
              </Text>
            </View>
            <Text style={styles.notice}>{t('profile.authNotice')}</Text>
          </View>

          {/* Account Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('profile.account')}</Text>
            {!session.isDemo ? (
              <View style={styles.signedWrap}>
                <Text style={styles.signedLabel}>{t('profile.signedInAs')}</Text>
                <Text style={styles.signedName}>{session.fullName}</Text>
                <Text style={styles.signedEmail}>{session.email}</Text>
                <Pressable onPress={signOut} style={styles.signOutBtn}>
                  <Text style={styles.signOutText}>{t('profile.signOut')}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.authForm}>
                <View style={styles.modeTabs}>
                  <Pressable
                    onPress={() => setMode('signin')}
                    style={[styles.modeTab, mode === 'signin' && styles.modeTabActive]}
                  >
                    <Text style={[styles.modeText, mode === 'signin' && styles.modeTextActive]}>
                      {t('profile.signIn')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setMode('signup')}
                    style={[styles.modeTab, mode === 'signup' && styles.modeTabActive]}
                  >
                    <Text style={[styles.modeText, mode === 'signup' && styles.modeTextActive]}>
                      {t('profile.signUp')}
                    </Text>
                  </Pressable>
                </View>

                {mode === 'signup' && (
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder={t('profile.fullName')}
                    placeholderTextColor={THEME.textMuted}
                    style={styles.input}
                  />
                )}
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('profile.email')}
                  placeholderTextColor={THEME.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={styles.input}
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder={t('profile.password')}
                  placeholderTextColor={THEME.textMuted}
                  secureTextEntry
                  style={styles.input}
                />

                {Boolean(authError) && <Text style={styles.errorText}>{authError}</Text>}

                <Pressable onPress={handleAuth} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>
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
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 },
  inner: { gap: 14 },
  title: { fontSize: 22, fontWeight: '800', color: THEME.text },
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 12,
  },
  cardTitle: { fontSize: 15.5, fontWeight: '700', color: THEME.text },
  langList: { gap: 8 },
  langBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  langBtnActive: {
    borderColor: THEME.primary,
    backgroundColor: THEME.primarySoft,
  },
  langText: { fontSize: 14.5, fontWeight: '600', color: THEME.text },
  langTextActive: { color: THEME.primary },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  statusText: { fontSize: 14, fontWeight: '600', color: THEME.text },
  notice: { fontSize: 13, color: THEME.textSecondary, lineHeight: 19 },
  signedWrap: { gap: 6 },
  signedLabel: { fontSize: 12, color: THEME.textMuted },
  signedName: { fontSize: 17, fontWeight: '700', color: THEME.text },
  signedEmail: { fontSize: 13.5, color: THEME.textSecondary },
  signOutBtn: {
    marginTop: 8,
    backgroundColor: THEME.dangerSoft,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  signOutText: { color: THEME.danger, fontWeight: '700', fontSize: 14 },
  authForm: { gap: 10 },
  modeTabs: { flexDirection: 'row', gap: 8 },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  modeTabActive: { backgroundColor: THEME.text, borderColor: THEME.text },
  modeText: { fontSize: 13, fontWeight: '600', color: THEME.textSecondary },
  modeTextActive: { color: '#FFFFFF' },
  input: {
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    color: THEME.text,
  },
  errorText: { fontSize: 13, color: THEME.danger },
  primaryBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' },
});

