import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, Easing, StyleSheet, View } from 'react-native';
import { MOBILE_THEME } from '../theme';

function Shimmer({ width, height, borderRadius = 10 }: { width: DimensionValue; height: number; borderRadius?: number }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1100,
        easing: Easing.ease,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-260, 260],
  });

  return (
    <View style={[styles.block, { width, height, borderRadius }]}>
      <Animated.View style={[styles.shine, { transform: [{ translateX }] }]} />
    </View>
  );
}

export function LoadingSkeleton() {
  return (
    <View style={styles.list}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={styles.card}>
          <Shimmer width="45%" height={14} />
          <Shimmer width="80%" height={11} />
          <Shimmer width="32%" height={18} borderRadius={99} />
        </View>
      ))}
    </View>
  );
}

export function LoadingStatGrid() {
  return (
    <View style={styles.grid}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={styles.stat}>
          <Shimmer width="55%" height={22} />
          <Shimmer width="75%" height={11} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: {
    backgroundColor: MOBILE_THEME.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: MOBILE_THEME.border,
    gap: 10,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  stat: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: MOBILE_THEME.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: MOBILE_THEME.border,
    gap: 8,
  },
  block: {
    overflow: 'hidden',
    backgroundColor: '#EDEDEF',
  },
  shine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 120,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
});
