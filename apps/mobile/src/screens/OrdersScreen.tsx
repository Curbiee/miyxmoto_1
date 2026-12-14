import React, { useCallback, useEffect, useState } from 'react';
import {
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
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<MobileOrder | null>(null);
  const [customerMessage, setCustomerMessage] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [syncState, setSyncState] = useState<'idle' | 'pending' | 'success' | 'failed'>(
    'idle',
  );
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setRefreshing(true);
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : '';
      const res = await mobileFetch<{ orders: MobileOrder[] }>(`/api/admin/orders${qs}`);
      setOrders(res.orders);
      if (highlightedOrderId) {
        const match = res.orders.find((o) => o.id === highlightedOrderId);
        if (match) {
          setSelected(match);
          setCustomerMessage(match.customerNote || '');
          setInternalNotes(match.internalNotes || '');
        }
      }
    } catch (err) {
      setSyncState('failed');
      setSyncMessage(err instanceof Error ? err.message : 'Network error');
    } finally {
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
        setSyncState('success');
        setSyncMessage(`Order ${order.orderRef} updated to ${targetStatus}.`);
        setSelected(null);
        loadOrders();
      } catch (err) {
        setSyncState('failed');
        setSyncMessage(err instanceof Error ? err.message : 'Update failed');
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
      setSyncState('success');
      setSyncMessage(approve ? 'Manual payment approved.' : 'Manual payment rejected.');
      setSelected(null);
      loadOrders();
    } catch (err) {
      setSyncState('failed');
      setSyncMessage(err instanceof Error ? err.message : 'Verification failed');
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
          <Text style={styles.syncText}>{syncMessage}</Text>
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
              <Text style={styles.chip}>{item.status}</Text>
            </View>
            <Text style={styles.customer}>
              {item.customerName} • {item.paymentMethod} ({item.paymentStatus})
            </Text>
            <Text style={styles.total}>{formatPhpFromCentavos(item.totalCentavos)}</Text>
          </TouchableOpacity>
        )}
      />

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
            <Text style={styles.meta}>
              Total: {formatPhpFromCentavos(selected.totalCentavos)} • Payment:{' '}
              {selected.paymentStatus}
            </Text>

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
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  syncBanner: { padding: 10, marginHorizontal: 16, marginTop: 10, borderRadius: 10 },
  syncPending: { backgroundColor: '#FEF3C7' },
  syncSuccess: { backgroundColor: '#D1FAE5' },
  syncFailed: { backgroundColor: '#FEE2E2' },
  syncText: { fontSize: 12, fontWeight: '700', color: '#101010' },
  searchRow: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 8 },
  searchInput: {
    flex: 1,
    backgroundColor: BRAND_COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDD',
    paddingHorizontal: 14,
    minHeight: 46,
  },
  searchBtn: {
    backgroundColor: BRAND_COLORS.primaryMaroon,
    borderRadius: 12,
    paddingHorizontal: 18,
    justifyContent: 'center',
    minHeight: 46,
  },
  searchBtnText: { color: '#FFF', fontWeight: '800' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { fontSize: 15, fontWeight: '800', color: BRAND_COLORS.primaryMaroon },
  chip: {
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  customer: { fontSize: 12, color: '#555', marginTop: 4 },
  total: { fontSize: 15, fontWeight: '800', color: '#101010', marginTop: 6 },
  modalBody: { flex: 1, padding: 20, backgroundColor: '#FFF' },
  modalTitle: { fontSize: 22, fontWeight: '800', color: BRAND_COLORS.primaryMaroon },
  closeBtn: { padding: 10, backgroundColor: '#F3F4F6', borderRadius: 10 },
  meta: { fontSize: 13, color: '#555', marginTop: 4 },
  secLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#666',
    textTransform: 'uppercase',
    marginTop: 18,
    marginBottom: 6,
  },
  itemText: { fontSize: 14, color: '#101010', marginBottom: 4 },
  manualBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 14,
    padding: 14,
    marginTop: 14,
  },
  actionBtn: {
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  textArea: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
  },
  statusGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  statusBtn: {
    backgroundColor: BRAND_COLORS.nearBlack,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  statusBtnText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
});
