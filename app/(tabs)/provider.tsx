import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { THEME } from '@/constants/theme';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { findRegionByDistrict, getDistrictsByRegion, REGIONS } from '@/lib/locations';
import { CATEGORIES } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import type { DistrictKey, ServiceCategory } from '@/lib/types';

export default function ProviderHubScreen() {
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { providers, myProviderId, upsertProviderProfile } = useAppData();

  const existing = providers.find((p) => p.id === myProviderId);

  const [fullName, setFullName] = useState(existing?.fullName ?? '');
  const [category, setCategory] = useState<ServiceCategory>(existing?.category ?? 'plumbing');
  const [regionId, setRegionId] = useState<string>(
    (existing ? findRegionByDistrict(existing.district)?.id : undefined) ?? 'toshkent_shahar'
  );
  const [district, setDistrict] = useState<DistrictKey>(existing?.district ?? 'chilonzor');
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
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (existing) {
      setFullName(existing.fullName);
      setCategory(existing.category);
      setDistrict(existing.district);
      setPhone(existing.phone);
      setHourlyRate(String(existing.hourlyRateUzs));
      setSkillsText(existing.skills.join(', '));
      setIsAvailable(existing.isAvailable);
    }
  }, [existing]);

  const handleSave = async () => {
    if (!fullName.trim() || !phone.trim()) return;
    const rate = Number.parseInt(hourlyRate.replace(/\D/g, ''), 10) || 80000;
    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await upsertProviderProfile({
      fullName: fullName.trim(),
      category,
      district,
      phone: phone.trim(),
      hourlyRateUzs: rate,
      bio: bio.trim(),
      skills,
      isAvailable,
    });

    setSavedMsg(t('providerHub.savedNotice'));
    setTimeout(() => setSavedMsg(''), 4000);
  };

  return (
    <SafeAreaView style={styles.safe} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 24, paddingTop: 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer narrow style={styles.inner}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{t('providerHub.title')}</Text>
              <Text style={styles.sub}>{t('providerHub.subtitle')}</Text>
            </View>
            {!isDesktop && <LanguageSwitcher />}
          </View>

          {Boolean(savedMsg) && (
            <View style={styles.toast}>
              <Ionicons name="checkmark-circle" size={18} color={THEME.success} />
              <Text style={styles.toastText}>{savedMsg}</Text>
            </View>
          )}

          <View style={styles.card}>
            <View style={styles.field}>
              <Text style={styles.label}>{t('providerHub.fullName')} *</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder={t('providerHub.fullNamePlaceholder')}
                placeholderTextColor={THEME.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('providerHub.category')}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {CATEGORIES.map((c) => {
                  const active = category === c.key;
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => setCategory(c.key)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {t(`categories.${c.key}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('common.region')}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {REGIONS.map((r) => {
                  const active = regionId === r.id;
                  return (
                    <Pressable
                      key={r.id}
                      onPress={() => {
                        setRegionId(r.id);
                        if (r.districts[0]) setDistrict(r.districts[0].id);
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {r.name[lang]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('common.district')}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {getDistrictsByRegion(regionId).map((d) => {
                  const active = district === d.id;
                  return (
                    <Pressable
                      key={d.id}
                      onPress={() => setDistrict(d.id)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {d.name[lang]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('common.phone')} *</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder={t('booking.phonePlaceholder')}
                placeholderTextColor={THEME.textMuted}
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('providerHub.hourlyRate')}</Text>
              <TextInput
                value={hourlyRate}
                onChangeText={setHourlyRate}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('providerHub.skillsInput')}</Text>
              <TextInput
                value={skillsText}
                onChangeText={setSkillsText}
                placeholder={t('providerHub.skillsPlaceholder')}
                placeholderTextColor={THEME.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('providerHub.bio')}</Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                placeholder={t('providerHub.bioPlaceholder')}
                placeholderTextColor={THEME.textMuted}
                multiline
                style={[styles.input, styles.textArea]}
              />
            </View>

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>{t('providerHub.availableToggle')}</Text>
              <Switch
                value={isAvailable}
                onValueChange={setIsAvailable}
                trackColor={{ false: THEME.border, true: THEME.primary }}
              />
            </View>

            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>{t('providerHub.createProfile')}</Text>
            </Pressable>
          </View>
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 36 },
  inner: { gap: 14 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  title: { fontSize: 21, fontWeight: '800', color: THEME.text },
  sub: { fontSize: 13.5, color: THEME.textSecondary, marginTop: 3 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.successSoft,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  toastText: { fontSize: 13.5, fontWeight: '600', color: THEME.success, flex: 1 },
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 14,
  },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: THEME.text },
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
  textArea: { minHeight: 84, textAlignVertical: 'top' },
  chipRow: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.bg,
  },
  chipActive: { backgroundColor: THEME.primary, borderColor: THEME.primary },
  chipText: { fontSize: 13, fontWeight: '500', color: THEME.textSecondary },
  chipTextActive: { color: '#FFFFFF' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 12,
  },
  switchLabel: { flex: 1, fontSize: 13.5, fontWeight: '600', color: THEME.text },
  saveBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});

