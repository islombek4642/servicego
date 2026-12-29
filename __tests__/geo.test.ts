import test from 'node:test';
import assert from 'node:assert/strict';
import { Platform } from 'react-native';
import { getDistanceKm, requestCurrentLocation } from '@/lib/geo';

test('getDistanceKm returns 0 for identical coordinates', () => {
  assert.equal(getDistanceKm(0, 0, 0, 0), 0);
  assert.equal(getDistanceKm(41.2995, 69.2401, 41.2995, 69.2401), 0);
});

test('getDistanceKm computes approximate distance between Tashkent and Samarkand', () => {
  const km = getDistanceKm(41.2995, 69.2401, 39.6542, 66.9597);
  assert.ok(km > 250 && km < 290, `Expected 250..290 km, got ${km}`);
});

test('requestCurrentLocation returns null on non-web', async () => {
  (Platform as { OS: string }).OS = 'ios';
  const loc = await requestCurrentLocation();
  assert.equal(loc, null);
});
