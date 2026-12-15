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
import { AppHeader } from '../components/AppHeader';
import { LoadingSkeleton, LoadingStatGrid } from '../components/LoadingSkeleton';
import { StatusPill } from '../components/StatusPill';
import { useMobileToast } from '../components/MobileToast';
import { sharedStyles } from '../theme';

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
  const toast = useMobileToast();

  const load = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await mobileFetch<OverviewResponse>('/api/admin/overview');
      setData(res);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach backend';
      setError(message);
      toast.error(message);
    } finally {
      setRefreshing(false);
    }
  }, [toast]);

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

      {!data && !error ? (
        <>
          <LoadingStatGrid />
          <LoadingSkeleton />
        </>
      ) : null}

      {data && (
        <>
          <AppHeader
            eyebrow="SALES SNAPSHOT"
            title={formatPhpFromCentavos(data.todaySalesCentavos)}
            subtitle={`Today's sales • Total ${formatPhpFromCentavos(data.totalSalesCentavos)} (Asia/Manila)`}
          />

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

          <TouchableOpacity style={styles.quickBtn} onPress={onJumpToOrders} activeOpacity={0.85}>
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
                <StatusPill value={o.status} />
              </View>
            </TouchableOpacity>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: sharedStyles.screen,
  content: sharedStyles.content,
  errorBanner: {
    backgroundColor: '#FEE2E2',
    color: BRAND_COLORS.accentRed,
    padding: 12,
    borderRadius: 12,
    fontWeight: '700',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    ...sharedStyles.card,
    flexBasis: '48%',
    flexGrow: 1,
    marginBottom: 0,
  },
  statNum: { fontSize: 22, fontWeight: '800', color: BRAND_COLORS.nearBlack },
  statLabel: { fontSize: 12, color: '#666', marginTop: 2, fontWeight: '600' },
  quickBtn: {
    backgroundColor: BRAND_COLORS.nearBlack,
    borderRadius: 14,
    minHeight: 50,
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
    ...sharedStyles.card,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderRef: { fontSize: 14, fontWeight: '800', color: BRAND_COLORS.primaryMaroon },
  orderMeta: { fontSize: 11, color: '#666', marginTop: 2 },
  rightCol: { alignItems: 'flex-end' },
  orderTotal: { fontSize: 14, fontWeight: '800', color: BRAND_COLORS.nearBlack },
});
