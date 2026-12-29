import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';
import { useAppData } from '@/lib/store';
import { useThemeMode } from '@/lib/theme';

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
  onAuthenticated?: () => void;
}

export function AuthModal({ visible, onClose, onAuthenticated }: AuthModalProps) {
  const router = useRouter();
  const { t } = useI18n();
  const { isDesktop } = useResponsive();
  const { colors } = useThemeMode();
  const { signIn, signUp } = useAppData();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim() || (mode === 'signup' && !fullName.trim())) {
      setError(t('booking.submitError'));
      return;
    }
    if (mode === 'signup' && !acceptedTerms) {
      setError(t('legal.mustAgree'));
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const err =
        mode === 'signin'
          ? await signIn(email.trim(), password)
          : await signUp(email.trim(), password, fullName.trim());
      if (err) {
        setError(err);
        return;
      }
      onClose();
      onAuthenticated?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isDesktop ? 'fade' : 'slide'}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, isDesktop && styles.backdropDesktop]}
      >
        <View
          style={[
            styles.card,
            isDesktop && styles.cardDesktop,
            { backgroundColor: colors.card, borderColor: colors.line },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: colors.line }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.ink }]}>
                {t('profile.signInRequired')}
              </Text>
              <Text style={[styles.sub, { color: colors.muted }]}>
                {t('profile.signInRequiredSub')}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: colors.well }]}
            >
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.modeTabs}>
            <Pressable
              onPress={() => {
                setMode('signin');
                setError('');
              }}
              style={[
                styles.modeTab,
                {
                  backgroundColor: mode === 'signin' ? colors.accent : colors.raised,
                  borderColor: mode === 'signin' ? colors.accent : colors.line,
                },
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  { color: mode === 'signin' ? colors.accentInk : colors.muted },
                ]}
              >
                {t('profile.signIn')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMode('signup');
                setError('');
              }}
              style={[
                styles.modeTab,
                {
                  backgroundColor: mode === 'signup' ? colors.accent : colors.raised,
                  borderColor: mode === 'signup' ? colors.accent : colors.line,
                },
              ]}
            >
              <Text
                style={[
                  styles.modeText,
                  { color: mode === 'signup' ? colors.accentInk : colors.muted },
                ]}
              >
                {t('profile.signUp')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.form}>
            {mode === 'signup' && (
              <TextInput
                nativeID="auth-fullname"
                value={fullName}
                onChangeText={setFullName}
                placeholder={t('profile.fullName')}
                placeholderTextColor={colors.muted}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                style={[
                  styles.input,
                  { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
                ]}
              />
            )}
            <TextInput
              nativeID="auth-email"
              value={email}
              onChangeText={setEmail}
              placeholder={t('profile.email')}
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              style={[
                styles.input,
                { backgroundColor: colors.raised, borderColor: colors.line, color: colors.ink },
              ]}
            />
            <View
              style={[
                styles.passwordWrap,
                { backgroundColor: colors.raised, borderColor: colors.line },
              ]}
            >
              <TextInput
                nativeID="auth-password"
                value={password}
                onChangeText={setPassword}
                placeholder={t('profile.password')}
                placeholderTextColor={colors.muted}
                secureTextEntry={!showPassword}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                style={[styles.passwordInput, { color: colors.ink }]}
              />
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeBtn}
                accessibilityLabel="Toggle password visibility"
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.muted}
                />
              </Pressable>
            </View>

            {Boolean(error) && (
              <Text style={[styles.errorText, { color: colors.down }]}>{error}</Text>
            )}

            {mode === 'signup' && (
              <View style={{ gap: 6 }}>
                <Pressable
                  onPress={() => setAcceptedTerms((prev) => !prev)}
                  style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}
                >
                  <Ionicons
                    name={acceptedTerms ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={acceptedTerms ? colors.accent : colors.muted}
                    style={{ marginTop: 1 }}
                  />
                  <Text style={{ flex: 1, fontSize: 12.5, color: colors.muted, lineHeight: 18 }}>
                    {t('legal.agreeNote')}
                  </Text>
                </Pressable>
                <View style={{ flexDirection: 'row', gap: 12, paddingLeft: 30 }}>
                  <Pressable
                    onPress={() => {
                      onClose();
                      router.push('/legal/terms' as Href);
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.accent }}>
                      {t('legal.terms')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      onClose();
                      router.push('/legal/privacy' as Href);
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.accent }}>
                      {t('legal.privacy')}
                    </Text>
                  </Pressable>
                </View>
              </View>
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
                {submitting
                  ? t('common.loading')
                  : mode === 'signin'
                    ? t('profile.signIn')
                    : t('profile.signUp')}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  backdropDesktop: {
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 22,
    gap: 14,
  },
  cardDesktop: {
    borderRadius: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, fontWeight: '700' },
  sub: { fontSize: 13, lineHeight: 18, marginTop: 3 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeTabs: { flexDirection: 'row', gap: 8 },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9999,
    alignItems: 'center',
    borderWidth: 1,
  },
  modeText: { fontSize: 13, fontWeight: '600' },
  form: { gap: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  eyeBtn: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: { fontSize: 13 },
  submitBtn: {
    borderRadius: 9999,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { fontSize: 14.5, fontWeight: '700' },
});

