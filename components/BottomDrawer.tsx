import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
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
  const translateY = useRef(new Animated.Value(isDesktop ? 10 : SCREEN_HEIGHT)).current;
  const desktopScale = useRef(new Animated.Value(isDesktop ? 0.96 : 1)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const closingRef = useRef(false);

  const animateIn = useCallback(() => {
    closingRef.current = false;
    translateY.setValue(isDesktop ? 10 : Math.min(SCREEN_HEIGHT * 0.75, 560));
    desktopScale.setValue(isDesktop ? 0.96 : 1);
    backdropOpacity.setValue(0);

    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 220,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      isDesktop
        ? Animated.timing(desktopScale, {
            toValue: 1,
            duration: 220,
            easing: Easing.bezier(0.23, 1, 0.32, 1),
            useNativeDriver: USE_NATIVE_DRIVER,
          })
        : Animated.spring(translateY, {
            toValue: 0,
            damping: 26,
            stiffness: 280,
            mass: 0.9,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
      ...(isDesktop
        ? [
            Animated.timing(translateY, {
              toValue: 0,
              duration: 220,
              easing: Easing.bezier(0.23, 1, 0.32, 1),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]
        : []),
    ]).start();
  }, [backdropOpacity, desktopScale, isDesktop, translateY]);

  const animateOut = useCallback(
    (notifyParent: boolean) => {
      if (closingRef.current) return;
      closingRef.current = true;
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          easing: Easing.bezier(0.32, 0.72, 0, 1),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        ...(isDesktop
          ? [
              Animated.timing(desktopScale, {
                toValue: 0.96,
                duration: 170,
                easing: Easing.bezier(0.32, 0.72, 0, 1),
                useNativeDriver: USE_NATIVE_DRIVER,
              }),
            ]
          : []),
        Animated.timing(translateY, {
          toValue: isDesktop ? 8 : Math.min(SCREEN_HEIGHT * 0.85, 620),
          duration: 180,
          easing: Easing.bezier(0.32, 0.72, 0, 1),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => {
        setMounted(false);
        closingRef.current = false;
        if (notifyParent) onClose();
      });
    },
    [backdropOpacity, desktopScale, isDesktop, onClose, translateY]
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
        !isDesktop &&
        gesture.numberActiveTouches <= 1 &&
        Math.abs(gesture.dy) > 4 &&
        Math.abs(gesture.dy) > Math.abs(gesture.dx),
      onPanResponderMove: (_, gesture) => {
        if (gesture.numberActiveTouches > 1) return;
        const nextY =
          gesture.dy >= 0 ? gesture.dy : -Math.min(28, Math.abs(gesture.dy) * 0.16);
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
              transform: [{ translateY }, { scale: isDesktop ? desktopScale : 1 }],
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
