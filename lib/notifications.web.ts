export async function requestNotificationPermissions(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (window.Notification.permission === 'granted') return true;
  if (window.Notification.permission === 'denied') return false;
  try {
    const res = await window.Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

export async function notifyLocal(title: string, body: string): Promise<void> {
  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    window.Notification.permission === 'granted'
  ) {
    try {
      new window.Notification(title, { body });
    } catch {
      // Ignore browser notification errors
    }
  }
}

