import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeMode } from '@/lib/theme';

export interface SegOption<T extends string> {
  key: T;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
}

interface SlidingSegmentedProps<T extends string> {
  options: SegOption<T>[];
  value: T;
  onChange: (next: T) => void;
  variant?: 'card' | 'muted';
  compact?: boolean;
  embedded?: boolean;
}

export function SlidingSegmented<T extends string>({
  options,
  value,
  onChange,
  variant = 'card',
  compact = false,
  embedded = false,
}: SlidingSegmentedProps<T>) {
  const { colors } = useThemeMode();
  const activeIdx = Math.max(0, options.findIndex((o) => o.key === value));
  const [layouts, setLayouts] = useState<Record<number, { x: number; width: number }>>({});
  const thumbX = useRef(new Animated.Value(4)).current;
  const thumbW = useRef(new Animated.Value(60)).current;
  const initialized = useRef(false);

  const pad = compact ? 3 : 4;
  const btnHeight = compact ? 28 : 34;

  useEffect(() => {
    const target = layouts[activeIdx];
    if (!target) return;
    if (!initialized.current) {
      thumbX.setValue(target.x);
      thumbW.setValue(target.width);
      initialized.current = true;
      return;
    }
    Animated.parallel([
      Animated.timing(thumbX, {
        toValue: target.x,
        duration: 200,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
        useNativeDriver: false,
      }),
      Animated.timing(thumbW, {
        toValue: target.width,
        duration: 200,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
        useNativeDriver: false,
      }),
    ]).start();
  }, [activeIdx, layouts, thumbW, thumbX]);

  const activeLayout = layouts[activeIdx];
  const bg = variant === 'muted' ? colors.segBg : colors.card;

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: embedded ? 'transparent' : bg,
          borderColor: embedded ? 'transparent' : colors.line,
          borderWidth: embedded ? 0 : 1,
          padding: pad,
        },
      ]}
      accessibilityRole="tablist"
    >
      {activeLayout &&
        (Platform.OS === 'web' ? (
          <View
            pointerEvents="none"
            style={[
              styles.thumb,
              {
                backgroundColor: colors.accent,
                top: pad,
                left: pad,
                height: btnHeight,
                width: activeLayout.width,
                transform: [{ translateX: activeLayout.x - pad }],
                transitionProperty: 'transform, width, background-color',
                transitionDuration: '260ms',
                transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              },
            ]}
          />
        ) : (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.thumb,
              {
                backgroundColor: colors.accent,
                top: pad,
                height: btnHeight,
                left: thumbX,
                width: thumbW,
              },
            ]}
          />
        ))}

      {options.map((opt, idx) => {
        const active = idx === activeIdx;
        return (
          <Pressable
            key={opt.key}
            onLayout={(e) => {
              const { x, width } = e.nativeEvent.layout;
              setLayouts((prev) =>
                prev[idx]?.x === x && prev[idx]?.width === width
                  ? prev
                  : { ...prev, [idx]: { x, width } }
              );
            }}
            onPress={() => onChange(opt.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.btn,
              {
                height: btnHeight,
                paddingHorizontal: compact ? 10 : 13,
              },
              pressed && { transform: [{ scale: 0.97 }] },
            ]}
          >
            {({ hovered }: { hovered?: boolean }) => (
              <View style={styles.btnInner}>
                {opt.icon && (
                  <Ionicons
                    name={opt.icon}
                    size={compact ? 13 : 14}
                    color={active ? colors.accentInk : hovered ? colors.ink : colors.muted}
                  />
                )}
                <Text
                  style={[
                    styles.label,
                    {
                      fontSize: compact ? 11.5 : 13,
                      color: active ? colors.accentInk : hovered ? colors.ink : colors.muted,
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 9999,
    borderWidth: 1,
    gap: 2,
    alignSelf: 'flex-start',
  },
  thumb: {
    position: 'absolute',
    borderRadius: 9999,
  },
  btn: {
    borderRadius: 9999,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontWeight: '600',
  },
});

