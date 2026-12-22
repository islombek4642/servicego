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
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { findRegionByDistrict, getDistrictsByRegion, REGIONS } from '@/lib/locations';
import { CATEGORIES } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { DistrictKey, ServiceCategory } from '@/lib/types';

export default function ProviderHubScreen() {
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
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
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 28, paddingTop: 10 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer narrow style={styles.inner}>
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

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('providerHub.fullName')} *</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder={t('providerHub.fullNamePlaceholder')}
                placeholderTextColor={colors.muted}
                style={[styles.input, { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink }]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('providerHub.category')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {CATEGORIES.map((c) => {
                  const active = category === c.key;
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => setCategory(c.key)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.accent : colors.raised,
                          borderColor: active ? colors.accent : colors.line,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: active ? colors.accentInk : colors.muted }]}>
                        {t(`categories.${c.key}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('common.region')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {REGIONS.map((r) => {
                  const active = regionId === r.id;
                  return (
                    <Pressable
                      key={r.id}
                      onPress={() => {
                        setRegionId(r.id);
                        if (r.districts[0]) setDistrict(r.districts[0].id);
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.accent : colors.raised,
                          borderColor: active ? colors.accent : colors.line,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: active ? colors.accentInk : colors.muted }]}>
                        {r.name[lang]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('common.district')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {getDistrictsByRegion(regionId).map((d) => {
                  const active = district === d.id;
                  return (
                    <Pressable
                      key={d.id}
                      onPress={() => setDistrict(d.id)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.accent : colors.raised,
                          borderColor: active ? colors.accent : colors.line,
                        },
                      ]}
                    >
                      <Text style={[styles.chipText, { color: active ? colors.accentInk : colors.muted }]}>
                        {d.name[lang]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('common.phone')} *</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder={t('booking.phonePlaceholder')}
                placeholderTextColor={colors.muted}
                keyboardType="phone-pad"
                style={[styles.input, { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink }]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('providerHub.hourlyRate')}</Text>
              <TextInput
                value={hourlyRate}
                onChangeText={setHourlyRate}
                keyboardType="numeric"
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

            <Pressable onPress={handleSave} style={[styles.saveBtn, { backgroundColor: colors.accent }]}>
              <Text style={[styles.saveBtnText, { color: colors.accentInk }]}>
                {t('providerHub.createProfile')}
              </Text>
            </Pressable>
          </View>
        </ResponsiveContainer>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 36 },
  inner: { gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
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
});
