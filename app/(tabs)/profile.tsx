import React, { useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FlagIcon } from '@/components/FlagIcon';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { pickAndUploadImage } from '@/lib/media';
import { useAppData } from '@/lib/store';
import { ACCENT_PRESETS, type AccentPreset, useThemeMode } from '@/lib/theme';
import type { LanguageCode } from '@/lib/types';

const LANG_OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: 'uz', label: 'O‘z' },
  { code: 'ru', label: 'Ру' },
  { code: 'en', label: 'En' },
];

const ACCENT_OPTIONS: { key: AccentPreset; labelKey: string }[] = [
  { key: 'cobalt', labelKey: 'brand.accentCobalt' },
  { key: 'amber', labelKey: 'brand.accentAmber' },
  { key: 'mono', labelKey: 'brand.accentMono' },
];

export default function ProfileScreen() {
  const { lang, setLang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { mode: themeMode, accentPreset, colors, toggleTheme, setAccentPreset } = useThemeMode();
  const router = useRouter();
  const { session, providers, myProviderId, isSupabaseLive, signIn, signUp, signOut, updateProfileAvatar, updateProfile } = useAppData();
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const handleUploadAvatar = async () => {
    setUploadingAvatar(true);
    try {
      const url = await pickAndUploadImage('avatars');
      if (url) await updateProfileAvatar(url);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const openEditProfile = () => {
    setEditName(session.fullName);
    setEditProfileOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) return;
    setSavingProfile(true);
    try {
      await updateProfile({ fullName: editName.trim() });
      setEditProfileOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };
  const myPro = providers.find((p) => p.id === myProviderId);

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim() || (mode === 'signup' && !fullName.trim())) {
      setAuthError(t('booking.submitError'));
      return;
    }
    if (mode === 'signup' && !acceptedTerms) {
      setAuthError(t('legal.mustAgree'));
      return;
    }
    setAuthError('');
    setAuthLoading(true);
    try {
      const err =
        mode === 'signin'
          ? await signIn(email.trim(), password)
          : await signUp(email.trim(), password, fullName.trim());
      if (err) setAuthError(err);
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 28, paddingTop: 10 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer narrow style={styles.inner}>
          <Text style={[styles.title, { color: colors.ink }]}>{t('profile.title')}</Text>

          {/* Account Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.line },
              Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
            ]}
          >
            {!session.isDemo ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Pressable onPress={openEditProfile}>
                  {session.avatarUrl ? (
                    <Image
                      source={{ uri: session.avatarUrl }}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 9999,
                        backgroundColor: colors.well,
                      }}
                    />
                  ) : (
                    <View
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 9999,
                        backgroundColor: colors.accent,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.accentInk }}>
                        {session.fullName
                          .split(' ')
                          .slice(0, 2)
                          .map((p) => p[0])
                          .join('')
                          .toUpperCase()}
                      </Text>
                    </View>
                  )}
                </Pressable>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.signedName, { color: colors.ink }]} numberOfLines={1}>
                    {session.fullName}
                  </Text>
                  <Text style={[styles.signedEmail, { color: colors.muted }]} numberOfLines={1}>
                    {session.email}
                  </Text>
                </View>
                <Pressable
                  onPress={openEditProfile}
                  style={[
                    styles.compactPill,
                    { backgroundColor: colors.raised, borderColor: colors.line },
                  ]}
                >
                  <Ionicons name="create-outline" size={15} color={colors.ink} />
                  <Text style={[styles.compactPillText, { color: colors.ink }]}>
                    {t('common.edit')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.authForm}>
                <View style={styles.accountTop}>
                  <Text style={[styles.cardTitle, { color: colors.ink }]}>{t('profile.account')}</Text>
                  {!isSupabaseLive && (
                    <View style={styles.statusRow}>
                      <View style={[styles.dot, { backgroundColor: colors.warn }]} />
                      <Text style={[styles.statusText, { color: colors.muted }]}>
                        {t('common.demoMode')}
                      </Text>
                    </View>
                  )}
                </View>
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
                    nativeID="profile-fullname"
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder={t('profile.fullName')}
                    placeholderTextColor={colors.muted}
                    returnKeyType="done"
                    onSubmitEditing={handleAuth}
                    style={[
                      styles.input,
                      { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                    ]}
                  />
                )}
                <TextInput
                  nativeID="profile-email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('profile.email')}
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={handleAuth}
                  style={[
                    styles.input,
                    { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                  ]}
                />
                <View
                  style={[
                    styles.passwordWrap,
                    { backgroundColor: colors.raised, borderColor: colors.line },
                  ]}
                >
                  <TextInput
                    nativeID="profile-password"
                    value={password}
                    onChangeText={setPassword}
                    placeholder={t('profile.password')}
                    placeholderTextColor={colors.muted}
                    secureTextEntry={!showPassword}
                    returnKeyType="done"
                    onSubmitEditing={handleAuth}
                    style={[styles.passwordInput, { color: colors.ink }]}
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    style={styles.eyeBtn}
                    accessibilityLabel="Toggle password visibility"
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={colors.muted}
                    />
                  </Pressable>
                </View>

                {mode === 'signup' && (
                  <View style={{ gap: 6, marginTop: 2 }}>
                    <Pressable
                      onPress={() => setAcceptedTerms((prev) => !prev)}
                      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
                    >
                      <Ionicons
                        name={acceptedTerms ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={acceptedTerms ? colors.accent : colors.muted}
                        style={{ marginTop: 1 }}
                      />
                      <Text style={{ flex: 1, fontSize: 12.5, color: colors.muted, lineHeight: 18 }}>
                        {t('legal.agreeNote')}
                      </Text>
                    </Pressable>
                    <View style={{ flexDirection: 'row', gap: 12, paddingLeft: 30 }}>
                      <Pressable onPress={() => router.push('/legal/terms' as Href)}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.accent }}>
                          {t('legal.terms')}
                        </Text>
                      </Pressable>
                      <Pressable onPress={() => router.push('/legal/privacy' as Href)}>
                        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.accent }}>
                          {t('legal.privacy')}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                )}

                {Boolean(authError) && (
                  <Text style={[styles.errorText, { color: colors.down }]}>{authError}</Text>
                )}

                <Pressable
                  onPress={handleAuth}
                  disabled={authLoading}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: colors.accent },
                    authLoading && { opacity: 0.7 },
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
                    {authLoading
                      ? t('common.loading')
                      : mode === 'signin'
                        ? t('profile.signIn')
                        : t('profile.signUp')}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Become a Pro / Pro Hub Card */}
          <Pressable
            onPress={() => router.push('/become-pro')}
            style={[
              styles.card,
              {
                backgroundColor: colors.accent,
                borderColor: colors.accent,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
              Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
            ]}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.accentInk }}>
                {myPro ? myPro.fullName : t('tabs.provider')}
              </Text>
              <Text style={{ fontSize: 13, color: colors.accentInk, opacity: 0.85 }}>
                {myPro
                  ? `★ ${myPro.ratingAvg.toFixed(1)} · ${myPro.isAvailable ? t('common.available') : t('common.busy')}`
                  : t('providerHub.subtitle')}
              </Text>
            </View>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 9999,
                backgroundColor: colors.accentInk,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Ionicons name="arrow-forward" size={18} color={colors.accent} />
            </View>
          </Pressable>

          {/* Compact Preferences Card (Theme + Language on single compact rows) */}
          <View
            style={[
              styles.card,
              styles.prefCard,
              { backgroundColor: colors.card, borderColor: colors.line },
              Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
            ]}
          >
            <View style={styles.prefRow}>
              <Text style={[styles.prefLabel, { color: colors.ink }]}>{t('profile.themeMode')}</Text>
              <Pressable
                onPress={(e) =>
                  toggleTheme({
                    x: e.nativeEvent.pageX,
                    y: e.nativeEvent.pageY,
                  })
                }
                style={[
                  styles.compactPill,
                  { backgroundColor: colors.raised, borderColor: colors.line },
                ]}
              >
                <Ionicons
                  name={themeMode === 'dark' ? 'moon-outline' : 'sunny-outline'}
                  size={15}
                  color={colors.ink}
                />
                <Text style={[styles.compactPillText, { color: colors.ink }]}>
                  {themeMode === 'dark' ? t('profile.darkMode') : t('profile.lightMode')}
                </Text>
              </Pressable>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.line }]} />

            <View style={styles.prefRow}>
              <Text style={[styles.prefLabel, { color: colors.ink }]}>{t('profile.language')}</Text>
              <View
                style={[
                  styles.langRow,
                  { backgroundColor: colors.segBg, borderColor: colors.line },
                ]}
              >
                {LANG_OPTIONS.map((item) => {
                  const active = lang === item.code;
                  return (
                    <Pressable
                      key={item.code}
                      onPress={() => setLang(item.code)}
                      style={[
                        styles.langChip,
                        active && { backgroundColor: colors.accent },
                      ]}
                    >
                      <FlagIcon code={item.code} size={16} />
                      <Text
                        style={[
                          styles.langChipText,
                          { color: active ? colors.accentInk : colors.muted },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: colors.line }]} />

            <View style={styles.prefRow}>
              <Text style={[styles.prefLabel, { color: colors.ink }]}>
                {t('brand.accentLabel')}
              </Text>
              <View
                style={[
                  styles.langRow,
                  { backgroundColor: colors.segBg, borderColor: colors.line },
                ]}
              >
                {ACCENT_OPTIONS.map((item) => {
                  const active = accentPreset === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setAccentPreset(item.key)}
                      style={[
                        styles.langChip,
                        active && { backgroundColor: colors.accent },
                      ]}
                    >
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 9999,
                          backgroundColor: ACCENT_PRESETS[item.key].swatch,
                          borderWidth: active ? 1.5 : 0,
                          borderColor: colors.accentInk,
                        }}
                      />
                      <Text
                        style={[
                          styles.langChipText,
                          { color: active ? colors.accentInk : colors.muted },
                        ]}
                      >
                        {t(item.labelKey)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {!session.isDemo && session.role === 'admin' && (
            <Pressable
              onPress={() => router.push('/admin' as Href)}
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.line,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <Ionicons name="shield-checkmark-outline" size={20} color={colors.ink} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>
                    {t('admin.title')}
                  </Text>
                  <Text style={{ fontSize: 12.5, color: colors.muted }}>{t('admin.subtitle')}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          )}

          <View
            style={[
              styles.card,
              styles.prefCard,
              { backgroundColor: colors.card, borderColor: colors.line },
            ]}
          >
            <Pressable
              onPress={() => router.push('/legal/privacy' as Href)}
              style={styles.prefRow}
            >
              <Text style={[styles.prefLabel, { color: colors.ink }]}>{t('legal.privacy')}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
            <View style={[styles.divider, { backgroundColor: colors.line }]} />
            <Pressable
              onPress={() => router.push('/legal/terms' as Href)}
              style={styles.prefRow}
            >
              <Text style={[styles.prefLabel, { color: colors.ink }]}>{t('legal.terms')}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          </View>

          {!session.isDemo && (
            <Pressable
              onPress={() => setConfirmSignOut(true)}
              style={[
                styles.signOutBtn,
                {
                  backgroundColor: colors.downSoft,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 8,
                  marginTop: 4,
                  paddingVertical: 14,
                },
              ]}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.down} />
              <Text style={[styles.signOutText, { color: colors.down }]}>{t('profile.signOut')}</Text>
            </Pressable>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <Modal
        visible={editProfileOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEditProfileOpen(false)}
      >
        <Pressable style={styles.confirmBackdrop} onPress={() => setEditProfileOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.confirmCard,
              { backgroundColor: colors.card, borderColor: colors.line },
            ]}
          >
            <Text style={[styles.confirmTitle, { color: colors.ink }]}>
              {t('common.edit')}
            </Text>

            <View style={{ alignItems: 'center', gap: 8, paddingVertical: 6 }}>
              <Pressable onPress={handleUploadAvatar} disabled={uploadingAvatar} style={{ position: 'relative' }}>
                {session.avatarUrl ? (
                  <Image
                    source={{ uri: session.avatarUrl }}
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 9999,
                      backgroundColor: colors.well,
                    }}
                  />
                ) : (
                  <View
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 9999,
                      backgroundColor: colors.accent,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 22, fontWeight: '800', color: colors.accentInk }}>
                      {session.fullName
                        .split(' ')
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join('')
                        .toUpperCase()}
                    </Text>
                  </View>
                )}
                <View
                  style={{
                    position: 'absolute',
                    right: -2,
                    bottom: -2,
                    width: 26,
                    height: 26,
                    borderRadius: 9999,
                    backgroundColor: colors.card,
                    borderColor: colors.line,
                    borderWidth: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="camera-outline" size={14} color={colors.ink} />
                </View>
              </Pressable>
              <Pressable onPress={handleUploadAvatar} disabled={uploadingAvatar}>
                <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.accent }}>
                  {uploadingAvatar ? t('common.loading') : t('brand.uploadAvatar')}
                </Text>
              </Pressable>
            </View>

            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder={t('profile.fullName')}
              placeholderTextColor={colors.muted}
              returnKeyType="done"
              onSubmitEditing={handleSaveProfile}
              style={[
                styles.input,
                { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
              ]}
            />

            <View style={styles.confirmActions}>
              <Pressable
                onPress={() => setEditProfileOpen(false)}
                style={[styles.confirmBtn, { backgroundColor: colors.well }]}
              >
                <Text style={[styles.confirmBtnText, { color: colors.ink }]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSaveProfile}
                disabled={savingProfile || !editName.trim()}
                style={[
                  styles.confirmBtn,
                  { backgroundColor: colors.accent },
                  (savingProfile || !editName.trim()) && { opacity: 0.6 },
                ]}
              >
                <Text style={[styles.confirmBtnText, { color: colors.accentInk }]}>
                  {savingProfile ? t('common.loading') : t('common.save')}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={confirmSignOut}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmSignOut(false)}
      >
        <Pressable style={styles.confirmBackdrop} onPress={() => setConfirmSignOut(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.confirmCard,
              { backgroundColor: colors.card, borderColor: colors.line },
            ]}
          >
            <Text style={[styles.confirmTitle, { color: colors.ink }]}>
              {t('profile.signOutConfirmTitle')}
            </Text>
            <Text style={[styles.confirmSub, { color: colors.muted }]}>
              {t('profile.signOutConfirmSub')}
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                onPress={() => setConfirmSignOut(false)}
                style={[styles.confirmBtn, { backgroundColor: colors.well }]}
              >
                <Text style={[styles.confirmBtnText, { color: colors.ink }]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  setConfirmSignOut(false);
                  await signOut();
                }}
                style={[styles.confirmBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.confirmBtnText, { color: colors.accentInk }]}>
                  {t('profile.signOut')}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 96 },
  inner: { gap: 14 },
  title: { fontSize: 30, fontWeight: '600', letterSpacing: -0.6 },
  card: { borderRadius: 24, padding: 18, borderWidth: 1, gap: 12 },
  prefCard: { paddingVertical: 8, paddingHorizontal: 16, gap: 0 },
  prefRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 10,
  },
  prefLabel: { fontSize: 14.5, fontWeight: '600' },
  divider: { height: 1, width: '100%' },
  compactPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 9999,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 34,
  },
  compactPillText: { fontSize: 13, fontWeight: '600' },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9999,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 9999,
  },
  langChipText: { fontSize: 12, fontWeight: '600' },
  accountTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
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
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  eyeBtn: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: { fontSize: 13 },
  primaryBtn: { borderRadius: 9999, paddingVertical: 13, alignItems: 'center' },
  primaryBtnText: { fontSize: 14.5, fontWeight: '700' },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  confirmTitle: { fontSize: 17, fontWeight: '700' },
  confirmSub: { fontSize: 13.5, lineHeight: 19 },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  confirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  confirmBtnText: { fontSize: 13.5, fontWeight: '600' },
});
