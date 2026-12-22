import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BRAND_COLORS,
  formatPhpFromCentavos,
  isSensitiveOrderTransition,
  ORDER_STATUSES,
  OrderStatus,
} from '@miyxmoto/shared';
import { mobileFetch } from '../lib/api';
import { StatusPill } from '../components/StatusPill';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useMobileToast } from '../components/MobileToast';
import { MOBILE_THEME, sharedStyles } from '../theme';

interface MobileOrder {
  id: string;
  orderRef: string;
  customerName: string;
  customerEmail: string;
  totalCentavos: number;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: string;
  internalNotes: string | null;
  customerNote: string | null;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    variationNameSnapshot: string;
    quantity: number;
  }>;
  fieldValues: Array<{ id: string; label: string; value: string }>;
  payments: Array<{
    id: string;
    status: string;
    manualRef: string | null;
    manualProofUrl: string | null;
  }>;
}

export function OrdersScreen({
  highlightedOrderId,
}: {
  highlightedOrderId?: string | null;
}) {
  const [orders, setOrders] = useState<MobileOrder[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<MobileOrder | null>(null);
  const [customerMessage, setCustomerMessage] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [syncState, setSyncState] = useState<'idle' | 'pending' | 'success' | 'failed'>(
    'idle',
  );
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const toast = useMobileToast();

  const loadOrders = useCallback(async () => {
    setRefreshing(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await mobileFetch<{ orders: MobileOrder[] }>(`/api/admin/orders${qs}`);
      setOrders(res.orders);
      setLoaded(true);
      if (highlightedOrderId) {
        const match = res.orders.find((o) => o.id === highlightedOrderId);
        if (match) {
          setSelected(match);
          setCustomerMessage(match.customerNote || '');
          setInternalNotes(match.internalNotes || '');
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Network error';
      setSyncState('failed');
      setSyncMessage(message);
      toast.error(message);
    } finally {
      setLoaded(true);
      setRefreshing(false);
    }
  }, [search, highlightedOrderId]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const applyStatus = async (order: MobileOrder, targetStatus: OrderStatus) => {
    const run = async (confirmSensitiveAction = false, overrideUnpaidGuard = false) => {
      setSyncState('pending');
      setSyncMessage('Syncing status update with server...');
      try {
        await mobileFetch(`/api/admin/orders/${order.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: targetStatus,
            customerMessage,
            internalNotes,
            confirmSensitiveAction,
            overrideUnpaidGuard,
          }),
        });
        const message = `Order ${order.orderRef} updated to ${targetStatus}.`;
        setSyncState('success');
        setSyncMessage(message);
        toast.success(message, 'Status updated');
        setSelected(null);
        loadOrders();
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Update failed';
        setSyncState('failed');
        setSyncMessage(message);
        toast.error(message);
      }
    };

    if (isSensitiveOrderTransition(order.status, targetStatus)) {
      Alert.alert(
        'Confirm Sensitive Action',
        `Change ${order.orderRef} from ${order.status} to ${targetStatus}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm', style: 'destructive', onPress: () => run(true, false) },
        ],
      );
      return;
    }

    if (
      (targetStatus === 'PROCESSING' || targetStatus === 'COMPLETED') &&
      order.paymentStatus !== 'PAID'
    ) {
      Alert.alert(
        'Unpaid Order Guard',
        `Order ${order.orderRef} is ${order.paymentStatus}. Authorize audited override?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Authorize Override', onPress: () => run(false, true) },
        ],
      );
      return;
    }

    run(false, false);
  };

  const verifyManual = async (order: MobileOrder, approve: boolean) => {
    setSyncState('pending');
    setSyncMessage('Verifying manual payment...');
    try {
      await mobileFetch(`/api/admin/orders/${order.id}/verify-manual-payment`, {
        method: 'POST',
        body: JSON.stringify({ approve, note: internalNotes }),
      });
      const message = approve ? 'Manual payment approved.' : 'Manual payment rejected.';
      setSyncState('success');
      setSyncMessage(message);
      toast.success(message, 'Payment review saved');
      setSelected(null);
      loadOrders();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Verification failed';
      setSyncState('failed');
      setSyncMessage(message);
      toast.error(message);
    }
  };

  return (
    <View style={styles.container}>
      {syncMessage && (
        <View
          style={[
            styles.syncBanner,
            syncState === 'failed'
              ? styles.syncFailed
              : syncState === 'success'
                ? styles.syncSuccess
                : styles.syncPending,
          ]}
        >
          <View style={styles.syncRow}>
            {syncState === 'pending' ? <ActivityIndicator size="small" color={MOBILE_THEME.warning} /> : null}
            <Text style={styles.syncText}>{syncMessage}</Text>
          </View>
        </View>
      )}

      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search order ref, name, email..."
          returnKeyType="search"
          onSubmitEditing={loadOrders}
        />
        <TouchableOpacity style={styles.searchBtn} onPress={loadOrders}>
          <Text style={styles.searchBtnText}>Go</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 44 }}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8, alignItems: 'center' }}
      >
        {[
          { label: 'All', value: '' },
          { label: 'Pending', value: 'PENDING_PAYMENT' },
          { label: 'Paid', value: 'PAID' },
          { label: 'Processing', value: 'PROCESSING' },
          { label: 'Completed', value: 'COMPLETED' },
        ].map((chip) => {
          const active = statusFilter === chip.value;
          return (
            <TouchableOpacity
              key={chip.label}
              onPress={() => setStatusFilter(chip.value)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: 99,
                backgroundColor: active ? BRAND_COLORS.primaryMaroon : '#FFFFFF',
                borderWidth: 1,
                borderColor: active ? BRAND_COLORS.primaryMaroon : '#E5E5E5',
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: active ? '#FFFFFF' : '#404040',
                }}
              >
                {chip.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {!loaded && orders.length === 0 ? (
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadOrders} />}
          contentContainerStyle={{ padding: 16, paddingTop: 6 }}
        >
          <LoadingSkeleton />
        </ScrollView>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadOrders} />}
          contentContainerStyle={{ padding: 16, paddingTop: 6 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => {
                setSelected(item);
                setCustomerMessage(item.customerNote || '');
                setInternalNotes(item.internalNotes || '');
              }}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.ref}>{item.orderRef}</Text>
                <StatusPill value={item.status} />
              </View>
              <Text style={styles.customer}>
                {item.customerName} • {item.paymentMethod}
              </Text>
              <View style={styles.cardFooter}>
                <Text style={styles.total}>{formatPhpFromCentavos(item.totalCentavos)}</Text>
                <StatusPill value={item.paymentStatus} />
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal visible={Boolean(selected)} animationType="slide">
        {selected && (
          <ScrollView style={styles.modalBody} contentContainerStyle={{ paddingBottom: 40 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>{selected.orderRef}</Text>
              <TouchableOpacity
                onPress={() => setSelected(null)}
                style={styles.closeBtn}
              >
                <Text style={{ fontWeight: '800' }}>Close</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.meta}>
              {selected.customerName} • {selected.customerEmail}
            </Text>
            <View style={styles.modalTotalRow}>
              <Text style={styles.modalTotal}>{formatPhpFromCentavos(selected.totalCentavos)}</Text>
              <StatusPill value={selected.paymentStatus} />
            </View>

            <Text style={styles.secLabel}>Items</Text>
            {selected.items.map((i) => (
              <Text key={i.id} style={styles.itemText}>
                • {i.productNameSnapshot} ({i.variationNameSnapshot}) × {i.quantity}
              </Text>
            ))}

            <Text style={styles.secLabel}>Customer Submitted Fields</Text>
            {selected.fieldValues.map((fv) => (
              <Text key={fv.id} style={styles.itemText}>
                {fv.label}: <Text style={{ fontWeight: '800' }}>{fv.value}</Text>
              </Text>
            ))}

            {(selected.payments[0]?.manualRef ||
              selected.payments[0]?.manualProofUrl ||
              selected.payments[0]?.status === 'AWAITING_REVIEW') && (
              <View style={styles.manualBox}>
                <Text style={{ fontWeight: '800', marginBottom: 8 }}>
                  Manual Ref: {selected.payments[0]?.manualRef || 'Screenshot'} (
                  {selected.payments[0]?.status})
                </Text>
                {selected.payments[0]?.manualProofUrl && (
                  <Image
                    source={{ uri: selected.payments[0].manualProofUrl }}
                    style={{
                      width: '100%',
                      height: 220,
                      borderRadius: 10,
                      marginBottom: 10,
                      backgroundColor: '#FFF',
                    }}
                    resizeMode="contain"
                  />
                )}
                {selected.payments[0]?.status === 'AWAITING_REVIEW' && (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                      style={[styles.actionBtn, { backgroundColor: '#047857', flex: 1 }]}
                      onPress={() => verifyManual(selected, true)}
                    >
                      <Text style={styles.actionText}>Approve PAID</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        { backgroundColor: BRAND_COLORS.accentRed, flex: 1 },
                      ]}
                      onPress={() => verifyManual(selected, false)}
                    >
                      <Text style={styles.actionText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            <Text style={styles.secLabel}>Customer-Visible Message</Text>
            <TextInput
              style={styles.textArea}
              value={customerMessage}
              onChangeText={setCustomerMessage}
              placeholder="Note shown on customer tracking..."
            />

            <Text style={styles.secLabel}>Internal Admin Notes (Private)</Text>
            <TextInput
              style={styles.textArea}
              value={internalNotes}
              onChangeText={setInternalNotes}
              placeholder="Internal fulfillment notes..."
            />

            <Text style={styles.secLabel}>Update Status</Text>
            <Text style={styles.helpText}>
              Sensitive actions require confirmation. Unpaid orders cannot be completed without an audited override.
            </Text>
            <View style={styles.statusGrid}>
              {ORDER_STATUSES.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.statusBtn}
                  onPress={() => applyStatus(selected, s)}
                >
                  <Text style={styles.statusBtnText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: sharedStyles.screen,
  syncBanner: sharedStyles.banner,
  syncPending: { backgroundColor: '#FEF3C7' },
  syncSuccess: { backgroundColor: '#D1FAE5' },
  syncFailed: { backgroundColor: '#FEE2E2' },
  syncText: sharedStyles.bannerText,
  syncRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchRow: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 8 },
  searchInput: sharedStyles.input,
  searchBtn: {
    ...sharedStyles.primaryButton,
    paddingHorizontal: 18,
    minHeight: 46,
  },
  searchBtnText: sharedStyles.primaryButtonText,
  card: sharedStyles.card,
  rowBetween: sharedStyles.rowBetween,
  ref: { fontSize: 15, fontWeight: '800', color: BRAND_COLORS.primaryMaroon },
  customer: sharedStyles.sub,
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  total: { fontSize: 16, fontWeight: '800', color: MOBILE_THEME.text },
  modalBody: { flex: 1, padding: 20, backgroundColor: MOBILE_THEME.surface },
  modalTitle: { fontSize: 22, fontWeight: '800', color: BRAND_COLORS.primaryMaroon },
  modalTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  modalTotal: { fontSize: 18, fontWeight: '800', color: MOBILE_THEME.text },
  closeBtn: { padding: 10, backgroundColor: '#F3F4F6', borderRadius: 10 },
  meta: sharedStyles.sub,
  secLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#666',
    textTransform: 'uppercase',
    marginTop: 18,
    marginBottom: 6,
  },
  itemText: { fontSize: 14, color: MOBILE_THEME.text, marginBottom: 5 },
  manualBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 14,
    padding: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  helpText: {
    fontSize: 12,
    color: MOBILE_THEME.muted,
    lineHeight: 17,
    marginBottom: 8,
  },
  actionBtn: {
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  textArea: {
    ...sharedStyles.input,
    minHeight: 88,
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: 'top',
  },
  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  statusBtn: {
    backgroundColor: BRAND_COLORS.nearBlack,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
  },
  statusBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
});
