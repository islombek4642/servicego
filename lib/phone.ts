import { Linking, Platform } from 'react-native';

export async function openPhoneCall(phone: string): Promise<'dialed' | 'copied' | 'failed'> {
  const clean = phone.replace(/\s+/g, '');
  if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
    const isMobileWeb = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!isMobileWeb) {
      try {
        await navigator.clipboard?.writeText(phone);
        return 'copied';
      } catch {
        return 'failed';
      }
    }
  }
  try {
    await Linking.openURL(`tel:${clean}`);
    return 'dialed';
  } catch {
    return 'failed';
  }
}

