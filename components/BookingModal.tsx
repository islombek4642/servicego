import React, { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BottomDrawer } from '@/components/BottomDrawer';
import { SelectField } from '@/components/SelectField';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { trackEvent } from '@/lib/analytics';
import { type GeoCoords, requestCurrentLocation } from '@/lib/geo';
import { getDistrictsByRegion, REGIONS } from '@/lib/locations';
import { pickAndUploadImage } from '@/lib/media';
import { getCategoryLabel } from '@/lib/mockData';
import { openPhoneCall } from '@/lib/phone';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';
import type { DistrictKey, Provider } from '@/lib/types';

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
  const { createRequest, requests, session } = useAppData();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [regionId, setRegionId] = useState('');
  const [district, setDistrict] = useState<DistrictKey>('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [issuePhotoUrl, setIssuePhotoUrl] = useState<string | null>(null);
  const [coords, setCoords] = useState<GeoCoords | null>(null);
  const [locating, setLocating] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!provider) return null;

  const handlePinLocation = async () => {
    setLocating(true);
    const loc = await requestCurrentLocation();
    setLocating(false);
    if (loc) setCoords(loc);
  };

  const handlePickPhoto = async () => {
    setUploadingPhoto(true);
    try {
      const url = await pickAndUploadImage('orders');
      if (url) setIssuePhotoUrl(url);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleQuickChat = async () => {
    setSubmitting(true);
    try {
      const existing = requests.find(
        (r) =>
          r.providerId === provider.id &&
          (r.clientId === session.id || session.isDemo) &&
          r.status !== 'cancelled' &&
          r.status !== 'completed'
      );
      if (existing) {
        onClose();
        router.push(`/requests?chatId=${existing.id}` as Href);
        return;
      }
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
      onClose();
      if (created) {
        router.push(`/requests?chatId=${created.id}` as Href);
      } else {
        router.push('/requests' as Href);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim() || !regionId || !district || !address.trim() || !phone.trim()) {
      setError(t('booking.submitError'));
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await createRequest({
        providerId: provider.id,
        providerName: provider.fullName,
        category: provider.category,
        title: title.trim(),
        description: description.trim(),
        district,
        address: address.trim(),
        clientPhone: phone.trim(),
        preferredDate: preferredDate.trim() || 'ASAP',
        latitude: coords?.latitude,
        longitude: coords?.longitude,
        issuePhotoUrl: issuePhotoUrl ?? undefined,
      });
      trackEvent('booking_submitted', {
        provider_id: provider.id,
        category: provider.category,
        district,
      });
      setTitle('');
      setDescription('');
      setAddress('');
      setPhone('');
      setPreferredDate('');
      setIssuePhotoUrl(null);
      setCoords(null);
      onClose();
      onSuccess?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomDrawer
      visible={visible}
      onClose={onClose}
      isDesktop={isDesktop}
      header={
        <View style={[styles.header, { borderBottomColor: colors.line }]}>
          <View>
            <Text style={[styles.title, { color: colors.ink }]}>{t('booking.modalTitle')}</Text>
            <Text style={[styles.subtitle, { color: colors.muted }]}>
              {t('booking.providerLabel')}: {provider.fullName}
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
      <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 8, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  onPress={handleQuickChat}
                  disabled={submitting}
                  style={{
                    flex: 1,
                    backgroundColor: colors.accent,
                    borderRadius: 9999,
                    paddingVertical: 11,
                    paddingHorizontal: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.accentInk} />
                  <Text style={{ color: colors.accentInk, fontSize: 13.5, fontWeight: '700' }}>
                    {t('brand.quickChat')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => openPhoneCall(provider.phone)}
                  style={{
                    backgroundColor: colors.well,
                    borderRadius: 9999,
                    paddingVertical: 11,
                    paddingHorizontal: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Ionicons name="call-outline" size={16} color={colors.ink} />
                  <Text style={{ color: colors.ink, fontSize: 13.5, fontWeight: '700' }}>
                    {t('common.call')}
                  </Text>
                </Pressable>
              </View>
              <Text style={{ fontSize: 12, color: colors.muted, textAlign: 'center' }}>
                {t('brand.quickOrForm')}
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('booking.issueTitle')} *</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t('booking.issueTitlePlaceholder')}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                style={[
                  styles.input,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('booking.description')}</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={t('booking.descriptionPlaceholder')}
                placeholderTextColor={colors.muted}
                style={[
                  styles.input,
                  styles.textArea,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
                multiline
                numberOfLines={3}
              />
            </View>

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
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={[styles.label, { color: colors.ink }]}>{t('booking.address')} *</Text>
                <Pressable
                  onPress={handlePinLocation}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                >
                  <Ionicons
                    name={coords ? 'checkmark-circle' : 'navigate-outline'}
                    size={14}
                    color={coords ? colors.up : colors.ink}
                  />
                  <Text style={{ fontSize: 12, fontWeight: '600', color: coords ? colors.up : colors.ink }}>
                    {locating
                      ? t('v1.locating')
                      : coords
                        ? t('v1.locationPinned')
                        : t('v1.pinLocation')}
                  </Text>
                </Pressable>
              </View>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder={t('booking.addressPlaceholder')}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                style={[
                  styles.input,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('common.phone')} *</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder={t('booking.phonePlaceholder')}
                placeholderTextColor={colors.muted}
                keyboardType="phone-pad"
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                style={[
                  styles.input,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('booking.preferredDate')}</Text>
              <TextInput
                value={preferredDate}
                onChangeText={setPreferredDate}
                placeholder={t('booking.preferredDatePlaceholder')}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                style={[
                  styles.input,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('v1.issuePhotoLabel')}</Text>
              {issuePhotoUrl ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Image
                    source={{ uri: issuePhotoUrl }}
                    style={{ width: 68, height: 68, borderRadius: 12, backgroundColor: colors.well }}
                  />
                  <Pressable
                    onPress={() => setIssuePhotoUrl(null)}
                    style={[styles.chip, { backgroundColor: colors.well, borderColor: colors.line }]}
                  >
                    <Text style={[styles.chipText, { color: colors.ink }]}>{t('v1.removePhoto')}</Text>
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={handlePickPhoto}
                  disabled={uploadingPhoto}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.raised,
                      borderColor: colors.line,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    },
                  ]}
                >
                  <Ionicons name="camera-outline" size={18} color={colors.muted} />
                  <Text style={{ fontSize: 13.5, color: colors.muted }}>
                    {uploadingPhoto ? t('common.loading') : t('v1.addIssuePhoto')}
                  </Text>
                </Pressable>
              )}
            </View>

            {Boolean(error) && (
              <Text style={[styles.errorText, { color: colors.down }]}>{error}</Text>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={[
                styles.submitBtn,
                { backgroundColor: colors.accent },
                submitting && { opacity: 0.7 },
              ]}
            >
              <Text style={[styles.submitText, { color: colors.accentInk }]}>
                {submitting ? t('common.loading') : t('common.submit')}
              </Text>
            </Pressable>
          </ScrollView>
    </BottomDrawer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '700' },
  subtitle: { fontSize: 13, marginTop: 2 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  form: { paddingTop: 16, paddingBottom: 24, gap: 14 },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  chipRow: { gap: 8, paddingVertical: 2 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9999, borderWidth: 1 },
  chipText: { fontSize: 13, fontWeight: '500' },
  errorText: { fontSize: 13, fontWeight: '500' },
  submitBtn: { borderRadius: 9999, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  submitText: { fontSize: 15, fontWeight: '700' },
});
