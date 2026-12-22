import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { THEME } from '@/constants/theme';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { findRegionByDistrict, getDistrictsByRegion, REGIONS } from '@/lib/locations';
import { useAppData } from '@/lib/store';
import type { DistrictKey, Provider } from '@/lib/types';

interface BookingModalProps {
  visible: boolean;
  provider: Provider | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function BookingModal({ visible, provider, onClose, onSuccess }: BookingModalProps) {
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { createRequest } = useAppData();

  const initialRegion =
    (provider ? findRegionByDistrict(provider.district)?.id : undefined) ?? 'toshkent_shahar';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [regionId, setRegionId] = useState(initialRegion);
  const [district, setDistrict] = useState<DistrictKey>(provider?.district ?? 'chilonzor');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!provider) return null;

  const handleSubmit = async () => {
    if (!title.trim() || !address.trim() || !phone.trim()) {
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
      });
      setTitle('');
      setDescription('');
      setAddress('');
      setPhone('');
      setPreferredDate('');
      onClose();
      onSuccess?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType={isDesktop ? 'fade' : 'slide'}
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, isDesktop && styles.backdropDesktop]}
      >
        <View style={[styles.sheet, isDesktop && styles.sheetDesktop]}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{t('booking.modalTitle')}</Text>
              <Text style={styles.subtitle}>
                {t('booking.providerLabel')}: {provider.fullName}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={THEME.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
            <View style={styles.field}>
              <Text style={styles.label}>{t('booking.issueTitle')} *</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t('booking.issueTitlePlaceholder')}
                placeholderTextColor={THEME.textMuted}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>{t('booking.description')}</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={t('booking.descriptionPlaceholder')}
                placeholderTextColor={THEME.textMuted}
                style={[styles.input, styles.textArea]}
                multiline
                numberOfLines={3}
              />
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
              <Text style={styles.label}>{t('booking.address')} *</Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder={t('booking.addressPlaceholder')}
                placeholderTextColor={THEME.textMuted}
                style={styles.input}
              />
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
              <Text style={styles.label}>{t('booking.preferredDate')}</Text>
              <TextInput
                value={preferredDate}
                onChangeText={setPreferredDate}
                placeholder={t('booking.preferredDatePlaceholder')}
                placeholderTextColor={THEME.textMuted}
                style={styles.input}
              />
            </View>

            {Boolean(error) && <Text style={styles.errorText}>{error}</Text>}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            >
              <Text style={styles.submitText}>
                {submitting ? t('common.loading') : t('common.submit')}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropDesktop: {
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '90%',
    backgroundColor: THEME.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  sheetDesktop: {
    maxWidth: 560,
    borderRadius: 20,
    padding: 24,
    shadowColor: THEME.shadowColor,
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: THEME.text,
  },
  subtitle: {
    fontSize: 13,
    color: THEME.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  form: {
    paddingTop: 16,
    paddingBottom: 24,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.text,
  },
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
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  chipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.bg,
  },
  chipActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '500',
    color: THEME.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  errorText: {
    color: THEME.danger,
    fontSize: 13,
    fontWeight: '500',
  },
  submitBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

