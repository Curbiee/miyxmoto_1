import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BRAND_COLORS,
  CategoryDTO,
  CustomFieldType,
  FIELD_TYPES,
  formatPhpFromCentavos,
  ProductCustomFieldDTO,
  ProductDTO,
} from '@miyxmoto/shared';
import { mobileFetch } from '../lib/api';

export function CatalogScreen() {
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  // Mobile Checkout Field Builder Modal
  const [builderProduct, setBuilderProduct] = useState<ProductDTO | null>(null);
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<CustomFieldType>('text');
  const [newRequired, setNewRequired] = useState(true);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [pRes, cRes] = await Promise.all([
        mobileFetch<{ products: ProductDTO[] }>('/api/admin/products'),
        mobileFetch<{ categories: CategoryDTO[] }>('/api/admin/categories'),
      ]);
      setProducts(pRes.products);
      setCategories(cRes.categories);
      if (builderProduct) {
        const updated = pRes.products.find((p) => p.id === builderProduct.id);
        if (updated) setBuilderProduct(updated);
      }
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setRefreshing(false);
    }
  }, [builderProduct?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleProductActive = async (p: ProductDTO) => {
    setSyncMsg('Updating product...');
    try {
      await mobileFetch(`/api/admin/products/${p.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          categoryId: p.categoryId,
          name: p.name,
          description: p.description,
          imageUrl: p.imageUrl,
          basePriceCentavos: p.basePriceCentavos,
          isAvailable: p.isAvailable,
          isActive: !p.isActive,
          isFeatured: p.isFeatured,
          variations: p.variations.map((v, idx) => ({
            id: v.id,
            name: v.name,
            priceCentavos: v.priceCentavos,
            isAvailable: v.isAvailable,
            displayOrder: idx,
          })),
        }),
      });
      setSyncMsg(`Synced "${p.name}" across all interfaces.`);
      load();
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const toggleCategoryActive = async (c: CategoryDTO) => {
    setSyncMsg('Updating category...');
    try {
      await mobileFetch(`/api/admin/categories/${c.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: c.name,
          description: c.description,
          isActive: !c.isActive,
          displayOrder: c.displayOrder,
        }),
      });
      setSyncMsg(`Category "${c.name}" updated.`);
      load();
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleAddField = async () => {
    if (!builderProduct || !newLabel.trim()) return;
    const fieldKey = newLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    try {
      await mobileFetch(`/api/admin/products/${builderProduct.id}/fields`, {
        method: 'POST',
        body: JSON.stringify({
          fieldKey,
          label: newLabel.trim(),
          fieldType: newType,
          isRequired: newRequired,
          displayOrder: builderProduct.customFields.length,
          isActive: true,
        }),
      });
      setNewLabel('');
      setSyncMsg('Checkout field added.');
      load();
    } catch (err) {
      Alert.alert('Field Error', err instanceof Error ? err.message : 'Failed');
    }
  };

  const handleDeleteField = (f: ProductCustomFieldDTO) => {
    if (!builderProduct) return;
    Alert.alert('Delete Field', `Remove "${f.label}" from checkout?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await mobileFetch(
            `/api/admin/products/${builderProduct.id}/fields/${f.id}`,
            { method: 'DELETE' },
          );
          load();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {syncMsg && (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{syncMsg}</Text>
        </View>
      )}

      <View style={styles.segmentRow}>
        <TouchableOpacity
          style={[styles.segBtn, tab === 'products' && styles.segActive]}
          onPress={() => setTab('products')}
        >
          <Text style={[styles.segText, tab === 'products' && styles.segTextActive]}>
            Products ({products.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segBtn, tab === 'categories' && styles.segActive]}
          onPress={() => setTab('categories')}
        >
          <Text style={[styles.segText, tab === 'categories' && styles.segTextActive]}>
            Categories ({categories.length})
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
        {tab === 'products'
          ? products.map((p) => (
              <View key={p.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.title}>{p.name}</Text>
                    <Text style={styles.sub}>
                      {p.category?.name} • From{' '}
                      {formatPhpFromCentavos(p.basePriceCentavos)}
                    </Text>
                  </View>
                  <Switch
                    value={p.isActive}
                    onValueChange={() => toggleProductActive(p)}
                    trackColor={{ true: BRAND_COLORS.primaryMaroon }}
                  />
                </View>

                <TouchableOpacity
                  style={styles.fieldBtn}
                  onPress={() => setBuilderProduct(p)}
                >
                  <Text style={styles.fieldBtnText}>
                    Checkout Fields ({p.customFields.length}) →
                  </Text>
                </TouchableOpacity>
              </View>
            ))
          : categories.map((c) => (
              <View key={c.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.title}>{c.name}</Text>
                    <Text style={styles.sub}>
                      {c._count?.products ?? 0} assigned products
                    </Text>
                  </View>
                  <Switch
                    value={c.isActive}
                    onValueChange={() => toggleCategoryActive(c)}
                    trackColor={{ true: BRAND_COLORS.primaryMaroon }}
                  />
                </View>
              </View>
            ))}
      </ScrollView>

      <Modal visible={Boolean(builderProduct)} animationType="slide">
        {builderProduct && (
          <ScrollView style={styles.modalBody} contentContainerStyle={{ paddingBottom: 40 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Checkout Fields</Text>
              <TouchableOpacity
                onPress={() => setBuilderProduct(null)}
                style={styles.closeBtn}
              >
                <Text style={{ fontWeight: '800' }}>Done</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.sub}>{builderProduct.name}</Text>

            <View style={{ marginTop: 16 }}>
              {builderProduct.customFields.map((f) => (
                <View key={f.id} style={styles.fieldRow}>
                  <View>
                    <Text style={{ fontWeight: '800', fontSize: 14 }}>{f.label}</Text>
                    <Text style={{ fontSize: 12, color: '#666' }}>
                      {f.fieldType} • {f.isRequired ? 'Required' : 'Optional'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteField(f)}
                    style={styles.delBtn}
                  >
                    <Text style={{ color: BRAND_COLORS.accentRed, fontWeight: '800' }}>
                      Remove
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <View style={styles.addBox}>
              <Text style={{ fontWeight: '800', marginBottom: 8 }}>
                Add Checkout Field
              </Text>
              <TextInput
                style={styles.input}
                value={newLabel}
                onChangeText={setNewLabel}
                placeholder="Field Label (e.g. Player ID)"
              />
              <View style={styles.typeRow}>
                {FIELD_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setNewType(t)}
                    style={[styles.typeChip, newType === t && styles.typeChipActive]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: newType === t ? '#FFF' : '#333',
                      }}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={[styles.rowBetween, { marginVertical: 10 }]}>
                <Text style={{ fontWeight: '700' }}>Required at Checkout</Text>
                <Switch
                  value={newRequired}
                  onValueChange={setNewRequired}
                  trackColor={{ true: BRAND_COLORS.primaryMaroon }}
                />
              </View>
              <TouchableOpacity style={styles.addBtn} onPress={handleAddField}>
                <Text style={{ color: '#FFF', fontWeight: '800' }}>
                  + Add Field
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  banner: {
    backgroundColor: '#D1FAE5',
    padding: 10,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 10,
  },
  bannerText: { fontSize: 12, fontWeight: '700', color: '#065F46' },
  segmentRow: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 4 },
  segBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  segActive: { backgroundColor: BRAND_COLORS.primaryMaroon, borderColor: BRAND_COLORS.primaryMaroon },
  segText: { fontWeight: '700', color: '#444' },
  segTextActive: { color: '#FFF' },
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
  fieldBtn: {
    marginTop: 12,
    backgroundColor: '#FDE8EC',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  fieldBtnText: { color: BRAND_COLORS.primaryMaroon, fontWeight: '800', fontSize: 12 },
  modalBody: { flex: 1, backgroundColor: '#FFF', padding: 20 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: BRAND_COLORS.primaryMaroon },
  closeBtn: { padding: 10, backgroundColor: '#F3F4F6', borderRadius: 10 },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 8,
  },
  delBtn: { padding: 8, backgroundColor: '#FEE2E2', borderRadius: 8 },
  addBox: {
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    marginBottom: 10,
  },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  typeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: '#F3F4F6',
  },
  typeChipActive: { backgroundColor: BRAND_COLORS.primaryMaroon },
  addBtn: {
    backgroundColor: BRAND_COLORS.primaryMaroon,
    borderRadius: 12,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
