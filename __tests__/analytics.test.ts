import test from 'node:test';
import assert from 'node:assert/strict';
import { Platform } from 'react-native';
import { trackEvent } from '@/lib/analytics';

test('trackEvent forwards events to window.gtag and window.posthog on web', () => {
  (Platform as { OS: string }).OS = 'web';
  const gtagCalls: unknown[] = [];
  const posthogCalls: unknown[] = [];

  (globalThis as unknown as { window: unknown }).window = {
    location: { search: '?utm_source=telegram&utm_medium=social' },
    gtag: (...args: unknown[]) => gtagCalls.push(args),
    posthog: { capture: (...args: unknown[]) => posthogCalls.push(args) },
  };

  trackEvent('provider_viewed', { provider_id: 'p-1' });

  assert.deepEqual(gtagCalls[0], [
    'event',
    'provider_viewed',
    {
      utm_source: 'telegram',
      utm_medium: 'social',
      provider_id: 'p-1',
    },
  ]);
  assert.deepEqual(posthogCalls[0], [
    'provider_viewed',
    {
      utm_source: 'telegram',
      utm_medium: 'social',
      provider_id: 'p-1',
    },
  ]);
});
