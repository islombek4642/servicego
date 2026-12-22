import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebTopNav } from '@/components/WebTopNav';
import { THEME } from '@/constants/theme';
import { useResponsive } from '@/hooks/useResponsive';
import { useI18n } from '@/lib/i18n';

export default function TabLayout() {
  const { t } = useI18n();
  const { isDesktop } = useResponsive();

  return (
    <View style={{ flex: 1, backgroundColor: THEME.bg }}>
      {isDesktop && <WebTopNav />}
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: THEME.primary,
          tabBarInactiveTintColor: THEME.textMuted,
          tabBarStyle: isDesktop
            ? { display: 'none' }
            : {
                backgroundColor: THEME.surface,
                borderTopColor: THEME.border,
                height: 62,
                paddingBottom: 8,
                paddingTop: 6,
              },
          tabBarLabelStyle: {
            fontSize: 11.5,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('tabs.explore'),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="search-outline" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="requests"
          options={{
            title: t('tabs.requests'),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="receipt-outline" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="reports"
          options={{
            title: t('tabs.reports'),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="bar-chart-outline" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="provider"
          options={{
            title: t('tabs.provider'),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="construct-outline" size={size} color={String(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t('tabs.profile'),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person-outline" size={size} color={String(color)} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
