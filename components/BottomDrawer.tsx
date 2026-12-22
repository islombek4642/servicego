import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useThemeMode } from '@/lib/theme';

interface BottomDrawerProps {
  visible: boolean;
  onClose: () => void;
  isDesktop?: boolean;
  header?: React.ReactNode;
  children: React.ReactNode;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const SCREEN_HEIGHT = Dimensions.get('window').height || 720;

export function BottomDrawer({
  visible,
  onClose,
  isDesktop = false,
  header,
  children,
}: BottomDrawerProps) {
  const { colors } = useThemeMode();
  const [mounted, setMounted] = useState(visible);
  const translateY = useRef(new Animated.Value(isDesktop ? 24 : SCREEN_HEIGHT)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  const animateIn = useCallback(() => {
    closingRef.current = false;
    translateY.setValue(isDesktop ? 18 : Math.min(SCREEN_HEIGHT * 0.75, 560));
    backdropOpacity.setValue(0);

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 24,
        stiffness: 250,
        mass: 0.9,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [backdropOpacity, isDesktop, translateY]);

  const animateOut = useCallback(
    (notifyParent: boolean) => {
      if (closingRef.current) return;
      closingRef.current = true;
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(translateY, {
          toValue: isDesktop ? 18 : Math.min(SCREEN_HEIGHT * 0.85, 620),
          duration: 210,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => {
        setMounted(false);
        closingRef.current = false;
        if (notifyParent) onClose();
      });
    },
    [backdropOpacity, isDesktop, onClose, translateY]
  );

  useEffect(() => {
    if (visible) {
      setMounted(true);
      requestAnimationFrame(() => animateIn());
    } else if (mounted) {
      animateOut(false);
    }
  }, [visible, mounted, animateIn, animateOut]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !isDesktop,
      onMoveShouldSetPanResponder: (_, gesture) =>
        !isDesktop && Math.abs(gesture.dy) > 4 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_, gesture) => {
        const nextY = gesture.dy >= 0 ? gesture.dy : gesture.dy * 0.14;
        translateY.setValue(nextY);
        const progress = Math.max(0.2, 1 - Math.max(0, gesture.dy) / 420);
        backdropOpacity.setValue(progress);
      },
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy > 105 || gesture.vy > 0.65) {
          animateOut(true);
        } else {
          Animated.parallel([
            Animated.spring(translateY, {
              toValue: 0,
              damping: 22,
              stiffness: 280,
              mass: 0.85,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(backdropOpacity, {
              toValue: 1,
              duration: 160,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]).start();
        }
      },
    })
  ).current;

  if (!mounted) return null;

  return (
    <Modal
      visible={mounted}
      animationType="none"
      transparent
      statusBarTranslucent
      onRequestClose={() => animateOut(true)}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.root, isDesktop && styles.rootDesktop]}
      >
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: backdropOpacity,
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => animateOut(true)} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            isDesktop && styles.sheetDesktop,
            {
              backgroundColor: colors.card,
              borderColor: colors.line,
              borderWidth: 1,
              transform: [{ translateY }],
              opacity: isDesktop ? backdropOpacity : 1,
            },
          ]}
        >
          <View {...(!isDesktop ? panResponder.panHandlers : {})}>
            {!isDesktop && (
              <View style={styles.handleWrap}>
                <View style={[styles.handle, { backgroundColor: colors.line2 }]} />
              </View>
            )}
            {header}
          </View>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  rootDesktop: {
    justifyContent: 'center',
    padding: 24,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '90%',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
  },
  sheetDesktop: {
    maxWidth: 560,
    borderRadius: 24,
    padding: 24,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 10,
  },
  handle: {
    width: 42,
    height: 4.5,
    borderRadius: 9999,
  },
});
