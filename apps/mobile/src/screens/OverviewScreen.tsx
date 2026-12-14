import React, { useCallback, useEffect, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BRAND_COLORS,
  formatManilaDateTime,
  formatPhpFromCentavos,
} from '@miyxmoto/shared';
import { mobileFetch } from '../lib/api';

interface OverviewResponse {
  todaySalesCentavos: number;
  totalSalesCentavos: number;
  counts: {
    totalOrders: number;
    pendingPayment: number;
    paid: number;
    processing: number;
    completed: number;
  };
  pendingReviews: number;
  recentOrders: Array<{
    id: string;
    orderRef: string;
    customerName: string;
    totalCentavos: number;
    status: string;
    createdAt: string;
  }>;
}

export function OverviewScreen({
  onJumpToOrders,
}: {
  onJumpToOrders: () => void;
}) {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await mobileFetch<OverviewResponse>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach backend');
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      {error && <Text style={styles.errorBanner}>{error}</Text>}

      {data && (
        <>
          <View style={styles.heroCard}>
            <Text style={styles.heroLabel}>Today&apos;s Sales (Asia/Manila)</Text>
            <Text style={styles.heroValue}>
              {formatPhpFromCentavos(data.todaySalesCentavos)}
            </Text>
            <Text style={styles.heroSub}>
              Total Sales: {formatPhpFromCentavos(data.totalSalesCentavos)}
            </Text>
          </View>

          <View style={styles.grid}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{data.counts.paid}</Text>
              <Text style={styles.statLabel}>Paid / Ready</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{data.counts.processing}</Text>
              <Text style={styles.statLabel}>Processing</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{data.counts.pendingPayment}</Text>
              <Text style={styles.statLabel}>Pending Pay</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{data.pendingReviews}</Text>
              <Text style={styles.statLabel}>Reviews</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.quickBtn} onPress={onJumpToOrders}>
            <Text style={styles.quickBtnText}>Open Order Queue →</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {data.recentOrders.map((o) => (
            <TouchableOpacity
              key={o.id}
              style={styles.orderRow}
              onPress={onJumpToOrders}
            >
              <View>
                <Text style={styles.orderRef}>{o.orderRef}</Text>
                <Text style={styles.orderMeta}>
                  {o.customerName} • {formatManilaDateTime(o.createdAt)}
                </Text>
              </View>
              <View style={styles.rightCol}>
                <Text style={styles.orderTotal}>
                  {formatPhpFromCentavos(o.totalCentavos)}
                </Text>
                <Text style={styles.statusChip}>{o.status}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  content: { padding: 16, paddingBottom: 32 },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    color: BRAND_COLORS.accentRed,
    padding: 12,
    borderRadius: 12,
    fontWeight: '700',
    marginBottom: 12,
  },
  heroCard: {
    backgroundColor: BRAND_COLORS.primaryMaroon,
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
  },
  heroLabel: { color: '#FDE8EC', fontSize: 12, fontWeight: '700' },
  heroValue: {
    color: BRAND_COLORS.white,
    fontSize: 30,
    fontWeight: '800',
    marginTop: 4,
  },
  heroSub: { color: '#F5C2CC', fontSize: 12, marginTop: 6 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: BRAND_COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  statNum: { fontSize: 22, fontWeight: '800', color: BRAND_COLORS.nearBlack },
  statLabel: { fontSize: 12, color: '#666', marginTop: 2, fontWeight: '600' },
  quickBtn: {
    backgroundColor: BRAND_COLORS.nearBlack,
    borderRadius: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  quickBtnText: { color: BRAND_COLORS.white, fontSize: 14, fontWeight: '800' },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: BRAND_COLORS.nearBlack,
    marginBottom: 10,
  },
  orderRow: {
    backgroundColor: BRAND_COLORS.white,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  orderRef: { fontSize: 14, fontWeight: '800', color: BRAND_COLORS.primaryMaroon },
  orderMeta: { fontSize: 11, color: '#666', marginTop: 2 },
  rightCol: { alignItems: 'flex-end' },
  orderTotal: { fontSize: 14, fontWeight: '800', color: BRAND_COLORS.nearBlack },
  statusChip: {
    fontSize: 10,
    fontWeight: '700',
    color: '#333',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
    marginTop: 4,
  },
});
