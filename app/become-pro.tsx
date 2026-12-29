import React, { useEffect, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AuthModal } from '@/components/AuthModal';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { SelectField } from '@/components/SelectField';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { trackEvent } from '@/lib/analytics';
import { type GeoCoords, requestCurrentLocation } from '@/lib/geo';
import { findRegionByDistrict, getDistrictsByRegion, REGIONS } from '@/lib/locations';
import { pickAndUploadImage } from '@/lib/media';
import { CATEGORIES } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { DistrictKey, ServiceCategory, VerificationStatus } from '@/lib/types';

export default function BecomeProScreen() {
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const router = useRouter();
  const pathname = usePathname();
  const {
    providers,
    requests,
    myProviderId,
    isSupabaseLive,
    session,
    upsertProviderProfile,
    activateFeaturedBoost,
  } = useAppData();

  const existing = providers.find((p) => p.id === myProviderId);
  const incomingCount = existing
    ? requests.filter((r) => r.providerId === existing.id && r.status !== 'cancelled').length
    : 0;
  const [authOpen, setAuthOpen] = useState(false);

  const isStandardCat = existing ? CATEGORIES.some((c) => c.key === existing.category) : true;
  const [fullName, setFullName] = useState(existing?.fullName ?? '');
  const [category, setCategory] = useState<ServiceCategory>(
    existing ? (isStandardCat ? existing.category : 'other') : 'plumbing'
  );
  const [customCategory, setCustomCategory] = useState(
    existing && !isStandardCat ? existing.category : ''
  );
  const [regionId, setRegionId] = useState<string>(
    existing ? findRegionByDistrict(existing.district)?.id ?? '' : ''
  );
  const [district, setDistrict] = useState<DistrictKey>(existing?.district ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [hourlyRate, setHourlyRate] = useState(
    existing?.hourlyRateUzs ? String(existing.hourlyRateUzs) : '90000'
  );
  const [bio, setBio] = useState(
    existing
      ? typeof existing.bio === 'string'
        ? existing.bio
        : existing.bio[lang] ?? ''
      : ''
  );
  const [skillsText, setSkillsText] = useState(existing?.skills.join(', ') ?? '');
  const [isAvailable, setIsAvailable] = useState(existing?.isAvailable ?? true);
  const [portfolioUrls, setPortfolioUrls] = useState<string[]>(existing?.portfolioUrls ?? []);
  const [verificationDocUrl, setVerificationDocUrl] = useState<string | undefined>(
    existing?.verificationDocUrl
  );
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    existing?.verificationStatus ?? 'unverified'
  );
  const [coords, setCoords] = useState<GeoCoords | null>(
    existing?.latitude != null && existing?.longitude != null
      ? { latitude: existing.latitude, longitude: existing.longitude }
      : null
  );
  const [locating, setLocating] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [boostTier, setBoostTier] = useState<7 | 30>(7);
  const [payMethod, setPayMethod] = useState<'Click' | 'Payme' | 'Uzum'>('Click');
  const [savedMsg, setSavedMsg] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing) {
      setFullName(existing.fullName);
      setCategory(existing.category);
      setDistrict(existing.district);
      setPhone(existing.phone);
      setHourlyRate(String(existing.hourlyRateUzs));
      setSkillsText(existing.skills.join(', '));
      setIsAvailable(existing.isAvailable);
      if (existing.portfolioUrls) setPortfolioUrls(existing.portfolioUrls);
      if (existing.verificationDocUrl) setVerificationDocUrl(existing.verificationDocUrl);
      if (existing.verificationStatus) setVerificationStatus(existing.verificationStatus);
      if (existing.latitude != null && existing.longitude != null) {
        setCoords({ latitude: existing.latitude, longitude: existing.longitude });
      }
    }
  }, [existing]);

  const handlePinLocation = async () => {
    setLocating(true);
    const loc = await requestCurrentLocation();
    setLocating(false);
    if (loc) setCoords(loc);
  };

  const handleAddPortfolio = async () => {
    setUploadingMedia(true);
    try {
      const url = await pickAndUploadImage('portfolio');
      if (url) setPortfolioUrls((prev) => [...prev, url]);
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleUploadVerification = async () => {
    setUploadingMedia(true);
    try {
      const url = await pickAndUploadImage('verification');
      if (url) {
        setVerificationDocUrl(url);
        if (verificationStatus === 'unverified') setVerificationStatus('pending');
      }
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSave = async () => {
    const resolvedCategory = category === 'other' ? customCategory.trim() : category;
    if (!fullName.trim() || !phone.trim() || !regionId || !district || !resolvedCategory) {
      setFormError(t('booking.submitError'));
      return;
    }
    setFormError('');
    if (isSupabaseLive && session.isDemo) {
      setAuthOpen(true);
      return;
    }
    const rate = Number.parseInt(hourlyRate.replace(/\D/g, ''), 10) || 80000;
    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await upsertProviderProfile({
        fullName: fullName.trim(),
        category: resolvedCategory,
        district,
        phone: phone.trim(),
        hourlyRateUzs: rate,
        bio: bio.trim(),
        skills,
        isAvailable,
        portfolioUrls,
        verificationStatus,
        verificationDocUrl,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });
      trackEvent('pro_registered', {
        category: resolvedCategory,
        district,
        is_available: isAvailable,
      });

      setSavedMsg(t('providerHub.savedNotice'));
      setTimeout(() => setSavedMsg(''), 4000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 28, paddingTop: 10 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer narrow style={styles.inner}>
          {!isDesktop && pathname === '/become-pro' && (
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              hitSlop={8}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4 }}
            >
              <Ionicons name="arrow-back" size={20} color={colors.ink} />
              <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink }}>
                {t('common.back')}
              </Text>
            </Pressable>
          )}

          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.ink }]}>{t('providerHub.title')}</Text>
              <Text style={[styles.sub, { color: colors.muted }]}>{t('providerHub.subtitle')}</Text>
            </View>
            {!isDesktop && <LanguageSwitcher />}
          </View>

          {Boolean(savedMsg) && (
            <View style={[styles.toast, { backgroundColor: colors.upSoft, borderColor: colors.line }]}>
              <Ionicons name="checkmark-circle" size={18} color={colors.up} />
              <Text style={[styles.toastText, { color: colors.up }]}>{savedMsg}</Text>
            </View>
          )}

          {existing && (
            <View style={[styles.statsRow, { backgroundColor: colors.inkCard, borderColor: colors.line }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.inkCardMuted }]}>
                  {t('common.rating')}
                </Text>
                <Text style={[styles.statVal, { color: colors.inkCardText }]}>
                  ★ {existing.ratingAvg.toFixed(1)}
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.inkCardMuted }]}>
                  {t('providerDetail.completedJobs')}
                </Text>
                <Text style={[styles.statVal, { color: colors.inkCardText }]}>
                  {existing.completedJobs}
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statLabel, { color: colors.inkCardMuted }]}>
                  {t('requests.incomingJobs')}
                </Text>
                <Text style={[styles.statVal, { color: colors.inkCardText }]}>{incomingCount}</Text>
              </View>
            </View>
          )}

          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.line },
              Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
            ]}
          >
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('providerHub.fullName')} *</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder={t('providerHub.fullNamePlaceholder')}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                onSubmitEditing={handleSave}
                style={[styles.input, { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink }]}
              />
            </View>

            <SelectField
              required
              label={t('providerHub.category')}
              placeholder={t('common.selectCategory')}
              value={category}
              options={[
                ...CATEGORIES.map((c) => ({
                  key: c.key,
                  label: t(`categories.${c.key}`),
                })),
                { key: 'other', label: t('categories.other') },
              ]}
              onChange={(nextCat) => setCategory(nextCat as ServiceCategory)}
            />

            {category === 'other' && (
              <View style={styles.field}>
                <TextInput
                  value={customCategory}
                  onChangeText={setCustomCategory}
                  placeholder={t('providerHub.customCategoryPlaceholder')}
                  placeholderTextColor={colors.muted}
                  returnKeyType="done"
                  onSubmitEditing={handleSave}
                  style={[styles.input, { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink }]}
                />
              </View>
            )}

            <SelectField
              required
              label={t('common.region')}
              placeholder={t('common.selectRegion')}
              value={regionId}
              options={REGIONS.map((r) => ({ key: r.id, label: r.name[lang] }))}
              onChange={(nextRegion) => {
                setRegionId(nextRegion);
                setDistrict('');
              }}
            />

            {Boolean(regionId) && (
              <SelectField
                required
                label={t('common.district')}
                placeholder={t('common.selectDistrict')}
                value={district}
                options={getDistrictsByRegion(regionId).map((d) => ({
                  key: d.id,
                  label: d.name[lang],
                }))}
                onChange={(nextDistrict) => setDistrict(nextDistrict)}
              />
            )}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('common.phone')} *</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder={t('booking.phonePlaceholder')}
                placeholderTextColor={colors.muted}
                keyboardType="phone-pad"
                returnKeyType="done"
                onSubmitEditing={handleSave}
                style={[styles.input, { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink }]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('providerHub.hourlyRate')}</Text>
              <TextInput
                value={hourlyRate}
                onChangeText={setHourlyRate}
                keyboardType="numeric"
                returnKeyType="done"
                onSubmitEditing={handleSave}
                style={[styles.input, { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink }]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('providerHub.skillsInput')}</Text>
              <TextInput
                value={skillsText}
                onChangeText={setSkillsText}
                placeholder={t('providerHub.skillsPlaceholder')}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                onSubmitEditing={handleSave}
                style={[styles.input, { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink }]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('providerHub.bio')}</Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                placeholder={t('providerHub.bioPlaceholder')}
                placeholderTextColor={colors.muted}
                multiline
                style={[
                  styles.input,
                  styles.textArea,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: colors.ink }]}>{t('providerHub.availableToggle')}</Text>
              <Switch
                value={isAvailable}
                onValueChange={setIsAvailable}
                trackColor={{ false: colors.well, true: colors.accent }}
              />
            </View>

            <View style={styles.field}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[styles.label, { color: colors.ink }]}>{t('v1.pinLocation')}</Text>
                <Pressable
                  onPress={handlePinLocation}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: coords ? colors.upSoft : colors.well,
                      borderColor: colors.line,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                    },
                  ]}
                >
                  <Ionicons
                    name={coords ? 'checkmark-circle' : 'navigate-outline'}
                    size={14}
                    color={coords ? colors.up : colors.ink}
                  />
                  <Text style={[styles.chipText, { color: coords ? colors.up : colors.ink }]}>
                    {locating
                      ? t('v1.locating')
                      : coords
                        ? t('v1.locationPinned')
                        : t('v1.pinLocation')}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('v1.portfolioTitle')}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {portfolioUrls.map((uri, idx) => (
                  <View key={`${uri}-${idx}`} style={{ position: 'relative' }}>
                    <Image
                      source={{ uri }}
                      style={{ width: 76, height: 76, borderRadius: 12, backgroundColor: colors.well }}
                    />
                    <Pressable
                      onPress={() =>
                        setPortfolioUrls((prev) => prev.filter((_, i) => i !== idx))
                      }
                      accessibilityRole="button"
                      accessibilityLabel={t('v1.removePhoto')}
                      hitSlop={10}
                      style={{
                        position: 'absolute',
                        top: -6,
                        right: -6,
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: colors.accent,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <Ionicons name="close" size={13} color={colors.accentInk} />
                    </Pressable>
                  </View>
                ))}
                <Pressable
                  onPress={handleAddPortfolio}
                  disabled={uploadingMedia}
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.line,
                    backgroundColor: colors.raised,
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Ionicons name="add" size={20} color={colors.ink} />
                  <Text style={{ fontSize: 10, color: colors.muted, textAlign: 'center' }}>
                    {t('v1.addPortfolioPhoto')}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View
              style={{
                borderRadius: 16,
                padding: 14,
                backgroundColor: colors.card2,
                borderWidth: 1,
                borderColor: colors.line,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[styles.label, { color: colors.ink }]}>{t('v1.verificationTitle')}</Text>
                <View
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 9999,
                    backgroundColor:
                      verificationStatus === 'verified' ? colors.upSoft : colors.well,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: verificationStatus === 'verified' ? colors.up : colors.ink,
                    }}
                  >
                    {verificationStatus === 'verified'
                      ? t('v1.statusVerified')
                      : verificationStatus === 'pending'
                        ? t('v1.statusPending')
                        : t('v1.statusUnverified')}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 12.5, color: colors.muted }}>{t('v1.verificationSub')}</Text>
              <Pressable
                onPress={handleUploadVerification}
                disabled={uploadingMedia}
                style={[
                  styles.chip,
                  {
                    alignSelf: 'flex-start',
                    backgroundColor: colors.card,
                    borderColor: colors.line,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  },
                ]}
              >
                <Ionicons
                  name={verificationDocUrl ? 'document-attach' : 'cloud-upload-outline'}
                  size={15}
                  color={colors.ink}
                />
                <Text style={[styles.chipText, { color: colors.ink }]}>
                  {verificationDocUrl ? t('v1.docUploaded') : t('v1.uploadDoc')}
                </Text>
              </Pressable>
            </View>

            {Boolean(formError) && (
              <Text style={{ color: colors.down, fontSize: 13, fontWeight: '600' }}>
                {formError}
              </Text>
            )}

            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={[
                styles.saveBtn,
                { backgroundColor: colors.accent },
                saving && { opacity: 0.7 },
              ]}
            >
              <Text style={[styles.saveBtnText, { color: colors.accentInk }]}>
                {saving ? t('common.loading') : t('providerHub.createProfile')}
              </Text>
            </Pressable>
          </View>

          {existing && (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.line },
                Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
              ]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={[styles.label, { fontSize: 15, color: colors.ink }]}>
                    {t('v1.boostTitle')}
                  </Text>
                  <Text style={{ fontSize: 12.5, color: colors.muted }}>{t('v1.boostSub')}</Text>
                </View>
                {existing.isFeatured && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 9999,
                      backgroundColor: colors.upSoft,
                    }}
                  >
                    <Ionicons name="flash" size={12} color={colors.up} />
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.up }}>
                      {t('v1.boostActive')}
                    </Text>
                  </View>
                )}
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {([7, 30] as const).map((days) => (
                  <Pressable
                    key={days}
                    onPress={() => setBoostTier(days)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: boostTier === days ? colors.accent : colors.well,
                        borderColor: colors.line,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: boostTier === days ? colors.accentInk : colors.ink },
                      ]}
                    >
                      {days === 7 ? t('v1.boost7d') : t('v1.boost30d')}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[styles.label, { color: colors.ink }]}>{t('v1.paymentMethod')}</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['Click', 'Payme', 'Uzum'] as const).map((method) => (
                    <Pressable
                      key={method}
                      onPress={() => setPayMethod(method)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: payMethod === method ? colors.accent : colors.card2,
                          borderColor: colors.line,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: payMethod === method ? colors.accentInk : colors.ink },
                        ]}
                      >
                        {method}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <Pressable
                onPress={async () => {
                  await activateFeaturedBoost(boostTier);
                  setSavedMsg(`${t('v1.boostActive')} (${payMethod})`);
                  setTimeout(() => setSavedMsg(''), 4000);
                }}
                style={[styles.saveBtn, { backgroundColor: colors.accent }]}
              >
                <Text style={[styles.saveBtnText, { color: colors.accentInk }]}>
                  {t('v1.boostActivate')} · {payMethod}
                </Text>
              </Pressable>
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <AuthModal
        visible={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={handleSave}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 96 },
  inner: { gap: 16 },
  header: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  title: { fontSize: 30, fontWeight: '600', letterSpacing: -0.6 },
  sub: { fontSize: 13.5, marginTop: 3 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
  },
  toastText: { fontSize: 13.5, fontWeight: '600', flex: 1 },
  card: { borderRadius: 24, padding: 20, borderWidth: 1, gap: 14 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  textArea: { minHeight: 84, textAlignVertical: 'top' },
  chipRow: { gap: 8, paddingVertical: 2 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 9999, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: '600' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4, gap: 12 },
  switchLabel: { flex: 1, fontSize: 13.5, fontWeight: '600' },
  saveBtn: { borderRadius: 9999, paddingVertical: 14, alignItems: 'center' },
  saveBtnText: { fontSize: 15, fontWeight: '700' },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    gap: 12,
  },
  statItem: { flex: 1, minWidth: 90, gap: 4 },
  statLabel: { fontSize: 12, fontWeight: '600' },
  statVal: { fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
