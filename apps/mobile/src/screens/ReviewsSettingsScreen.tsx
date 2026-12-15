import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BRAND_COLORS, ReviewStatus } from '@miyxmoto/shared';
import {
  clearTokens,
  getBiometricPreference,
  mobileFetch,
  setBiometricPreference,
} from '../lib/api';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useMobileToast } from '../components/MobileToast';
import { StatusPill } from '../components/StatusPill';
import { MOBILE_THEME, sharedStyles } from '../theme';

interface MobileReview {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  product: { name: string };
}

export function ReviewsSettingsScreen({
  onLoggedOut,
}: {
  onLoggedOut: () => void;
}) {
  const [reviews, setReviews] = useState<MobileReview[]>([]);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const toast = useMobileToast();

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [rRes, sRes, bio] = await Promise.all([
        mobileFetch<{ reviews: MobileReview[] }>('/api/admin/reviews'),
        mobileFetch<{ settings: { maintenanceMode: boolean } }>('/api/admin/settings'),
        getBiometricPreference(),
      ]);
      setReviews(rRes.reviews);
      setMaintenanceMode(sRes.settings.maintenanceMode);
      setBiometricEnabled(bio);
      setLoaded(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const moderate = async (id: string, status: ReviewStatus) => {
    try {
      await mobileFetch(`/api/admin/reviews/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast.success(
        status === 'APPROVED' ? 'Review approved.' : 'Review hidden.',
        'Moderation saved',
      );
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Moderation failed');
    }
  };

  const toggleMaintenance = async (val: boolean) => {
    setMaintenanceMode(val);
    try {
      await mobileFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ maintenanceMode: val }),
      });
      toast.info(val ? 'Maintenance mode enabled.' : 'Maintenance mode disabled.');
    } catch (err) {
      setMaintenanceMode(!val);
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const toggleBiometric = async (val: boolean) => {
    setBiometricEnabled(val);
    try {
      await setBiometricPreference(val);
      toast.info(val ? 'Biometric unlock enabled.' : 'Biometric unlock disabled.');
    } catch (err) {
      setBiometricEnabled(!val);
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Sign out and revoke this mobile session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await mobileFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
          await clearTokens();
          onLoggedOut();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <Text style={styles.sectionTitle}>Store &amp; Security Settings</Text>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.title}>Maintenance Mode</Text>
            <Text style={styles.sub}>Temporarily pause customer checkout</Text>
          </View>
          <Switch
            value={maintenanceMode}
            onValueChange={toggleMaintenance}
            trackColor={{ true: BRAND_COLORS.primaryMaroon, false: '#D4D4D8' }}
            thumbColor={BRAND_COLORS.white}
          />
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.title}>Biometric Unlock</Text>
            <Text style={styles.sub}>Require fingerprint/face on app open</Text>
          </View>
          <Switch
            value={biometricEnabled}
            onValueChange={toggleBiometric}
            trackColor={{ true: BRAND_COLORS.primaryMaroon, false: '#D4D4D8' }}
            thumbColor={BRAND_COLORS.white}
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Review Moderation ({reviews.length})</Text>
      {!loaded ? (
        <LoadingSkeleton />
      ) : (
        reviews.map((rev) => (
          <View key={rev.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>
                {rev.customerName} ({rev.rating}/5)
              </Text>
              <StatusPill value={rev.status} />
            </View>
            <Text style={styles.sub}>{rev.product.name}</Text>
            <Text style={styles.comment}>{rev.comment}</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <TouchableOpacity
                style={[styles.modBtn, { backgroundColor: '#047857' }]}
                onPress={() => moderate(rev.id, 'APPROVED')}
              >
                <Text style={styles.modText}>Approve</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modBtn, { backgroundColor: '#525252' }]}
                onPress={() => moderate(rev.id, 'HIDDEN')}
              >
                <Text style={styles.modText}>Hide</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out of Admin App</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: sharedStyles.screen,
  sectionTitle: sharedStyles.sectionTitle,
  card: sharedStyles.card,
  rowBetween: sharedStyles.rowBetween,
  title: sharedStyles.title,
  sub: sharedStyles.sub,
  comment: { fontSize: 13, color: MOBILE_THEME.text, marginTop: 8, lineHeight: 18 },
  modBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modText: { color: '#FFF', fontWeight: '800', fontSize: 12 },
  logoutBtn: {
    marginTop: 18,
    backgroundColor: BRAND_COLORS.accentRed,
    borderRadius: 14,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});
