import { Platform } from 'react-native';

export type AnalyticsEventName =
  | 'search_used'
  | 'filter_applied'
  | 'provider_viewed'
  | 'call_tapped'
  | 'booking_submitted'
  | 'pro_registered'
  | 'review_submitted';

interface UtmParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}

let cachedUtm: UtmParams | null = null;

export function captureUtmFromUrl(): UtmParams {
  if (cachedUtm) return cachedUtm;
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    cachedUtm = {};
    return cachedUtm;
  }
  const params = new URLSearchParams(window.location.search);
  const utm: UtmParams = {};
  const source = params.get('utm_source');
  const medium = params.get('utm_medium');
  const campaign = params.get('utm_campaign');
  if (source) utm.utm_source = source;
  if (medium) utm.utm_medium = medium;
  if (campaign) utm.utm_campaign = campaign;
  cachedUtm = utm;
  return cachedUtm;
}

export function trackEvent(
  name: AnalyticsEventName,
  props: Record<string, string | number | boolean> = {}
) {
  const payload = {
    ...captureUtmFromUrl(),
    ...props,
  };

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const win = window as unknown as {
      gtag?: (cmd: string, eventName: string, params?: Record<string, unknown>) => void;
      posthog?: { capture?: (eventName: string, params?: Record<string, unknown>) => void };
    };
    win.gtag?.('event', name, payload);
    win.posthog?.capture?.(name, payload);
  }
}

