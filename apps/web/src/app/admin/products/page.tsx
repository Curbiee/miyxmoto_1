'use client';

import React, { useEffect, useState } from 'react';
import {
  CategoryDTO,
  CustomFieldType,
  FIELD_TYPES,
  formatPhpFromCentavos,
  ProductCustomFieldDTO,
  ProductDTO,
} from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';
import { DynamicFieldsRenderer } from '@/components/DynamicFieldsRenderer';
import { useToast } from '@/components/Toast';
import { ListSkeleton } from '@/components/Skeleton';

interface VariationDraft {
  id?: string;
  name: string;
  pricePesos: string;
  isAvailable: boolean;
}

export default function AdminProductsPage() {
  const toast = useToast();
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [editingProduct, setEditingProduct] = useState<ProductDTO | null>(null);

  // Product form state
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [variations, setVariations] = useState<VariationDraft[]>([
    { name: 'Standard', pricePesos: '100', isAvailable: true },
  ]);

  // Dynamic Checkout Field Builder state
  const [builderProduct, setBuilderProduct] = useState<ProductDTO | null>(null);
  const [fields, setFields] = useState<ProductCustomFieldDTO[]>([]);
  const [fieldKey, setFieldKey] = useState('');
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState<CustomFieldType>('text');
  const [fieldPlaceholder, setFieldPlaceholder] = useState('');
  const [fieldInstructions, setFieldInstructions] = useState('');
  const [fieldRequired, setFieldRequired] = useState(true);
  const [fieldOptionsCsv, setFieldOptionsCsv] = useState('');
  const [fieldMinLen, setFieldMinLen] = useState('');
  const [fieldMaxLen, setFieldMaxLen] = useState('');
  const [previewValues, setPreviewValues] = useState<Record<string, string>>({});

  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [addingField, setAddingField] = useState(false);
  const [fieldActionKey, setFieldActionKey] = useState<string | null>(null);

  const loadAll = async () => {
    const token = getAdminAccessToken();
    if (!token) {
      setLoadingProducts(false);
      return;
    }
    try {
      const [pRes, cRes] = await Promise.all([
        apiFetch<{ products: ProductDTO[] }>('/api/admin/products', { token }),
        apiFetch<{ categories: CategoryDTO[] }>('/api/admin/categories', { token }),
      ]);
      setProducts(pRes.products);
      setCategories(cRes.categories);
      if (!categoryId && cRes.categories.length > 0) {
        setCategoryId(cRes.categories[0].id);
      }
      if (builderProduct) {
        const updated = pRes.products.find((p) => p.id === builderProduct.id);
        if (updated) {
          setBuilderProduct(updated);
          setFields(updated.customFields || []);
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load products.', 'Products');
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const resetProductForm = () => {
    setEditingProduct(null);
    setName('');
    setDescription('');
    setImageUrl('');
    setIsAvailable(true);
    setIsActive(true);
    setIsFeatured(false);
    setVariations([{ name: 'Standard', pricePesos: '100', isAvailable: true }]);
    setError(null);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const token = getAdminAccessToken();
    if (!token) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const res = await apiFetch<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        token,
        body: fd,
      });
      setImageUrl(res.url);
      toast.success('Image uploaded.', 'Upload complete');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Image upload failed';
      setError(message);
      toast.error(message, 'Upload failed');
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAdminAccessToken();
    if (!token) return;
    setError(null);
    setMsg(null);

    const payload = {
      categoryId,
      name,
      description,
      imageUrl: imageUrl || null,
      isAvailable,
      isActive,
      isFeatured,
      variations: variations.map((v, idx) => ({
        id: v.id,
        name: v.name,
        priceCentavos: Math.round(Number(v.pricePesos || 0) * 100),
        isAvailable: v.isAvailable,
        displayOrder: idx,
      })),
    };

    try {
      setSavingProduct(true);
      if (editingProduct) {
        await apiFetch(`/api/admin/products/${editingProduct.id}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(payload),
        });
        const message = `Updated "${name}" across storefront, web, and mobile.`;
        setMsg(message);
        toast.success(message, 'Product updated');
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        const message = `Created "${name}".`;
        setMsg(message);
        toast.success(message, 'Product created');
      }
      resetProductForm();
      await loadAll();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save product';
      setError(message);
      toast.error(message, 'Save failed');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (p: ProductDTO) => {
    if (!window.confirm(`Delete or archive "${p.name}"?`)) return;
    const token = getAdminAccessToken();
    if (!token) return;
    try {
      setDeletingProductId(p.id);
      await apiFetch(`/api/admin/products/${p.id}`, { method: 'DELETE', token });
      toast.success(`"${p.name}" was removed or archived.`, 'Product deleted');
      await loadAll();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete product';
      setError(message);
      toast.error(message, 'Delete failed');
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleAddField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!builderProduct) return;
    const token = getAdminAccessToken();
    if (!token) return;
    setError(null);

    const key =
      fieldKey.trim() ||
      fieldLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');

    const validationRules: Record<string, unknown> = {};
    if (fieldMinLen) validationRules.minLength = Number(fieldMinLen);
    if (fieldMaxLen) validationRules.maxLength = Number(fieldMaxLen);
    if (
      (fieldType === 'dropdown' || fieldType === 'multiple_choice') &&
      fieldOptionsCsv.trim()
    ) {
      validationRules.options = fieldOptionsCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    try {
      setAddingField(true);
      await apiFetch(`/api/admin/products/${builderProduct.id}/fields`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          fieldKey: key,
          label: fieldLabel,
          fieldType,
          placeholder: fieldPlaceholder || null,
          instructions: fieldInstructions || null,
          isRequired: fieldRequired,
          validationRules:
            Object.keys(validationRules).length > 0 ? validationRules : null,
          displayOrder: fields.length,
          isActive: true,
        }),
      });
      setFieldKey('');
      setFieldLabel('');
      setFieldPlaceholder('');
      setFieldInstructions('');
      setFieldOptionsCsv('');
      setFieldMinLen('');
      setFieldMaxLen('');
      toast.success(`Added checkout field "${fieldLabel}".`, 'Field added');
      await loadAll();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not add field';
      setError(message);
      toast.error(message, 'Field not added');
    } finally {
      setAddingField(false);
    }
  };

  const toggleFieldActive = async (f: ProductCustomFieldDTO) => {
    if (!builderProduct) return;
    const token = getAdminAccessToken();
    if (!token) return;
    try {
      setFieldActionKey(`toggle:${f.id}`);
      await apiFetch(`/api/admin/products/${builderProduct.id}/fields/${f.id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ ...f, isActive: !f.isActive }),
      });
      toast.success(`"${f.label}" ${f.isActive ? 'disabled' : 'enabled'}.`, 'Field updated');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update field.', 'Update failed');
    } finally {
      setFieldActionKey(null);
    }
  };

  const deleteField = async (f: ProductCustomFieldDTO) => {
    if (!builderProduct || !window.confirm(`Remove field "${f.label}"?`)) return;
    const token = getAdminAccessToken();
    if (!token) return;
    try {
      setFieldActionKey(`delete:${f.id}`);
      await apiFetch(`/api/admin/products/${builderProduct.id}/fields/${f.id}`, {
        method: 'DELETE',
        token,
      });
      toast.success(`Removed "${f.label}".`, 'Field removed');
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove field.', 'Delete failed');
    } finally {
      setFieldActionKey(null);
    }
  };

  const moveField = async (index: number, dir: -1 | 1) => {
    if (!builderProduct) return;
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setFields(copy);

    const token = getAdminAccessToken();
    if (!token) return;
    try {
      setFieldActionKey(`move:${moved.id}`);
      await apiFetch(`/api/admin/products/${builderProduct.id}/fields/reorder`, {
        method: 'PUT',
        token,
        body: JSON.stringify({ orderedIds: copy.map((f) => f.id) }),
      });
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not reorder fields.', 'Reorder failed');
      await loadAll();
    } finally {
      setFieldActionKey(null);
    }
  };

  return (
    <AdminShell title="Products & Dynamic Checkout Builder">
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-[#D94A65]">
          {error}
        </div>
      )}
      {msg && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-12 xl:gap-6">
        {/* Product Create / Edit Form */}
        <form
          onSubmit={handleSaveProduct}
          className="card h-fit space-y-4 p-4 sm:p-5 xl:col-span-5"
        >
          <div className="border-b border-neutral-100 pb-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#800020]">Catalog</p>
            <h2 className="mt-1 text-base font-extrabold text-[#101010] sm:text-lg">
              {editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Product'}
            </h2>
            <p className="mt-1 text-xs text-neutral-500">Create products and manage variations for checkout.</p>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="field mt-1.5 w-full bg-white text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Product Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field mt-1.5 w-full text-sm"
              placeholder="e.g. Mobile Legends Diamonds"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Description
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="field mt-1.5 w-full text-sm"
              placeholder="Describe what the customer is buying..."
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Product Image (URL or Upload)
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or upload"
                className="field min-w-0 flex-1 text-sm"
              />
              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-800 ring-1 ring-neutral-200 hover:bg-neutral-200">
                Upload Image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
            {imageUrl ? (
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-2">
                <img src={imageUrl} alt="Product preview" className="h-16 w-16 rounded-lg border border-neutral-200 bg-white object-cover" />
                <p className="min-w-0 truncate text-xs text-neutral-500">{imageUrl}</p>
              </div>
            ) : null}
          </div>

          {/* Variations */}
          <div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Variations / Denominations (PHP)
              </label>
              <button
                type="button"
                onClick={() =>
                  setVariations((v) => [
                    ...v,
                    { name: '', pricePesos: '100', isAvailable: true },
                  ])
                }
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#800020]/20 bg-[#800020]/5 px-3 py-2 text-sm font-semibold text-[#800020] hover:bg-[#800020]/10"
              >
                + Add Variation
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {variations.map((v, idx) => (
                <div key={idx} className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3">
                  <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_140px_auto] sm:items-end">
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-neutral-500">Name</label>
                      <input
                        type="text"
                        required
                        value={v.name}
                        onChange={(e) =>
                          setVariations((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Variation name"
                        className="field w-full bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-neutral-500">Price (PHP)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        value={v.pricePesos}
                        onChange={(e) =>
                          setVariations((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, pricePesos: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="0.00"
                        className="field w-full bg-white text-sm"
                      />
                    </div>
                    <div className="flex items-end">
                      {variations.length > 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setVariations((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-[#D94A65] hover:bg-red-100 sm:w-auto"
                          aria-label={`Remove variation ${idx + 1}`}
                        >
                          Remove
                        </button>
                      ) : (
                        <div className="hidden min-h-[44px] sm:block" />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-2 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 text-sm sm:grid-cols-3">
            <label className="flex min-h-[44px] items-center gap-2 font-medium text-neutral-800">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
              In Stock
            </label>
            <label className="flex min-h-[44px] items-center gap-2 font-medium text-neutral-800">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
            <label className="flex min-h-[44px] items-center gap-2 font-medium text-neutral-800">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured
            </label>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={savingProduct}
              className="btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {savingProduct ? (
                <span className="inline-flex items-center gap-1">Saving<span className="loading-dots" aria-hidden="true" /></span>
              ) : (
                editingProduct ? 'Save Changes' : 'Create Product'
              )}
            </button>
            {editingProduct && (
              <button
                type="button"
                onClick={resetProductForm}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Product List + Dynamic Checkout Information Builder */}
        <div className="space-y-5 xl:col-span-7">
          <div className="space-y-3">
            {loadingProducts ? (
              <div className="card p-4 sm:p-5">
                <ListSkeleton rows={4} />
              </div>
            ) : products.length === 0 ? (
              <div className="card border-dashed p-8 text-center text-sm text-neutral-500">
                No products yet. Create your first product using the form.
              </div>
            ) : (
              products.map((p) => (
                <div
                  key={p.id}
                  className="card p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-[#101010]">
                          {p.name}
                        </span>
                        {!p.isActive && (
                          <span className="rounded-full bg-neutral-200 px-2.5 py-1 text-[10px] font-bold text-neutral-700">
                            INACTIVE
                          </span>
                        )}
                        {p.isFeatured && (
                          <span className="rounded-full bg-[#800020]/10 px-2.5 py-1 text-[10px] font-bold text-[#800020]">
                            FEATURED
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs leading-relaxed text-neutral-500">
                        {p.category?.name || 'Uncategorized'} • {p.variations.length} variation{p.variations.length === 1 ? '' : 's'} • {p.customFields.length} checkout field{p.customFields.length === 1 ? '' : 's'}
                      </div>
                      <div className="mt-2 text-sm font-semibold text-[#101010]">
                        From {formatPhpFromCentavos(p.basePriceCentavos)}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:w-auto sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => {
                          setBuilderProduct(p);
                          setFields(p.customFields || []);
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#800020]/10 px-3 py-2 text-sm font-bold text-[#800020] hover:bg-[#800020] hover:text-white"
                      >
                        Checkout Fields
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(p);
                          setName(p.name);
                          setCategoryId(p.categoryId);
                          setDescription(p.description);
                          setImageUrl(p.imageUrl || '');
                          setIsAvailable(p.isAvailable);
                          setIsActive(p.isActive);
                          setIsFeatured(p.isFeatured);
                          setVariations(
                            p.variations.map((v) => ({
                              id: v.id,
                              name: v.name,
                              pricePesos: (v.priceCentavos / 100).toFixed(2),
                              isAvailable: v.isAvailable,
                            })),
                          );
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-bold text-neutral-800 hover:bg-neutral-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p)}
                        disabled={deletingProductId === p.id}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-[#D94A65] hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deletingProductId === p.id ? (
                          <span className="inline-flex items-center gap-1">Deleting<span className="loading-dots" aria-hidden="true" /></span>
                        ) : (
                          'Delete'
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Dynamic Checkout Information Builder */}
          {builderProduct && (
            <div className="card border-[#800020]/25 p-4 ring-1 ring-[#800020]/10 sm:p-6">
              <div className="flex flex-col gap-3 border-b border-neutral-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#800020]">
                    Dynamic Checkout Information Builder
                  </span>
                  <h3 className="mt-1 text-lg font-extrabold text-[#101010]">
                    {builderProduct.name}
                  </h3>
                  <p className="mt-1 text-xs text-neutral-500">Add the info customers must provide at checkout (no passwords/OTPs).</p>
                </div>
                <button
                  type="button"
                  onClick={() => setBuilderProduct(null)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
                >
                  Close Builder
                </button>
              </div>

              {/* Existing Fields */}
              <div className="mt-4 space-y-2">
                {fields.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-4 text-sm text-neutral-500">
                    No checkout fields yet. Add one below.
                  </div>
                ) : (
                  fields.map((f, idx) => (
                    <div
                      key={f.id}
                      className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 sm:p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#101010]">{f.label}</span>
                            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-neutral-600 ring-1 ring-neutral-200">
                              {f.fieldType}
                            </span>
                            {f.isRequired && (
                              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-[#D94A65] ring-1 ring-red-100">Required</span>
                            )}
                            {!f.isActive && (
                              <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[10px] font-bold text-neutral-600">Disabled</span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-neutral-500">Key: {f.fieldKey}{f.placeholder ? ` • Placeholder: ${f.placeholder}` : ''}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
                          <button
                            type="button"
                            onClick={() => moveField(idx, -1)}
                            disabled={fieldActionKey !== null}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {fieldActionKey === `move:${f.id}` ? <span className="loading-dots" aria-hidden="true" /> : 'Up'}
                          </button>
                          <button
                            type="button"
                            onClick={() => moveField(idx, 1)}
                            disabled={fieldActionKey !== null}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {fieldActionKey === `move:${f.id}` ? <span className="loading-dots" aria-hidden="true" /> : 'Down'}
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleFieldActive(f)}
                            disabled={fieldActionKey !== null}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {fieldActionKey === `toggle:${f.id}` ? <span className="loading-dots" aria-hidden="true" /> : (f.isActive ? 'Disable' : 'Enable')}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteField(f)}
                            disabled={fieldActionKey !== null}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-[#D94A65] hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {fieldActionKey === `delete:${f.id}` ? <span className="loading-dots" aria-hidden="true" /> : 'Delete'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add Field Form */}
              <form
                onSubmit={handleAddField}
                className="mt-5 grid gap-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <p className="text-sm font-bold text-[#101010]">Add a checkout field</p>
                  <p className="mt-0.5 text-xs text-neutral-500">Use labels your customers understand (Player ID, Server, Email, etc.).</p>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Field Label</label>
                  <input
                    type="text"
                    required
                    value={fieldLabel}
                    onChange={(e) => setFieldLabel(e.target.value)}
                    placeholder="e.g. Player ID"
                    className="field w-full text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Field Type</label>
                  <select
                    value={fieldType}
                    onChange={(e) => setFieldType(e.target.value as CustomFieldType)}
                    className="field w-full bg-white text-sm font-semibold"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Placeholder</label>
                  <input
                    type="text"
                    value={fieldPlaceholder}
                    onChange={(e) => setFieldPlaceholder(e.target.value)}
                    placeholder="Placeholder text"
                    className="field w-full text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Helper Instructions</label>
                  <input
                    type="text"
                    value={fieldInstructions}
                    onChange={(e) => setFieldInstructions(e.target.value)}
                    placeholder="Optional instructions"
                    className="field w-full text-sm"
                  />
                </div>
                {(fieldType === 'dropdown' || fieldType === 'multiple_choice') && (
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Options (comma-separated)</label>
                    <input
                      type="text"
                      value={fieldOptionsCsv}
                      onChange={(e) => setFieldOptionsCsv(e.target.value)}
                      placeholder="Asia, America, Europe"
                      className="field w-full text-sm"
                    />
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Min Length</label>
                  <input
                    type="number"
                    value={fieldMinLen}
                    onChange={(e) => setFieldMinLen(e.target.value)}
                    placeholder="Optional"
                    className="field w-full text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Max Length</label>
                  <input
                    type="number"
                    value={fieldMaxLen}
                    onChange={(e) => setFieldMaxLen(e.target.value)}
                    placeholder="Optional"
                    className="field w-full text-sm"
                  />
                </div>
                <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm font-semibold text-neutral-800 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={fieldRequired}
                    onChange={(e) => setFieldRequired(e.target.checked)}
                  />
                  Required at checkout
                </label>
                <button
                  type="submit"
                  disabled={addingField}
                  className="btn-primary inline-flex min-h-[48px] items-center justify-center rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
                >
                  {addingField ? (
                    <span className="inline-flex items-center gap-1">Adding<span className="loading-dots" aria-hidden="true" /></span>
                  ) : (
                    '+ Add Checkout Field'
                  )}
                </button>
              </form>

              {/* Live Customer Preview */}
              <div className="mt-5 border-t border-neutral-100 pt-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                    Live Customer Checkout Preview
                  </h4>
                  <span className="text-[11px] text-neutral-400">Preview only</span>
                </div>
                <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4">
                  <DynamicFieldsRenderer
                    fields={fields}
                    values={previewValues}
                    onChange={(k, v) => setPreviewValues((p) => ({ ...p, [k]: v }))}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
