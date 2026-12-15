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
import { StatusPill } from '../components/StatusPill';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { useMobileToast } from '../components/MobileToast';
import { MOBILE_THEME, sharedStyles } from '../theme';

export function CatalogScreen() {
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const toast = useMobileToast();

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
      setLoaded(true);
      if (builderProduct) {
        const updated = pRes.products.find((p) => p.id === builderProduct.id);
        if (updated) setBuilderProduct(updated);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load catalog';
      setSyncMsg(message);
      toast.error(message);
    } finally {
      setLoaded(true);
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
      const message = `Synced "${p.name}" across all interfaces.`;
      setSyncMsg(message);
      toast.success(message, 'Product updated');
      load();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Update failed';
      setSyncMsg(message);
      toast.error(message);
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
      const message = `Category "${c.name}" updated.`;
      setSyncMsg(message);
      toast.success(message, 'Category updated');
      load();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Update failed';
      setSyncMsg(message);
      toast.error(message);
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
      toast.success('Checkout field added.', 'Field builder');
      load();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add field';
      setSyncMsg(message);
      toast.error(message);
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
          try {
            await mobileFetch(
              `/api/admin/products/${builderProduct.id}/fields/${f.id}`,
              { method: 'DELETE' },
            );
            toast.success(`Removed "${f.label}".`, 'Field builder');
            load();
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Failed to remove field');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {syncMsg && (
        <View style={[sharedStyles.banner, { backgroundColor: '#D1FAE5' }]}>
          <Text style={sharedStyles.bannerText}>{syncMsg}</Text>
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
        {!loaded && products.length === 0 && categories.length === 0 ? (
          <LoadingSkeleton />
        ) : tab === 'products'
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
                    trackColor={{ true: BRAND_COLORS.primaryMaroon, false: '#D4D4D8' }}
                    thumbColor={BRAND_COLORS.white}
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
                    trackColor={{ true: BRAND_COLORS.primaryMaroon, false: '#D4D4D8' }}
                    thumbColor={BRAND_COLORS.white}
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
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontWeight: '800', fontSize: 14 }}>{f.label}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
                      <Text style={{ fontSize: 12, color: MOBILE_THEME.muted }}>{f.fieldType}</Text>
                      <StatusPill value={f.isRequired ? 'Required' : 'Optional'} />
                    </View>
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
                  trackColor={{ true: BRAND_COLORS.primaryMaroon, false: '#D4D4D8' }}
                  thumbColor={BRAND_COLORS.white}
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
  container: sharedStyles.screen,
  segmentRow: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 4 },
  segBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: MOBILE_THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: MOBILE_THEME.border,
  },
  segActive: { backgroundColor: BRAND_COLORS.primaryMaroon, borderColor: BRAND_COLORS.primaryMaroon },
  segText: { fontWeight: '800', color: MOBILE_THEME.muted },
  segTextActive: { color: MOBILE_THEME.surface },
  card: sharedStyles.card,
  rowBetween: sharedStyles.rowBetween,
  title: sharedStyles.title,
  sub: sharedStyles.sub,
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
    ...sharedStyles.input,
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
    ...sharedStyles.primaryButton,
    minHeight: 46,
  },
});
