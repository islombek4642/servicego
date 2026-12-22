import { Platform, useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = isWeb && width >= 900;
  const isTablet = width >= 640 && width < 900;
  const columns = width >= 1080 ? 3 : width >= 680 ? 2 : 1;

  return { width, isWeb, isDesktop, isTablet, columns };
}

