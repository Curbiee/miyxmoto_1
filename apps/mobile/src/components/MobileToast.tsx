import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BRAND_COLORS } from '@miyxmoto/shared';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  message: string;
  tone: ToastTone;
  title?: string;
}

interface MobileToastContextValue {
  show: (message: string, tone?: ToastTone, title?: string) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
}

const MobileToastContext = createContext<MobileToastContextValue | null>(null);

const TONES: Record<ToastTone, { bg: string; text: string; icon: string }> = {
  success: { bg: '#ECFDF5', text: '#047857', icon: '✓' },
  error: { bg: '#FFF1F2', text: BRAND_COLORS.accentRed, icon: '!' },
  info: { bg: BRAND_COLORS.primaryMaroon, text: BRAND_COLORS.white, icon: 'i' },
};

export function MobileToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (message: string, tone: ToastTone = 'success', title?: string) => {
      if (timer.current) clearTimeout(timer.current);
      setToast({ message, tone, title });
      opacity.setValue(0);
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => {
          setToast(null);
        });
      }, 3200);
    },
    [opacity],
  );

  const value = useMemo(
    () => ({
      show,
      success: (message: string, title?: string) => show(message, 'success', title),
      error: (message: string, title?: string) => show(message, 'error', title),
      info: (message: string, title?: string) => show(message, 'info', title),
    }),
    [show],
  );

  const translateY = opacity.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });

  return (
    <MobileToastContext.Provider value={value}>
      {children}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {toast ? (
          <Animated.View
            style={[
              styles.toast,
              { backgroundColor: TONES[toast.tone].bg, opacity, transform: [{ translateY }] },
            ]}
          >
            <View style={[styles.icon, { backgroundColor: TONES[toast.tone].text }]}>
              <Text style={[styles.iconText, { color: BRAND_COLORS.white }]}>{TONES[toast.tone].icon}</Text>
            </View>
            <View style={styles.textCol}>
              {toast.title ? (
                <Text style={[styles.title, { color: TONES[toast.tone].text }]}>{toast.title}</Text>
              ) : null}
              <Text style={[styles.message, { color: TONES[toast.tone].text }]}>{toast.message}</Text>
            </View>
            <TouchableOpacity onPress={() => setToast(null)} style={styles.close}>
              <Text style={styles.closeText}>×</Text>
            </TouchableOpacity>
          </Animated.View>
        ) : null}
      </View>
    </MobileToastContext.Provider>
  );
}

export function useMobileToast() {
  const ctx = useContext(MobileToastContext);
  if (!ctx) throw new Error('useMobileToast must be used within MobileToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#101010',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  icon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { fontSize: 13, fontWeight: '800' },
  textCol: { flex: 1, gap: 2 },
  title: { fontSize: 13, fontWeight: '800' },
  message: { flex: 1, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  close: { paddingHorizontal: 4 },
  closeText: { fontSize: 20, fontWeight: '700', color: '#6B7280' },
});
