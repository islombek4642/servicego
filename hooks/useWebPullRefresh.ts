import { useCallback, useRef, useState } from 'react';
import { type GestureResponderEvent, Platform } from 'react-native';

export function useWebPullRefresh(onRefresh: () => Promise<void>) {
  const [pullOffset, setPullOffset] = useState(0);
  const startYRef = useRef<number | null>(null);
  const scrollYRef = useRef(0);

  const trackScrollY = useCallback((y: number) => {
    scrollYRef.current = y;
  }, []);

  const webTouchHandlers =
    Platform.OS === 'web'
      ? {
          onTouchStart: (e: GestureResponderEvent) => {
            if (scrollYRef.current <= 2) {
              startYRef.current = e.nativeEvent.touches?.[0]?.pageY ?? null;
            } else {
              startYRef.current = null;
            }
          },
          onTouchMove: (e: GestureResponderEvent) => {
            if (startYRef.current == null || scrollYRef.current > 2) return;
            const currentY = e.nativeEvent.touches?.[0]?.pageY;
            if (typeof currentY !== 'number') return;
            const delta = currentY - startYRef.current;
            if (delta > 0) {
              setPullOffset(Math.min(76, Math.round(delta * 0.5)));
            }
          },
          onTouchEnd: () => {
            if (pullOffset >= 48) {
              setPullOffset(0);
              onRefresh().catch(() => {});
            } else {
              setPullOffset(0);
            }
            startYRef.current = null;
          },
        }
      : {};

  return { pullOffset, trackScrollY, webTouchHandlers };
}
