import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeMode } from '@/lib/theme';

export interface SelectOption {
  key: string;
  label: string;
}

interface SelectFieldProps {
  label: string;
  placeholder: string;
  value: string;
  options: SelectOption[];
  onChange: (key: string) => void;
  disabled?: boolean;
  required?: boolean;
}

export function SelectField({
  label,
  placeholder,
  value,
  options,
  onChange,
  disabled = false,
  required = false,
}: SelectFieldProps) {
  const { colors } = useThemeMode();
  const [open, setOpen] = useState(false);

  const selectedLabel = options.find((o) => o.key === value)?.label;

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.ink }]}>
        {label}
        {required ? ' *' : ''}
      </Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
          styles.trigger,
          {
            backgroundColor: colors.raised,
            borderColor: hovered && !disabled ? colors.line2 : colors.line,
            opacity: disabled ? 0.5 : 1,
          },
          pressed && !disabled && { transform: [{ scale: 0.99 }] },
        ]}
      >
        <Text
          style={[
            styles.triggerText,
            { color: selectedLabel ? colors.ink : colors.muted },
          ]}
          numberOfLines={1}
        >
          {selectedLabel ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colors.muted} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalCard,
              { backgroundColor: colors.card, borderColor: colors.line },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: colors.line }]}>
              <Text style={[styles.modalTitle, { color: colors.ink }]}>{label}</Text>
              <Pressable onPress={() => setOpen(false)}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
              {options.map((opt) => {
                const active = opt.key === value;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      onChange(opt.key);
                      setOpen(false);
                    }}
                    style={[
                      styles.option,
                      active && { backgroundColor: colors.accent },
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        { color: active ? colors.accentInk : colors.ink },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {active && (
                      <Ionicons name="checkmark" size={16} color={colors.accentInk} />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600' },
  trigger: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  triggerText: { fontSize: 14.5, flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    marginVertical: 2,
  },
  optionText: { fontSize: 14.5, fontWeight: '600' },
});

