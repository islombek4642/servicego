import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AuthModal } from '@/components/AuthModal';
import { BookingModal } from '@/components/BookingModal';
import { BrandMark } from '@/components/BrandMark';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { PromoBanners } from '@/components/PromoBanners';
import { ProviderCard } from '@/components/ProviderCard';
import { ProviderDetailDrawer } from '@/components/ProviderDetailDrawer';
import { ResponsiveContainer } from '@/components/ResponsiveContainer';
import { ReviewCarousel } from '@/components/ReviewCarousel';
import { SkeletonCard } from '@/components/SkeletonCard';
import { WebFooter } from '@/components/WebFooter';
import { useInfiniteList } from '@/hooks/useInfiniteList';
import { useResponsive } from '@/hooks/useResponsive';
import { useWebPullRefresh } from '@/hooks/useWebPullRefresh';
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
import type { DistrictKey, Provider, ServiceCategory } from '@/lib/types';

export default function ExploreScreen() {
  const { lang, t } = useI18n();
  const { providers, reviews, loading, isSupabaseLive, session, refreshData } = useAppData();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshData();
    } finally {
      setRefreshing(false);
    }
  };
  const { pullOffset, trackScrollY, webTouchHandlers } = useWebPullRefresh(handleRefresh);
  const { isDesktop, columns } = useResponsive();
  const { mode, colors, toggleTheme } = useThemeMode();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | 'all'>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictKey | 'all'>('all');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [nearbySort, setNearbySort] = useState(false);
  const [locating, setLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<GeoCoords | null>(null);
  const [pickerKind, setPickerKind] = useState<'region' | 'district' | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [detailTarget, setDetailTarget] = useState<Provider | null>(null);
  const [bookingTarget, setBookingTarget] = useState<Provider | null>(null);
  const [pendingBooking, setPendingBooking] = useState<Provider | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [toast, setToast] = useState('');

  const handleBookPress = (item: Provider) => {
    if (isSupabaseLive && session.isDemo) {
      setPendingBooking(item);
      setAuthOpen(true);
      return;
    }
    setBookingTarget(item);
  };

  const availableDistricts = useMemo(
    () =>
      selectedRegion === 'all'
        ? getDistrictsByRegion('toshkent_shahar')
        : getDistrictsByRegion(selectedRegion),
    [selectedRegion]
  );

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
    } else {
      setToast(t('v1.locationDenied'));
      setTimeout(() => setToast(''), 3000);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = providers.filter((p) => {
      if (availableOnly && !p.isAvailable) return false;
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'other') {
          if (CATEGORIES.some((c) => c.key === p.category)) return false;
        } else if (p.category !== selectedCategory) {
          return false;
        }
      }
      if (selectedRegion !== 'all') {
        const provRegion = findRegionByDistrict(p.district)?.id;
        if (provRegion !== selectedRegion) return false;
      }
      if (selectedDistrict !== 'all' && p.district !== selectedDistrict) return false;
      if (!q) return true;
      const bio = typeof p.bio === 'string' ? p.bio : p.bio[lang] ?? p.bio.uz;
      const haystack = `${p.fullName} ${p.skills.join(' ')} ${bio} ${getCategoryLabel(p.category, t)}`.toLowerCase();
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
  }, [availableOnly, lang, nearbySort, providers, query, selectedCategory, selectedDistrict, selectedRegion, t, userCoords]);

  const verifiedCount = useMemo(
    () => providers.filter((p) => p.isVerified || p.verificationStatus === 'verified').length,
    [providers]
  );

  const activeFilterCount =
    (selectedRegion !== 'all' ? 1 : 0) +
    (selectedDistrict !== 'all' ? 1 : 0) +
    (availableOnly ? 1 : 0) +
    (nearbySort ? 1 : 0);

  const gridCols = isDesktop ? columns : 2;
  const cardWidthPercent = gridCols === 3 ? '32.2%' : isDesktop ? '48.6%' : '48%';

  const regionLabel =
    selectedRegion === 'all' ? t('common.allRegions') : getRegionLabel(selectedRegion, lang);
  const districtLabel =
    selectedDistrict === 'all' ? t('common.allDistricts') : getDistrictLabel(selectedDistrict, lang);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of CATEGORIES) counts[c.key] = 0;
    for (const p of providers) {
      if (counts[p.category] != null) counts[p.category] += 1;
    }
    return counts;
  }, [providers]);

  const {
    visibleItems: visibleProviders,
    hasMore: hasMoreProviders,
    loadMore: loadMoreProviders,
    handleScroll,
  } = useInfiniteList(
    filtered,
    10,
    `${query}|${selectedCategory}|${selectedRegion}|${selectedDistrict}|${availableOnly}|${nearbySort}`
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={isDesktop ? [] : ['top']}>
      <ScrollView
        onScroll={(e) => {
          trackScrollY(e.nativeEvent.contentOffset.y);
          handleScroll(e);
        }}
        scrollEventThrottle={16}
        {...webTouchHandlers}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
          />
        }
        contentContainerStyle={[styles.scroll, isDesktop && styles.scrollDesktop]}
        showsVerticalScrollIndicator={false}
      >
        {(pullOffset > 12 || refreshing) && (
          <View style={{ alignItems: 'center', paddingVertical: 8 }}>
            <ActivityIndicator size="small" color={colors.accent} />
          </View>
        )}
        <ResponsiveContainer style={styles.inner}>
          {/* Mobile Top Bar only */}
          {!isDesktop && (
            <View style={styles.topBar}>
              <View style={styles.brandWrap}>
                <BrandMark size={34} />
                <View>
                  <Text style={[styles.brandName, { color: colors.ink }]}>{t('app.name')}</Text>
                  <Text style={[styles.statusSub, { color: colors.muted }]}>
                    {isSupabaseLive ? 'Uzbekistan' : t('common.demoMode')}
                  </Text>
                </View>
              </View>
              <View style={styles.mobileActions}>
                <Pressable
                  onPress={(e) =>
                    toggleTheme({
                      x: e.nativeEvent.pageX,
                      y: e.nativeEvent.pageY,
                    })
                  }
                  style={[
                    styles.mobileThemeBtn,
                    { backgroundColor: colors.raised, borderColor: colors.line },
                  ]}
                >
                  <Ionicons
                    name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                    size={16}
                    color={colors.ink}
                  />
                </Pressable>
                <LanguageSwitcher />
              </View>
            </View>
          )}

          {/* Hero */}
          <View
            style={[
              styles.heroCard,
              isDesktop && styles.heroCardDesktop,
              { backgroundColor: colors.card, borderColor: colors.line },
              Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
            ]}
          >
            <View style={isDesktop ? styles.heroTextCol : undefined}>
              <Text style={[styles.heroTitle, isDesktop && styles.heroTitleDesktop, { color: colors.ink }]}>
                {t('home.heroTitle')}
              </Text>
              {isDesktop && (
                <Text style={[styles.heroSub, { color: colors.muted }]}>{t('home.heroSubtitle')}</Text>
              )}
              {isDesktop ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: colors.raised,
                      borderColor: colors.line,
                      borderWidth: 1,
                      borderRadius: 9999,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                    }}
                  >
                    <Ionicons name="shield-checkmark" size={13} color={colors.accent} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.ink }}>
                      {verifiedCount} {t('brand.trustVerified')}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: colors.raised,
                      borderColor: colors.line,
                      borderWidth: 1,
                      borderRadius: 9999,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                    }}
                  >
                    <Ionicons name="sparkles" size={13} color={colors.up} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.ink }}>
                      {t('brand.trustFree')}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: colors.raised,
                      borderColor: colors.line,
                      borderWidth: 1,
                      borderRadius: 9999,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                    }}
                  >
                    <Ionicons name="time-outline" size={13} color={colors.muted} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.ink }}>
                      {t('brand.trustFast')}
                    </Text>
                  </View>
                </View>
              ) : (
                <Text style={{ fontSize: 12.5, color: colors.muted, fontWeight: '500' }}>
                  {verifiedCount} {t('brand.trustVerified')} · {t('brand.trustFree')} · {t('brand.trustFast')}
                </Text>
              )}
            </View>
            <View
              style={[
                styles.searchBox,
                isDesktop && styles.searchBoxDesktop,
                { backgroundColor: colors.raised, borderColor: colors.line },
              ]}
            >
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput
                nativeID="search-providers"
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

          {/* Toast */}
          {Boolean(toast) && (
            <View
              style={[
                styles.toast,
                { backgroundColor: colors.upSoft, borderColor: colors.line },
              ]}
            >
              <Ionicons name="checkmark-circle" size={18} color={colors.up} />
              <Text style={[styles.toastText, { color: colors.up, flex: 1 }]}>{toast}</Text>
              <Pressable
                onPress={() => router.push('/requests')}
                style={{
                  backgroundColor: colors.accent,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 9999,
                }}
              >
                <Text style={{ color: colors.accentInk, fontSize: 12, fontWeight: '600' }}>
                  {t('common.viewOrder')}
                </Text>
              </Pressable>
            </View>
          )}

          {/* Category Cards Grid ("Qanday xizmat kerak?") */}
          <View style={styles.catSection}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                {t('brand.whatService')}
              </Text>
              <Pressable
                onPress={() => {
                  setSelectedCategory('all');
                  setQuery('');
                }}
              >
                <Text style={[styles.allProsLink, { color: colors.accent }]}>
                  {t('brand.allProsCount', { count: providers.length })}
                </Text>
              </Pressable>
            </View>

            <View style={styles.catGrid}>
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.key;
                const count = categoryCounts[cat.key] ?? 0;
                return (
                  <Pressable
                    key={cat.key}
                    onPress={() => setSelectedCategory(active ? 'all' : cat.key)}
                    style={({ pressed }) => [
                      styles.catCard,
                      {
                        width: isDesktop ? '32.4%' : '48.4%',
                        backgroundColor: active ? colors.card2 : colors.card,
                        borderColor: active ? colors.accent : colors.line,
                      },
                      Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
                      pressed && { opacity: 0.9, transform: [{ scale: 0.985 }] },
                    ]}
                  >
                    <View
                      style={[
                        styles.catIconBox,
                        { backgroundColor: `${cat.color}1A` },
                      ]}
                    >
                      <Ionicons
                        name={cat.icon as keyof typeof Ionicons.glyphMap}
                        size={20}
                        color={cat.color}
                      />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.catCardTitle, { color: colors.ink }]} numberOfLines={1}>
                        {t(`categories.${cat.key}`)}
                      </Text>
                      <Text style={[styles.catCardSub, { color: colors.muted }]} numberOfLines={1}>
                        {t('brand.prosCountUnit', { count })}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Compact Location & Filter Toolbar */}
          <View style={isDesktop ? styles.filterRowDesktop : styles.filterColMobile}>

            {!isDesktop ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Pressable
                  onPress={() => setMobileFiltersOpen(true)}
                  style={[
                    styles.selectPill,
                    {
                      backgroundColor: activeFilterCount > 0 ? colors.accent : colors.card,
                      borderColor: activeFilterCount > 0 ? colors.accent : colors.line,
                    },
                  ]}
                >
                  <Ionicons
                    name="options-outline"
                    size={15}
                    color={activeFilterCount > 0 ? colors.accentInk : colors.ink}
                  />
                  <Text
                    style={[
                      styles.selectPillText,
                      { color: activeFilterCount > 0 ? colors.accentInk : colors.ink },
                    ]}
                  >
                    {t('brand.filtersBtn')}
                    {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                  </Text>
                </Pressable>

                {(activeFilterCount > 0 || selectedCategory !== 'all' || query.length > 0) && (
                  <Pressable
                    onPress={() => {
                      setSelectedRegion('all');
                      setSelectedDistrict('all');
                      setSelectedCategory('all');
                      setAvailableOnly(false);
                      setNearbySort(false);
                      setQuery('');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.resetFilters')}
                    hitSlop={10}
                    style={[styles.resetPill, { backgroundColor: colors.well }]}
                  >
                    <Ionicons name="close" size={14} color={colors.ink} />
                  </Pressable>
                )}
              </View>
            ) : (
              <View style={styles.locationGroup}>
              <Pressable
                onPress={() => setPickerKind('region')}
                style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
                  styles.selectPill,
                  {
                    backgroundColor:
                      selectedRegion !== 'all'
                        ? colors.accent
                        : hovered
                          ? colors.card2
                          : colors.card,
                    borderColor:
                      selectedRegion !== 'all'
                        ? colors.accent
                        : hovered
                          ? colors.line2
                          : colors.line,
                  },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}
              >
                <Ionicons
                  name="location-outline"
                  size={15}
                  color={selectedRegion !== 'all' ? colors.accentInk : colors.muted}
                />
                <Text
                  style={[
                    styles.selectPillText,
                    { color: selectedRegion !== 'all' ? colors.accentInk : colors.ink },
                  ]}
                  numberOfLines={1}
                >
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
                style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
                  styles.selectPill,
                  {
                    backgroundColor:
                      selectedDistrict !== 'all'
                        ? colors.accent
                        : hovered
                          ? colors.card2
                          : colors.card,
                    borderColor:
                      selectedDistrict !== 'all'
                        ? colors.accent
                        : hovered
                          ? colors.line2
                          : colors.line,
                  },
                  pressed && { transform: [{ scale: 0.97 }] },
                ]}
              >
                <Text
                  style={[
                    styles.selectPillText,
                    { color: selectedDistrict !== 'all' ? colors.accentInk : colors.ink },
                  ]}
                  numberOfLines={1}
                >
                  {districtLabel}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={14}
                  color={selectedDistrict !== 'all' ? colors.accentInk : colors.muted}
                />
              </Pressable>

              <Pressable
                onPress={() => setAvailableOnly((prev) => !prev)}
                style={[
                  styles.selectPill,
                  {
                    backgroundColor: availableOnly ? colors.accent : colors.card,
                    borderColor: availableOnly ? colors.accent : colors.line,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.selectPillText,
                    { color: availableOnly ? colors.accentInk : colors.ink },
                  ]}
                  numberOfLines={1}
                >
                  {t('common.availableOnly')}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleNearbyToggle}
                style={[
                  styles.selectPill,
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
                <Text
                  style={[
                    styles.selectPillText,
                    { color: nearbySort ? colors.accentInk : colors.ink },
                  ]}
                  numberOfLines={1}
                >
                  {locating ? t('v1.locating') : t('v1.nearbySort')}
                </Text>
              </Pressable>

              {(selectedRegion !== 'all' || selectedDistrict !== 'all' || availableOnly || nearbySort || selectedCategory !== 'all' || query.length > 0) && (
                <Pressable
                  onPress={() => {
                    setSelectedRegion('all');
                    setSelectedDistrict('all');
                    setSelectedCategory('all');
                    setAvailableOnly(false);
                    setQuery('');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.resetFilters')}
                  hitSlop={10}
                  style={[styles.resetPill, { backgroundColor: colors.well }]}
                >
                  <Ionicons name="close" size={14} color={colors.ink} />
                </Pressable>
              )}
            </View>
            )}
          </View>

          {/* Promo Banners */}
          <PromoBanners onBrowsePros={() => setAvailableOnly(false)} />

          {/* Section Header */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>{t('home.nearbyPros')}</Text>
            <Text style={[styles.resultsCount, { color: colors.muted }]}>
              {t('home.resultsCount', { count: filtered.length })}
            </Text>
          </View>

          {/* Provider List / Responsive Grid */}
          {loading ? (
            <View style={[styles.grid, !isDesktop && styles.gridMobile]}>
              {[0, 1, 2, 3].map((idx) => (
                <View key={idx} style={{ width: cardWidthPercent }}>
                  <SkeletonCard compact={!isDesktop} />
                </View>
              ))}
            </View>
          ) : filtered.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.line },
                Platform.OS === 'web' ? { boxShadow: colors.cardShadow } : undefined,
              ]}
            >
              <Ionicons name="search-outline" size={32} color={colors.muted} />
              <Text style={[styles.emptyTitle, { color: colors.ink }]}>{t('home.emptyTitle')}</Text>
              <Text style={[styles.emptySub, { color: colors.muted }]}>{t('home.emptySubtitle')}</Text>
              <Pressable
                onPress={() => {
                  setQuery('');
                  setSelectedCategory('all');
                  setSelectedRegion('all');
                  setSelectedDistrict('all');
                  setAvailableOnly(false);
                }}
                style={{
                  marginTop: 8,
                  backgroundColor: colors.accent,
                  paddingHorizontal: 18,
                  paddingVertical: 10,
                  borderRadius: 9999,
                }}
              >
                <Text style={{ color: colors.accentInk, fontSize: 13.5, fontWeight: '600' }}>
                  {t('common.resetFilters')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={[styles.grid, !isDesktop && styles.gridMobile]}>
              {visibleProviders.map((item) => {
                const dist =
                  userCoords && item.latitude != null && item.longitude != null
                    ? getDistanceKm(
                        userCoords.latitude,
                        userCoords.longitude,
                        item.latitude,
                        item.longitude
                      )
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

          {hasMoreProviders && (
            <Pressable
              onPress={loadMoreProviders}
              style={{
                alignSelf: 'center',
                paddingHorizontal: 18,
                paddingVertical: 10,
                borderRadius: 9999,
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.line,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink }}>
                +10 ({filtered.length - visibleProviders.length})
              </Text>
            </Pressable>
          )}

          {reviews.length > 0 && (
            <View style={{ gap: 10, marginTop: 8 }}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                  {t('providerDetail.reviewsTitle')}
                </Text>
                <Pressable
                  onPress={() => router.push('/reviews')}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                >
                  <Text style={[styles.resultsCount, { color: colors.ink, fontWeight: '600' }]}>
                    {t('v1.allReviews')}
                  </Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.ink} />
                </Pressable>
              </View>
              <ReviewCarousel
                reviews={reviews.slice(0, 4)}
                providers={providers}
                onPressProvider={(id) => router.push(`/provider/${id}`)}
              />
            </View>
          )}

          {/* How It Works (3 Steps) */}
          <View style={{ gap: 10, marginTop: 12 }}>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>
              {t('brand.howTitle')}
            </Text>
            <View style={{ flexDirection: isDesktop ? 'row' : 'column', gap: 10 }}>
              {[
                { icon: 'search-outline' as const, title: t('brand.howStep1Title'), desc: t('brand.howStep1Desc') },
                { icon: 'calendar-outline' as const, title: t('brand.howStep2Title'), desc: t('brand.howStep2Desc') },
                { icon: 'chatbubbles-outline' as const, title: t('brand.howStep3Title'), desc: t('brand.howStep3Desc') },
              ].map((step) => (
                <View
                  key={step.title}
                  style={{
                    flex: isDesktop ? 1 : undefined,
                    backgroundColor: colors.card,
                    borderColor: colors.line,
                    borderWidth: 1,
                    borderRadius: 20,
                    padding: 16,
                    gap: 6,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 10,
                      backgroundColor: colors.well,
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Ionicons name={step.icon} size={17} color={colors.accent} />
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.ink }}>
                    {step.title}
                  </Text>
                  <Text style={{ fontSize: 13, lineHeight: 19, color: colors.muted }}>
                    {step.desc}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* FAQ */}
          <View style={{ gap: 8, marginTop: 10 }}>
            <Text style={[styles.sectionTitle, { color: colors.ink }]}>
              {t('brand.faqTitle')}
            </Text>
            {[
              { q: t('brand.faq1Q'), a: t('brand.faq1A') },
              { q: t('brand.faq2Q'), a: t('brand.faq2A') },
              { q: t('brand.faq3Q'), a: t('brand.faq3A') },
            ].map((item, idx) => {
              const open = openFaqIdx === idx;
              return (
                <Pressable
                  key={item.q}
                  onPress={() => setOpenFaqIdx(open ? null : idx)}
                  style={{
                    backgroundColor: colors.card,
                    borderColor: colors.line,
                    borderWidth: 1,
                    borderRadius: 16,
                    padding: 14,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <Text style={{ flex: 1, fontSize: 14.5, fontWeight: '700', color: colors.ink }}>
                      {item.q}
                    </Text>
                    <Ionicons
                      name={open ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={colors.muted}
                    />
                  </View>
                  {open && (
                    <Text style={{ fontSize: 13.5, lineHeight: 20, color: colors.muted }}>
                      {item.a}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>

          <WebFooter />
        </ResponsiveContainer>
      </ScrollView>

      {/* Mobile Filter Drawer Modal */}
      <Modal
        visible={mobileFiltersOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMobileFiltersOpen(false)}
      >
        <Pressable
          style={styles.pickerBackdrop}
          onPress={() => setMobileFiltersOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.pickerCard,
              { backgroundColor: colors.card, borderColor: colors.line, gap: 10 },
            ]}
          >
            <View style={[styles.pickerHeader, { borderBottomColor: colors.line }]}>
              <Text style={[styles.pickerTitle, { color: colors.ink }]}>
                {t('brand.filtersBtn')}
              </Text>
              <Pressable onPress={() => setMobileFiltersOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setMobileFiltersOpen(false);
                setPickerKind('region');
              }}
              style={[styles.pickerOption, { backgroundColor: colors.raised, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
            >
              <Text style={[styles.pickerOptionText, { color: colors.ink }]}>{regionLabel}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={() => {
                setMobileFiltersOpen(false);
                setPickerKind('district');
              }}
              style={[styles.pickerOption, { backgroundColor: colors.raised, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
            >
              <Text style={[styles.pickerOptionText, { color: colors.ink }]}>{districtLabel}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </Pressable>

            <Pressable
              onPress={() => setAvailableOnly((prev) => !prev)}
              style={[
                styles.pickerOption,
                {
                  backgroundColor: availableOnly ? colors.accent : colors.raised,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                },
              ]}
            >
              <Text style={[styles.pickerOptionText, { color: availableOnly ? colors.accentInk : colors.ink }]}>
                {t('common.availableOnly')}
              </Text>
              <Ionicons
                name={availableOnly ? 'checkmark-circle' : 'ellipse-outline'}
                size={18}
                color={availableOnly ? colors.accentInk : colors.muted}
              />
            </Pressable>

            <Pressable
              onPress={handleNearbyToggle}
              style={[
                styles.pickerOption,
                {
                  backgroundColor: nearbySort ? colors.accent : colors.raised,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                },
              ]}
            >
              <Text style={[styles.pickerOptionText, { color: nearbySort ? colors.accentInk : colors.ink }]}>
                {locating ? t('v1.locating') : t('v1.nearbySort')}
              </Text>
              <Ionicons
                name="navigate-outline"
                size={18}
                color={nearbySort ? colors.accentInk : colors.muted}
              />
            </Pressable>

            <Pressable
              onPress={() => setMobileFiltersOpen(false)}
              style={{
                backgroundColor: colors.accent,
                borderRadius: 9999,
                paddingVertical: 12,
                alignItems: 'center',
                marginTop: 4,
              }}
            >
              <Text style={{ color: colors.accentInk, fontSize: 14, fontWeight: '700' }}>
                {t('home.resultsCount', { count: filtered.length })}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Clean Region / District Picker Modal */}
      <Modal
        visible={pickerKind !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerKind(null)}
      >
        <Pressable style={styles.pickerBackdrop} onPress={() => setPickerKind(null)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.pickerCard,
              { backgroundColor: colors.card, borderColor: colors.line },
            ]}
          >
            <View style={[styles.pickerHeader, { borderBottomColor: colors.line }]}>
              <Text style={[styles.pickerTitle, { color: colors.ink }]}>
                {pickerKind === 'region' ? t('common.region') : t('common.district')}
              </Text>
              <Pressable
                onPress={() => setPickerKind(null)}
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                hitSlop={10}
              >
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
              {pickerKind === 'region' ? (
                <>
                  <Pressable
                    onPress={() => {
                      setSelectedRegion('all');
                      setSelectedDistrict('all');
                      setPickerKind(null);
                    }}
                    style={[
                      styles.pickerOption,
                      selectedRegion === 'all' && { backgroundColor: colors.accent },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        { color: selectedRegion === 'all' ? colors.accentInk : colors.ink },
                      ]}
                    >
                      {t('common.allRegions')}
                    </Text>
                  </Pressable>
                  {REGIONS.map((r) => {
                    const active = selectedRegion === r.id;
                    return (
                      <Pressable
                        key={r.id}
                        onPress={() => {
                          setSelectedRegion(r.id);
                          setSelectedDistrict('all');
                          setPickerKind(null);
                        }}
                        style={[
                          styles.pickerOption,
                          active && { backgroundColor: colors.accent },
                        ]}
                      >
                        <Text
                          style={[
                            styles.pickerOptionText,
                            { color: active ? colors.accentInk : colors.ink },
                          ]}
                        >
                          {r.name[lang]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </>
              ) : (
                <>
                  <Pressable
                    onPress={() => {
                      setSelectedDistrict('all');
                      setPickerKind(null);
                    }}
                    style={[
                      styles.pickerOption,
                      selectedDistrict === 'all' && { backgroundColor: colors.accent },
                    ]}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        { color: selectedDistrict === 'all' ? colors.accentInk : colors.ink },
                      ]}
                    >
                      {t('common.allDistricts')}
                    </Text>
                  </Pressable>
                  {availableDistricts.map((d) => {
                    const active = selectedDistrict === d.id;
                    return (
                      <Pressable
                        key={d.id}
                        onPress={() => {
                          setSelectedDistrict(d.id);
                          setPickerKind(null);
                        }}
                        style={[
                          styles.pickerOption,
                          active && { backgroundColor: colors.accent },
                        ]}
                      >
                        <Text
                          style={[
                            styles.pickerOptionText,
                            { color: active ? colors.accentInk : colors.ink },
                          ]}
                        >
                          {d.name[lang]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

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
        onSuccess={() => {
          setToast(t('booking.submitSuccess'));
          setTimeout(() => setToast(''), 4000);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 96 },
  scrollDesktop: { paddingHorizontal: 28, paddingTop: 10, paddingBottom: 56 },
  inner: { gap: 16 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: { fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
  statusSub: { fontSize: 11 },
  mobileActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mobileThemeBtn: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    gap: 10,
  },
  heroCardDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    gap: 24,
  },
  heroTextCol: { flex: 1, gap: 6 },
  heroTitle: { fontSize: 22, fontWeight: '700', lineHeight: 28, letterSpacing: -0.4 },
  heroTitleDesktop: { fontSize: 28, lineHeight: 34 },
  heroSub: { fontSize: 14, lineHeight: 20 },
  searchBox: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 9999,
    paddingHorizontal: 16,
    minHeight: 46,
  },
  searchBoxDesktop: { marginTop: 0, width: 380 },
  searchInput: { flex: 1, fontSize: 14.5, paddingVertical: 10 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
  },
  toastText: { fontSize: 13.5, fontWeight: '600' },
  filterRowDesktop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  filterColMobile: { gap: 10 },
  chipsRow: { alignItems: 'center' },
  catOuterCapsule: {
    borderRadius: 9999,
    borderWidth: 1,
    overflow: 'hidden',
    maxWidth: '100%',
    alignSelf: 'flex-start',
  },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, flex: 1 },
  catSegWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 9999,
    padding: 4,
    gap: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 9999,
    paddingHorizontal: 13,
    height: 34,
  },
  catChipText: { fontSize: 13, fontWeight: '600' },
  locationGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  selectPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 9999,
    paddingHorizontal: 13,
    height: 36,
    maxWidth: '100%',
  },
  selectPillText: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  resetPill: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  resultsCount: { fontSize: 13, fontWeight: '500' },
  catSection: { gap: 10 },
  allProsLink: { fontSize: 13.5, fontWeight: '700' },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  catCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  catIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catCardTitle: { fontSize: 14, fontWeight: '700' },
  catCardSub: { fontSize: 12 },
  list: { gap: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  gridMobile: { gap: 10, justifyContent: 'space-between' },
  emptyCard: {
    borderRadius: 24,
    padding: 36,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13.5, textAlign: 'center' },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  pickerTitle: { fontSize: 17, fontWeight: '700' },
  pickerOption: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    marginVertical: 2,
  },
  pickerOptionText: { fontSize: 14.5, fontWeight: '600' },
});
