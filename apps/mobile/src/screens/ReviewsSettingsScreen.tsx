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
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const moderate = async (id: string, status: ReviewStatus) => {
    await mobileFetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const toggleMaintenance = async (val: boolean) => {
    setMaintenanceMode(val);
    await mobileFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ maintenanceMode: val }),
    });
  };

  const toggleBiometric = async (val: boolean) => {
    setBiometricEnabled(val);
    await setBiometricPreference(val);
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
            trackColor={{ true: BRAND_COLORS.primaryMaroon }}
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
            trackColor={{ true: BRAND_COLORS.primaryMaroon }}
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Review Moderation ({reviews.length})</Text>
      {reviews.map((rev) => (
        <View key={rev.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.title}>
              {rev.customerName} ({rev.rating}/5)
            </Text>
            <Text style={styles.chip}>{rev.status}</Text>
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
      ))}

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Sign Out of Admin App</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#101010',
    marginTop: 8,
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '800', color: '#101010' },
  sub: { fontSize: 12, color: '#666', marginTop: 2 },
  chip: {
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  comment: { fontSize: 13, color: '#333', marginTop: 6 },
  modBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modText: { color: '#FFF', fontWeight: '800', fontSize: 12 },
  logoutBtn: {
    marginTop: 18,
    backgroundColor: BRAND_COLORS.accentRed,
    borderRadius: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});
