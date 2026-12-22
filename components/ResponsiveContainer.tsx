import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useResponsive } from '@/hooks/useResponsive';

interface ResponsiveContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  narrow?: boolean;
}

export function ResponsiveContainer({ children, style, narrow }: ResponsiveContainerProps) {
  const { isDesktop } = useResponsive();
  return (
    <View
      style={[
        styles.container,
        { maxWidth: narrow ? 780 : isDesktop ? 1200 : 760 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignSelf: 'center',
  },
});
