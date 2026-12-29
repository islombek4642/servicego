import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BottomDrawer } from '@/components/BottomDrawer';
import { formatUzs } from '@/components/ProviderCard';
import { useResponsive } from '@/hooks/useResponsive';
import { trackEvent } from '@/lib/analytics';
import { useI18n } from '@/lib/i18n';
import { getDistrictLabel } from '@/lib/locations';
import { getCategoryLabel } from '@/lib/mockData';
import { openPhoneCall } from '@/lib/phone';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { Provider } from '@/lib/types';

interface BookingModalProps {
  visible: boolean;
  provider: Provider | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function BookingModal({ visible, provider, onClose, onSuccess }: BookingModalProps) {
  const router = useRouter();
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const { createRequest, sendOrderMessage, requests, session } = useAppData();
  const [submitting, setSubmitting] = useState(false);

  if (!provider) return null;

  const startChat = async (initialMessage?: string) => {
    setSubmitting(true);
    try {
      const userThreads = requests.filter(
        (r) => r.providerId === provider.id && (r.clientId === session.id || session.isDemo)
      );
      let targetId: string | undefined =
        userThreads.find((r) => r.status !== 'cancelled' && r.status !== 'completed')?.id ??
        userThreads[0]?.id;

      if (!targetId) {
        const created = await createRequest({
          providerId: provider.id,
          providerName: provider.fullName,
          category: provider.category,
          title: `${getCategoryLabel(provider.category, t)} — ${provider.fullName}`,
          description: '',
          district: provider.district,
          address: '-',
          clientPhone: session.email || '-',
          preferredDate: 'Chat',
        });
        targetId = created?.id;
        trackEvent('booking_submitted', {
          category: provider.category,
          district: provider.district,
        });
      }

      if (targetId && initialMessage) {
        await sendOrderMessage(targetId, initialMessage);
      }

      onSuccess?.();
      onClose();
      if (targetId) {
        router.push(`/requests?chatId=${targetId}` as Href);
      } else {
        router.push('/requests' as Href);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const quickPrompts = [
    t('brand.chatQuick1'),
    t('brand.chatQuick2'),
    t('brand.chatQuick3'),
  ];

  return (
    <BottomDrawer
      visible={visible}
      onClose={onClose}
      isDesktop={isDesktop}
      header={
        <View style={[styles.header, { borderBottomColor: colors.line }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.ink }]}>{provider.fullName}</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              {getCategoryLabel(provider.category, t)} · {getDistrictLabel(provider.district, lang)} ·{' '}
              {formatUzs(provider.hourlyRateUzs)} {t('common.currency')} {t('common.perHour')}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.cancel')}
            hitSlop={8}
            style={[styles.closeBtn, { backgroundColor: colors.well }]}
          >
            <Ionicons name="close" size={22} color={colors.ink} />
          </Pressable>
        </View>
      }
    >
      <View style={styles.body}>
        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => startChat()}
            disabled={submitting}
            style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.accentInk} />
            <Text style={[styles.primaryBtnText, { color: colors.accentInk }]}>
              {submitting ? t('common.loading') : t('brand.quickChat')}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              trackEvent('call_tapped', { provider_id: provider.id });
              openPhoneCall(provider.phone);
            }}
            style={[styles.secondaryBtn, { backgroundColor: colors.well }]}
          >
            <Ionicons name="call-outline" size={18} color={colors.ink} />
            <Text style={[styles.secondaryBtnText, { color: colors.ink }]}>
              {t('common.call')}
            </Text>
          </Pressable>
        </View>

        <View style={styles.quickList}>
          {quickPrompts.map((prompt) => (
            <Pressable
              key={prompt}
              disabled={submitting}
              onPress={() => startChat(prompt)}
              style={[
                styles.quickChip,
                { backgroundColor: colors.raised, borderColor: colors.line },
              ]}
            >
              <Text style={[styles.quickChipText, { color: colors.ink }]}>{prompt}</Text>
              <Ionicons name="send" size={13} color={colors.accent} />
            </Pressable>
          ))}
        </View>
      </View>
    </BottomDrawer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  title: { fontSize: 18, fontWeight: '700' },
  subtitle: { fontSize: 13, marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  body: {
    gap: 14,
    paddingTop: 14,
    paddingBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    borderRadius: 9999,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  secondaryBtn: {
    borderRadius: 9999,
    paddingVertical: 13,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  secondaryBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  quickList: {
    gap: 8,
  },
  quickChip: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  quickChipText: {
    fontSize: 13.5,
    fontWeight: '600',
    flex: 1,
  },
});
