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
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { findRegionByDistrict, getDistrictsByRegion, REGIONS } from '@/lib/locations';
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
  const { lang, t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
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
        <View
          style={[
            styles.sheet,
            isDesktop && styles.sheetDesktop,
            { backgroundColor: colors.card, borderColor: colors.line, borderWidth: 1 },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.line }]}>
            <View>
              <Text style={[styles.title, { color: colors.ink }]}>{t('booking.modalTitle')}</Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>
                {t('booking.providerLabel')}: {provider.fullName}
              </Text>
            </View>
            <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: colors.well }]}>
              <Ionicons name="close" size={22} color={colors.ink} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('booking.issueTitle')} *</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={t('booking.issueTitlePlaceholder')}
                placeholderTextColor={colors.muted}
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

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('common.region')}</Text>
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
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.accent : colors.raised,
                          borderColor: active ? colors.accent : colors.line,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.accentInk : colors.muted },
                        ]}
                      >
                        {r.name[lang]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('common.district')}</Text>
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
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active ? colors.accent : colors.raised,
                          borderColor: active ? colors.accent : colors.line,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.accentInk : colors.muted },
                        ]}
                      >
                        {d.name[lang]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t('booking.address')} *</Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder={t('booking.addressPlaceholder')}
                placeholderTextColor={colors.muted}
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
                style={[
                  styles.input,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
              />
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
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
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
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  sheetDesktop: {
    maxWidth: 560,
    borderRadius: 24,
    padding: 24,
  },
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
