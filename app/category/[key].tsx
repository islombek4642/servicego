import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AuthModal } from '@/components/AuthModal';
import { BookingModal } from '@/components/BookingModal';
import { ProviderCard } from '@/components/ProviderCard';
import { ProviderDetailDrawer } from '@/components/ProviderDetailDrawer';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { useInfiniteList } from '@/hooks/useInfiniteList';
import { useResponsive } from '@/hooks/useResponsive';
import { type GeoCoords, getDistanceKm, requestCurrentLocation } from '@/lib/geo';
import { useI18n } from '@/lib/i18n';
import {
  findRegionByDistrict,
  getDistrictLabel,
  getDistrictsByRegion,
  getRegionLabel,
  REGIONS,
} from '@/lib/locations';
import { CATEGORIES, getCategoryLabel } from '@/lib/mockData';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { DistrictKey, Provider } from '@/lib/types';

export default function CategoryDetailScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const categoryKey = key || 'all';
  const router = useRouter();
  const { lang, t } = useI18n();
  const { isDesktop, columns } = useResponsive();
  const { colors } = useThemeMode();
  const { providers, isSupabaseLive, session, refreshData } = useAppData();

  const [query, setQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictKey | 'all'>('all');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [nearbySort, setNearbySort] = useState(false);
  const [locating, setLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<GeoCoords | null>(null);
  const [pickerKind, setPickerKind] = useState<'region' | 'district' | null>(null);
  const [detailTarget, setDetailTarget] = useState<Provider | null>(null);
  const [bookingTarget, setBookingTarget] = useState<Provider | null>(null);
  const [pendingBooking, setPendingBooking] = useState<Provider | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const catMeta = CATEGORIES.find((c) => c.key === categoryKey);
  const pageTitle =
    categoryKey === 'all' ? t('categories.all') : getCategoryLabel(categoryKey, t);

  const handleBookPress = (item: Provider) => {
    if (isSupabaseLive && session.isDemo) {
      setPendingBooking(item);
      setAuthOpen(true);
      return;
    }
    setBookingTarget(item);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshData();
    } finally {
      setRefreshing(false);
    }
  };

  const handleNearbyToggle = async () => {
    if (nearbySort) {
      setNearbySort(false);
      return;
    }
    if (userCoords) {
      setNearbySort(true);
      return;
    }
    setLocating(true);
    const coords = await requestCurrentLocation();
    setLocating(false);
    if (coords) {
      setUserCoords(coords);
      setNearbySort(true);
    }
  };

  const availableDistricts = useMemo(
    () =>
      selectedRegion === 'all'
        ? getDistrictsByRegion('toshkent_shahar')
        : getDistrictsByRegion(selectedRegion),
    [selectedRegion]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = providers.filter((p) => {
      if (categoryKey !== 'all' && p.category !== categoryKey) return false;
      if (availableOnly && !p.isAvailable) return false;
      if (selectedRegion !== 'all') {
        const provRegion = findRegionByDistrict(p.district)?.id;
        if (provRegion !== selectedRegion) return false;
      }
      if (selectedDistrict !== 'all' && p.district !== selectedDistrict) return false;
      if (!q) return true;
      const bio = typeof p.bio === 'string' ? p.bio : p.bio[lang] ?? p.bio.uz;
      const haystack = `${p.fullName} ${p.skills.join(' ')} ${bio}`.toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (nearbySort && userCoords) {
        const da =
          a.latitude != null && a.longitude != null
            ? getDistanceKm(userCoords.latitude, userCoords.longitude, a.latitude, a.longitude)
            : 9999;
        const db =
          b.latitude != null && b.longitude != null
            ? getDistanceKm(userCoords.latitude, userCoords.longitude, b.latitude, b.longitude)
            : 9999;
        return da - db;
      }
      if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) {
        return a.isFeatured ? -1 : 1;
      }
      return b.ratingAvg - a.ratingAvg;
    });
  }, [
    availableOnly,
    categoryKey,
    lang,
    nearbySort,
    providers,
    query,
    selectedDistrict,
    selectedRegion,
    userCoords,
  ]);

  const gridCols = isDesktop ? columns : 2;
  const cardWidthPercent = gridCols === 3 ? '32.2%' : isDesktop ? '48.6%' : '48%';
  const regionLabel =
    selectedRegion === 'all' ? t('common.allRegions') : getRegionLabel(selectedRegion, lang);
  const districtLabel =
    selectedDistrict === 'all' ? t('common.allDistricts') : getDistrictLabel(selectedDistrict, lang);

  const { visibleItems, hasMore, loadMore, handleScroll } = useInfiniteList(
    filtered,
    12,
    `${categoryKey}|${query}|${selectedRegion}|${selectedDistrict}|${availableOnly}|${nearbySort}`
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={200}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accent} />
        }
        contentContainerStyle={[styles.scroll, isDesktop && { paddingHorizontal: 28, paddingTop: 10 }]}
        showsVerticalScrollIndicator={false}
      >
        <ResponsiveContainer style={styles.inner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as Href))}
            style={styles.navBack}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
            <Text style={[styles.navBackText, { color: colors.ink }]}>{t('common.back')}</Text>
          </Pressable>

          {/* Category Header */}
          <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
            <View style={styles.heroTop}>
              {catMeta && (
                <View style={[styles.catIconBox, { backgroundColor: `${catMeta.color}1A` }]}>
                  <Ionicons
                    name={catMeta.icon as keyof typeof Ionicons.glyphMap}
                    size={24}
                    color={catMeta.color}
                  />
                </View>
              )}
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.title, { color: colors.ink }]}>{pageTitle}</Text>
                <Text style={[styles.sub, { color: colors.muted }]}>
                  {t('home.resultsCount', { count: filtered.length })}
                </Text>
              </View>
            </View>

            <View style={[styles.searchBox, { backgroundColor: colors.raised, borderColor: colors.line }]}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('common.searchPlaceholder')}
                placeholderTextColor={colors.muted}
                style={[styles.searchInput, { color: colors.ink }]}
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')}>
                  <Ionicons name="close-circle" size={18} color={colors.muted} />
                </Pressable>
              )}
            </View>
          </View>

          {/* Compact Filter Pills */}
          <View style={styles.filterRow}>
            <Pressable
              onPress={() => setPickerKind('region')}
              style={[
                styles.pill,
                {
                  backgroundColor: selectedRegion !== 'all' ? colors.accent : colors.card,
                  borderColor: selectedRegion !== 'all' ? colors.accent : colors.line,
                },
              ]}
            >
              <Text style={[styles.pillText, { color: selectedRegion !== 'all' ? colors.accentInk : colors.ink }]}>
                {regionLabel}
              </Text>
              <Ionicons
                name="chevron-down"
                size={14}
                color={selectedRegion !== 'all' ? colors.accentInk : colors.muted}
              />
            </Pressable>

            <Pressable
              onPress={() => setPickerKind('district')}
              style={[
                styles.pill,
                {
                  backgroundColor: selectedDistrict !== 'all' ? colors.accent : colors.card,
                  borderColor: selectedDistrict !== 'all' ? colors.accent : colors.line,
                },
              ]}
            >
              <Text style={[styles.pillText, { color: selectedDistrict !== 'all' ? colors.accentInk : colors.ink }]}>
                {districtLabel}
              </Text>
              <Ionicons
                name="chevron-down"
                size={14}
                color={selectedDistrict !== 'all' ? colors.accentInk : colors.muted}
              />
            </Pressable>

            <Pressable
              onPress={() => setAvailableOnly((p) => !p)}
              style={[
                styles.pill,
                {
                  backgroundColor: availableOnly ? colors.accent : colors.card,
                  borderColor: availableOnly ? colors.accent : colors.line,
                },
              ]}
            >
              <Text style={[styles.pillText, { color: availableOnly ? colors.accentInk : colors.ink }]}>
                {t('common.availableOnly')}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleNearbyToggle}
              style={[
                styles.pill,
                {
                  backgroundColor: nearbySort ? colors.accent : colors.card,
                  borderColor: nearbySort ? colors.accent : colors.line,
                },
              ]}
            >
              <Ionicons
                name="navigate-outline"
                size={14}
                color={nearbySort ? colors.accentInk : colors.muted}
              />
              <Text style={[styles.pillText, { color: nearbySort ? colors.accentInk : colors.ink }]}>
                {locating ? t('v1.locating') : t('v1.nearbySort')}
              </Text>
            </Pressable>
          </View>

          {/* Specialists Grid */}
          {filtered.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <Ionicons name="search-outline" size={30} color={colors.muted} />
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>{t('home.emptyTitle')}</Text>
              <Text style={[styles.emptySub, { color: colors.muted }]}>{t('home.emptySubtitle')}</Text>
            </View>
          ) : (
            <View style={[styles.grid, !isDesktop && styles.gridMobile]}>
              {visibleItems.map((item) => {
                const dist =
                  userCoords && item.latitude != null && item.longitude != null
                    ? getDistanceKm(userCoords.latitude, userCoords.longitude, item.latitude, item.longitude)
                    : null;
                return (
                  <View key={item.id} style={{ width: cardWidthPercent }}>
                    <ProviderCard
                      provider={item}
                      distanceKm={dist}
                      compact={!isDesktop}
                      onPress={() => {
                        if (isDesktop) {
                          router.push(`/provider/${item.id}`);
                        } else {
                          setDetailTarget(item);
                        }
                      }}
                      onBook={() => handleBookPress(item)}
                    />
                  </View>
                );
              })}
            </View>
          )}

          {hasMore && (
            <Pressable
              onPress={loadMore}
              style={[styles.loadMoreBtn, { backgroundColor: colors.card, borderColor: colors.line }]}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>
                +12 ({filtered.length - visibleItems.length})
              </Text>
            </Pressable>
          )}
        </ResponsiveContainer>
      </ScrollView>

      {/* Region / District Picker */}
      <Modal
        visible={pickerKind !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerKind(null)}
      >
        <Pressable style={styles.pickerBackdrop} onPress={() => setPickerKind(null)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.pickerCard, { backgroundColor: colors.card, borderColor: colors.line }]}
          >
            <View style={[styles.pickerHeader, { borderBottomColor: colors.line }]}>
              <Text style={[styles.pickerTitle, { color: colors.ink }]}>
                {pickerKind === 'region' ? t('common.region') : t('common.district')}
              </Text>
              <Pressable onPress={() => setPickerKind(null)} hitSlop={10}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
              {pickerKind === 'region' ? (
                <>
                  <Pressable
                    onPress={() => {
                      setSelectedRegion('all');
                      setSelectedDistrict('all');
                      setPickerKind(null);
                    }}
                    style={[styles.pickerOption, selectedRegion === 'all' && { backgroundColor: colors.accent }]}
                  >
                    <Text style={[styles.pickerOptionText, { color: selectedRegion === 'all' ? colors.accentInk : colors.ink }]}>
                      {t('common.allRegions')}
                    </Text>
                  </Pressable>
                  {REGIONS.map((r) => (
                    <Pressable
                      key={r.id}
                      onPress={() => {
                        setSelectedRegion(r.id);
                        setSelectedDistrict('all');
                        setPickerKind(null);
                      }}
                      style={[styles.pickerOption, selectedRegion === r.id && { backgroundColor: colors.accent }]}
                    >
                      <Text style={[styles.pickerOptionText, { color: selectedRegion === r.id ? colors.accentInk : colors.ink }]}>
                        {r.name[lang]}
                      </Text>
                    </Pressable>
                  ))}
                </>
              ) : (
                <>
                  <Pressable
                    onPress={() => {
                      setSelectedDistrict('all');
                      setPickerKind(null);
                    }}
                    style={[styles.pickerOption, selectedDistrict === 'all' && { backgroundColor: colors.accent }]}
                  >
                    <Text style={[styles.pickerOptionText, { color: selectedDistrict === 'all' ? colors.accentInk : colors.ink }]}>
                      {t('common.allDistricts')}
                    </Text>
                  </Pressable>
                  {availableDistricts.map((d) => (
                    <Pressable
                      key={d.id}
                      onPress={() => {
                        setSelectedDistrict(d.id);
                        setPickerKind(null);
                      }}
                      style={[styles.pickerOption, selectedDistrict === d.id && { backgroundColor: colors.accent }]}
                    >
                      <Text style={[styles.pickerOptionText, { color: selectedDistrict === d.id ? colors.accentInk : colors.ink }]}>
                        {d.name[lang]}
                      </Text>
                    </Pressable>
                  ))}
                </>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <ProviderDetailDrawer
        visible={Boolean(detailTarget)}
        provider={detailTarget}
        onClose={() => setDetailTarget(null)}
        onContact={(item) => handleBookPress(item)}
      />

      <BookingModal
        visible={Boolean(bookingTarget)}
        provider={bookingTarget}
        onClose={() => setBookingTarget(null)}
      />

      <AuthModal
        visible={authOpen}
        onClose={() => {
          setAuthOpen(false);
          setPendingBooking(null);
        }}
        onAuthenticated={() => {
          if (pendingBooking) {
            setBookingTarget(pendingBooking);
            setPendingBooking(null);
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 48 },
  inner: { gap: 14 },
  navBack: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  navBackText: { fontSize: 15, fontWeight: '600' },
  heroCard: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  catIconBox: { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 13 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 14 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 9999,
    paddingHorizontal: 12,
    height: 35,
  },
  pillText: { fontSize: 12.5, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  gridMobile: { gap: 10, justifyContent: 'space-between' },
  emptyCard: { borderRadius: 22, borderWidth: 1, padding: 28, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13.5, textAlign: 'center' },
  loadMoreBtn: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9999,
    borderWidth: 1,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerCard: { width: '100%', maxWidth: 400, borderRadius: 22, borderWidth: 1, padding: 16, gap: 10 },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottomWidth: 1 },
  pickerTitle: { fontSize: 16, fontWeight: '700' },
  pickerOption: { paddingHorizontal: 14, paddingVertical: 11, borderRadius: 12, marginVertical: 2 },
  pickerOptionText: { fontSize: 14, fontWeight: '600' },
});

