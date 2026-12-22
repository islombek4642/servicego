import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BookingModal } from '@/components/BookingModal';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ProviderCard } from '@/components/ProviderCard';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { THEME } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { CATEGORIES, DISTRICTS } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import type { DistrictKey, Provider, ServiceCategory } from '@/lib/types';

export default function ExploreScreen() {
  const { lang, t } = useI18n();
  const { providers, isSupabaseLive } = useAppData();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | 'all'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictKey | 'all'>('all');
  const [bookingTarget, setBookingTarget] = useState<Provider | null>(null);
  const [toast, setToast] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return providers.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (selectedDistrict !== 'all' && p.district !== selectedDistrict) return false;
      if (!q) return true;
      const bio = typeof p.bio === 'string' ? p.bio : p.bio[lang] ?? p.bio.uz;
      const haystack = `${p.fullName} ${p.skills.join(' ')} ${bio} ${t(`categories.${p.category}`)}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [lang, providers, query, selectedCategory, selectedDistrict, t]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ResponsiveContainer style={styles.inner}>
          {/* Top Bar */}
          <View style={styles.topBar}>
            <View style={styles.brandWrap}>
              <View style={styles.logoMark}>
                <Ionicons name="flash" size={18} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.brandName}>{t('app.name')}</Text>
                <Text style={styles.statusSub}>
                  {isSupabaseLive ? t('common.supabaseConnected') : t('common.demoMode')}
                </Text>
              </View>
            </View>
            <LanguageSwitcher />
          </View>

          {/* Hero */}
          <View style={styles.heroCard}>
            <Text style={styles.heroTitle}>{t('home.heroTitle')}</Text>
            <Text style={styles.heroSub}>{t('home.heroSubtitle')}</Text>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={THEME.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('common.searchPlaceholder')}
                placeholderTextColor={THEME.textMuted}
                style={styles.searchInput}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={18} color={THEME.textMuted} />
                </Pressable>
              )}
            </View>
          </View>

          {/* Toast */}
          {Boolean(toast) && (
            <View style={styles.toast}>
              <Ionicons name="checkmark-circle" size={18} color={THEME.success} />
              <Text style={styles.toastText}>{toast}</Text>
            </View>
          )}

          {/* Category Filter */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Pressable
              onPress={() => setSelectedCategory('all')}
              style={[styles.catChip, selectedCategory === 'all' && styles.catChipActive]}
            >
              <Text
                style={[styles.catChipText, selectedCategory === 'all' && styles.catChipTextActive]}
              >
                {t('categories.all')}
              </Text>
            </Pressable>

            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.key;
              return (
                <Pressable
                  key={cat.key}
                  onPress={() => setSelectedCategory(cat.key)}
                  style={[styles.catChip, active && styles.catChipActive]}
                >
                  <Ionicons
                    name={cat.icon as keyof typeof Ionicons.glyphMap}
                    size={15}
                    color={active ? '#FFFFFF' : cat.color}
                  />
                  <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                    {t(`categories.${cat.key}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* District Filter */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <Pressable
              onPress={() => setSelectedDistrict('all')}
              style={[styles.distChip, selectedDistrict === 'all' && styles.distChipActive]}
            >
              <Text
                style={[
                  styles.distChipText,
                  selectedDistrict === 'all' && styles.distChipTextActive,
                ]}
              >
                {t('districts.all')}
              </Text>
            </Pressable>

            {DISTRICTS.map((d) => {
              const active = selectedDistrict === d;
              return (
                <Pressable
                  key={d}
                  onPress={() => setSelectedDistrict(d)}
                  style={[styles.distChip, active && styles.distChipActive]}
                >
                  <Text style={[styles.distChipText, active && styles.distChipTextActive]}>
                    {t(`districts.${d}`)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Section Header */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('home.nearbyPros')}</Text>
            <Text style={styles.resultsCount}>
              {t('home.resultsCount', { count: filtered.length })}
            </Text>
          </View>

          {/* Provider List */}
          {filtered.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="search-outline" size={32} color={THEME.textMuted} />
              <Text style={styles.emptyTitle}>{t('home.emptyTitle')}</Text>
              <Text style={styles.emptySub}>{t('home.emptySubtitle')}</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {filtered.map((item) => (
                <ProviderCard
                  key={item.id}
                  provider={item}
                  onPress={() => router.push(`/provider/${item.id}`)}
                  onBook={() => setBookingTarget(item)}
                />
              ))}
            </View>
          )}
        </ResponsiveContainer>
      </ScrollView>

      <BookingModal
        visible={Boolean(bookingTarget)}
        provider={bookingTarget}
        onClose={() => setBookingTarget(null)}
        onSuccess={() => {
          setToast(t('booking.submitSuccess'));
          setTimeout(() => setToast(''), 4000);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  inner: {
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: THEME.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.text,
    letterSpacing: -0.3,
  },
  statusSub: {
    fontSize: 11,
    color: THEME.textMuted,
  },
  heroCard: {
    backgroundColor: THEME.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 8,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: THEME.text,
    lineHeight: 27,
  },
  heroSub: {
    fontSize: 13.5,
    color: THEME.textSecondary,
    lineHeight: 19,
  },
  searchBox: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: THEME.text,
    paddingVertical: 10,
  },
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
  toastText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: THEME.success,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 9,
    minHeight: 38,
  },
  catChipActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  catChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.text,
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  distChip: {
    backgroundColor: THEME.surfaceMuted,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  distChipActive: {
    backgroundColor: THEME.text,
  },
  distChipText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: THEME.textSecondary,
  },
  distChipTextActive: {
    color: '#FFFFFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: THEME.text,
  },
  resultsCount: {
    fontSize: 12.5,
    color: THEME.textMuted,
    fontWeight: '500',
  },
  list: {
    gap: 12,
  },
  emptyCard: {
    backgroundColor: THEME.surface,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.text,
  },
  emptySub: {
    fontSize: 13.5,
    color: THEME.textMuted,
    textAlign: 'center',
  },
});
