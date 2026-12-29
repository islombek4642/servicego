import test from 'node:test';
import assert from 'node:assert/strict';
import { Linking, Platform } from 'react-native';
import { openPhoneCall } from '@/lib/phone';

test('openPhoneCall dials cleaned phone number on native', async () => {
  (Platform as { OS: string }).OS = 'ios';
  let dialedUrl = '';
  (Linking as unknown as { openURL: (url: string) => Promise<void> }).openURL = async (url) => {
    dialedUrl = url;
  };

  const result = await openPhoneCall('+998 90 123 45 67');
  assert.equal(dialedUrl, 'tel:+998901234567');
  assert.equal(result, 'dialed');
});

test('openPhoneCall returns failed when Linking.openURL rejects', async () => {
  (Platform as { OS: string }).OS = 'ios';
  (Linking as unknown as { openURL: (url: string) => Promise<void> }).openURL = async () => {
    throw new Error('cannot dial');
  };

  const result = await openPhoneCall('');
  assert.equal(result, 'failed');
});
