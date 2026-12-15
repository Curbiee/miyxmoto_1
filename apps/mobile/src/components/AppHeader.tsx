import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BRAND_COLORS } from '@miyxmoto/shared';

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
      <View style={styles.accentBar} />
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
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    shadowColor: BRAND_COLORS.deepMaroon,
    shadowOpacity: 0.28,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    overflow: 'hidden',
  },
  accentBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: BRAND_COLORS.accentRed,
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
