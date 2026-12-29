import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { formatUzs } from '@/components/ProviderCard';
import { ReviewCarousel } from '@/components/ReviewCarousel';
import { useI18n } from '@/lib/i18n';
import { getDistrictLabel } from '@/lib/locations';
import { getCategoryLabel } from '@/lib/mockData';
import { openPhoneCall } from '@/lib/phone';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { Provider } from '@/lib/types';

interface ProviderDetailDrawerProps {
  visible: boolean;
  provider: Provider | null;
  onClose: () => void;
  onContact: (provider: Provider) => void;
}

export function ProviderDetailDrawer({
  visible,
  provider,
  onClose,
  onContact,
}: ProviderDetailDrawerProps) {
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { lang, t } = useI18n();
  const { colors } = useThemeMode();
  const { reviews } = useAppData();

  const initialHeight = Math.round(screenHeight * 0.68);
  const fullHeight = screenHeight;

  const [expanded, setExpanded] = useState(false);
  const sheetHeight = useRef(new Animated.Value(0)).current;
  const expandedRef = useRef(false);

  useEffect(() => {
    expandedRef.current = expanded;
  }, [expanded]);

  useEffect(() => {
    if (visible) {
      setExpanded(false);
      expandedRef.current = false;
      sheetHeight.setValue(0);
      Animated.timing(sheetHeight, {
        toValue: initialHeight,
        duration: 280,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: false,
      }).start();
    }
  }, [initialHeight, sheetHeight, visible]);

  const animateClose = () => {
    Animated.timing(sheetHeight, {
      toValue: 0,
      duration: 200,
      easing: Easing.bezier(0.4, 0, 1, 1),
      useNativeDriver: false,
    }).start(() => {
      onClose();
    });
  };

  const expandToFull = () => {
    setExpanded(true);
    expandedRef.current = true;
    Animated.timing(sheetHeight, {
      toValue: fullHeight,
      duration: 260,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !expandedRef.current,
      onMoveShouldSetPanResponder: (_, gesture) =>
        !expandedRef.current && Math.abs(gesture.dy) > 6,
      onPanResponderMove: (_, gesture) => {
        if (expandedRef.current) return;
        const nextH = Math.max(
          Math.round(initialHeight * 0.55),
          Math.min(fullHeight, initialHeight - gesture.dy)
        );
        sheetHeight.setValue(nextH);
      },
      onPanResponderRelease: (_, gesture) => {
        if (expandedRef.current) return;
        if (gesture.dy < -36 || gesture.vy < -0.4) {
          expandToFull();
          return;
        }
        if (gesture.dy > 90 || gesture.vy > 0.7) {
          animateClose();
          return;
        }
        Animated.spring(sheetHeight, {
          toValue: initialHeight,
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;

  const providerReviews = useMemo(
    () => (provider ? reviews.filter((r) => r.providerId === provider.id) : []),
    [provider, reviews]
  );

  if (!provider) return null;

  const bioText =
    typeof provider.bio === 'string'
      ? provider.bio
      : provider.bio[lang] ?? provider.bio.uz;

  const initials = provider.fullName
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={animateClose}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!expanded) animateClose();
          }}
        />
        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              backgroundColor: colors.card,
              borderColor: colors.line,
              borderTopLeftRadius: expanded ? 0 : 24,
              borderTopRightRadius: expanded ? 0 : 24,
              borderTopWidth: expanded ? 0 : 1,
              paddingTop: expanded ? insets.top : 0,
            },
          ]}
        >
          {/* Top Bar with Left Close Button + Drag Handle */}
          <View
            {...(!expanded ? panResponder.panHandlers : {})}
            style={[
              styles.topHeader,
              { borderBottomColor: colors.line },
              Platform.OS === 'web' && !expanded ? ({ touchAction: 'none' } as object) : undefined,
            ]}
          >
            <Pressable
              onPress={animateClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              hitSlop={10}
              style={[styles.closeBtn, { backgroundColor: colors.well }]}
            >
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>

            <View style={styles.handleCenter}>
              {!expanded && <View style={[styles.handleBar, { backgroundColor: colors.line2 }]} />}
            </View>

            {!expanded ? (
              <Pressable onPress={expandToFull} hitSlop={8} style={styles.expandBtn}>
                <Ionicons name="chevron-up" size={18} color={colors.muted} />
              </Pressable>
            ) : (
              <View style={{ width: 34 }} />
            )}
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollBody}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.profileHero}>
              {provider.avatarUrl ? (
                <Image
                  source={{ uri: provider.avatarUrl }}
                  style={[styles.avatar, { backgroundColor: colors.well }]}
                />
              ) : (
                <View style={[styles.avatar, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.avatarText, { color: colors.accentInk }]}>{initials}</Text>
                </View>
              )}
              <View style={styles.nameRow}>
                <Text style={[styles.name, { color: colors.ink }]}>{provider.fullName}</Text>
                {(provider.isVerified || provider.verificationStatus === 'verified') && (
                  <Ionicons name="checkmark-circle" size={18} color={colors.accent} />
                )}
              </View>
              <Text style={[styles.meta, { color: colors.muted }]}>
                {getCategoryLabel(provider.category, t)} · {getDistrictLabel(provider.district, lang)}
              </Text>
              <View style={styles.statsRow}>
                <View style={[styles.statPill, { backgroundColor: colors.raised }]}>
                  <Ionicons name="star" size={13} color={colors.warn} />
                  <Text style={[styles.statText, { color: colors.ink }]}>
                    {provider.ratingAvg.toFixed(1)} ({provider.reviewsCount})
                  </Text>
                </View>
                <View style={[styles.statPill, { backgroundColor: colors.raised }]}>
                  <Text style={[styles.statText, { color: colors.ink }]}>
                    {formatUzs(provider.hourlyRateUzs)} {t('common.currency')} {t('common.perHour')}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.sectionBox, { backgroundColor: colors.raised, borderColor: colors.line }]}>
              <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                {t('providerDetail.about')}
              </Text>
              <Text style={[styles.bio, { color: colors.muted }]}>{bioText}</Text>
              {provider.skills.length > 0 && (
                <View style={styles.skillsWrap}>
                  {provider.skills.map((skill) => (
                    <View key={skill} style={[styles.skillChip, { backgroundColor: colors.well }]}>
                      <Text style={[styles.skillText, { color: colors.ink }]}>{skill}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {Boolean(provider.portfolioUrls && provider.portfolioUrls.length > 0) && (
              <View style={{ gap: 8 }}>
                <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                  {t('v1.portfolioTitle')}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {provider.portfolioUrls?.map((uri, idx) => (
                    <Image
                      key={`${uri}-${idx}`}
                      source={{ uri }}
                      style={{ width: 120, height: 90, borderRadius: 12, backgroundColor: colors.well }}
                    />
                  ))}
                </ScrollView>
              </View>
            )}

            {providerReviews.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text style={[styles.sectionTitle, { color: colors.ink }]}>
                  {t('providerDetail.reviewsTitle')}
                </Text>
                <ReviewCarousel reviews={providerReviews} cardBackground={colors.raised} />
              </View>
            )}
          </ScrollView>

          {/* Bottom Actions */}
          <View
            style={[
              styles.bottomActions,
              {
                borderTopColor: colors.line,
                backgroundColor: colors.card,
                paddingBottom: Math.max(12, insets.bottom + 8),
              },
            ]}
          >
            <Pressable
              onPress={() => openPhoneCall(provider.phone)}
              style={[styles.callBtn, { backgroundColor: colors.well }]}
            >
              <Ionicons name="call-outline" size={17} color={colors.ink} />
              <Text style={[styles.callBtnText, { color: colors.ink }]}>{t('common.call')}</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onClose();
                onContact(provider);
              }}
              style={[styles.chatBtn, { backgroundColor: colors.accent }]}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={17} color={colors.accentInk} />
              <Text style={[styles.chatBtnText, { color: colors.accentInk }]}>
                {t('brand.quickChat')}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    borderWidth: 1,
    borderBottomWidth: 0,
    overflow: 'hidden',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  handleCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 9999,
  },
  expandBtn: {
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollBody: {
    padding: 16,
    gap: 14,
    paddingBottom: 24,
  },
  profileHero: {
    alignItems: 'center',
    gap: 6,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 19,
    fontWeight: '800',
  },
  meta: {
    fontSize: 13.5,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
    justifyContent: 'center',
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  statText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionBox: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  bio: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  skillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  skillChip: {
    borderRadius: 9999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  skillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bottomActions: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  callBtn: {
    borderRadius: 9999,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  callBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chatBtn: {
    flex: 1,
    borderRadius: 9999,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  chatBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
});
