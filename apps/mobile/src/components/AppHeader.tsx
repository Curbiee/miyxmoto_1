import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BRAND_COLORS } from '@miyxmoto/shared';
import { MOBILE_THEME } from '../theme';

export function AppHeader({
  eyebrow = 'MIYXMOTO SHOP',
  title,
  subtitle,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: BRAND_COLORS.primaryMaroon,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
  },
  eyebrow: {
    color: '#F5C2CC',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: BRAND_COLORS.white,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 3,
  },
  subtitle: {
    color: '#FDE8EC',
    fontSize: 12,
    marginTop: 5,
    lineHeight: 17,
  },
});
