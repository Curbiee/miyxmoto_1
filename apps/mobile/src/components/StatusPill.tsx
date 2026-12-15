import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { MOBILE_THEME } from '../theme';

function toneFor(value: string) {
  const v = value.toUpperCase();
  if (['PAID', 'COMPLETED', 'APPROVED', 'SUCCESS'].includes(v)) return 'success';
  if (['PENDING', 'PENDING_PAYMENT', 'AWAITING_REVIEW', 'PROCESSING'].includes(v)) return 'warning';
  if (['CANCELLED', 'REFUNDED', 'EXPIRED', 'FAILED', 'HIDDEN', 'REJECTED'].includes(v)) return 'danger';
  return 'neutral';
}

export function StatusPill({ value }: { value: string }) {
  const tone = toneFor(value);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    scale.setValue(0.88);
    Animated.spring(scale, {
      toValue: 1,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [scale, value]);

  return (
    <Animated.View style={[styles.pill, styles[tone], { transform: [{ scale }] }]}>
      <Text style={[styles.text, styles[`${tone}Text`]]}>{value.replaceAll('_', ' ')}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pill: {
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 10,
    fontWeight: '800',
  },
  neutral: { backgroundColor: '#F3F4F6' },
  neutralText: { color: '#374151' },
  success: { backgroundColor: '#D1FAE5' },
  successText: { color: MOBILE_THEME.success },
  warning: { backgroundColor: '#FEF3C7' },
  warningText: { color: MOBILE_THEME.warning },
  danger: { backgroundColor: '#FEE2E2' },
  dangerText: { color: MOBILE_THEME.danger },
});
