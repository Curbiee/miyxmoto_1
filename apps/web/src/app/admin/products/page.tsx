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

interface VariationDraft {
  id?: string;
  name: string;
  pricePesos: string;
  isAvailable: boolean;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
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

  const loadAll = async () => {
    const token = getAdminAccessToken();
    if (!token) return;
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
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
      if (editingProduct) {
        await apiFetch(`/api/admin/products/${editingProduct.id}`, {
          method: 'PUT',
          token,
          body: JSON.stringify(payload),
        });
        setMsg(`Updated "${name}" across storefront, web, and mobile.`);
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        setMsg(`Created "${name}".`);
      }
      resetProductForm();
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (p: ProductDTO) => {
    if (!window.confirm(`Delete or archive "${p.name}"?`)) return;
    const token = getAdminAccessToken();
    if (!token) return;
    await apiFetch(`/api/admin/products/${p.id}`, { method: 'DELETE', token });
    loadAll();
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
      loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add field');
    }
  };

  const toggleFieldActive = async (f: ProductCustomFieldDTO) => {
    if (!builderProduct) return;
    const token = getAdminAccessToken();
    if (!token) return;
    await apiFetch(`/api/admin/products/${builderProduct.id}/fields/${f.id}`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ ...f, isActive: !f.isActive }),
    });
    loadAll();
  };

  const deleteField = async (f: ProductCustomFieldDTO) => {
    if (!builderProduct || !window.confirm(`Remove field "${f.label}"?`)) return;
    const token = getAdminAccessToken();
    if (!token) return;
    await apiFetch(`/api/admin/products/${builderProduct.id}/fields/${f.id}`, {
      method: 'DELETE',
      token,
    });
    loadAll();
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
    await apiFetch(`/api/admin/products/${builderProduct.id}/fields/reorder`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ orderedIds: copy.map((f) => f.id) }),
    });
    loadAll();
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

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Product Create / Edit Form */}
        <form
          onSubmit={handleSaveProduct}
          className="h-fit space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm lg:col-span-5"
        >
          <h2 className="text-base font-extrabold text-[#101010]">
            {editingProduct ? `Edit: ${editingProduct.name}` : 'Add New Product'}
          </h2>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Product Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Description
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Product Image (URL or Upload)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... or upload"
                className="flex-1 rounded-xl border border-neutral-300 px-3 py-2 text-xs"
              />
              <label className="cursor-pointer rounded-xl bg-neutral-100 px-3 py-2 text-xs font-bold hover:bg-neutral-200">
                Upload
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Variations */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase text-neutral-500">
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
                className="text-xs font-bold text-[#800020] hover:underline"
              >
                + Add Variation
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {variations.map((v, idx) => (
                <div key={idx} className="flex items-center gap-2">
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
                    className="flex-1 rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs"
                  />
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
                    placeholder="PHP"
                    className="w-24 rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs"
                  />
                  {variations.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setVariations((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-xs font-bold text-[#D94A65]"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
              />
              In Stock
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="btn-primary flex-1 rounded-xl py-2.5 text-sm font-bold"
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
            {editingProduct && (
              <button
                type="button"
                onClick={resetProductForm}
                className="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Product List + Dynamic Checkout Information Builder */}
        <div className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[#101010]">
                      {p.name}
                    </span>
                    {!p.isActive && (
                      <span className="rounded-full bg-neutral-200 px-2 py-0.5 text-[10px] font-bold">
                        INACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-neutral-500">
                    {p.category?.name} • {p.variations.length} variations •{' '}
                    {p.customFields.length} checkout fields • From{' '}
                    {formatPhpFromCentavos(p.basePriceCentavos)}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBuilderProduct(p);
                      setFields(p.customFields || []);
                    }}
                    className="rounded-lg bg-[#800020]/10 px-3 py-1.5 text-xs font-bold text-[#800020] hover:bg-[#800020] hover:text-white"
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
                    }}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-bold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p)}
                    className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-[#D94A65]"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Dynamic Checkout Information Builder */}
          {builderProduct && (
            <div className="rounded-2xl border-2 border-[#800020]/30 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                <div>
                  <span className="text-[11px] font-bold uppercase text-[#800020]">
                    Dynamic Checkout Information Builder
                  </span>
                  <h3 className="text-lg font-extrabold text-[#101010]">
                    {builderProduct.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBuilderProduct(null)}
                  className="text-xs font-bold text-neutral-500 hover:text-[#101010]"
                >
                  Close
                </button>
              </div>

              {/* Existing Fields */}
              <div className="mt-4 space-y-2">
                {fields.map((f, idx) => (
                  <div
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#101010]">{f.label}</span>{' '}
                      <span className="rounded bg-neutral-200 px-1.5 py-0.5 text-[10px]">
                        {f.fieldType}
                      </span>{' '}
                      {f.isRequired && (
                        <span className="font-bold text-[#D94A65]">Required</span>
                      )}
                      {!f.isActive && (
                        <span className="ml-1 text-neutral-400">(Disabled)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        className="rounded border bg-white px-2 py-1 font-bold"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        className="rounded border bg-white px-2 py-1 font-bold"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFieldActive(f)}
                        className="rounded border bg-white px-2 py-1 font-semibold"
                      >
                        {f.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteField(f)}
                        className="rounded bg-red-50 px-2 py-1 font-bold text-[#D94A65]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Field Form */}
              <form
                onSubmit={handleAddField}
                className="mt-5 grid gap-3 rounded-xl border border-neutral-200 p-4 sm:grid-cols-2"
              >
                <input
                  type="text"
                  required
                  value={fieldLabel}
                  onChange={(e) => setFieldLabel(e.target.value)}
                  placeholder="Field Label (e.g. Player ID)"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-xs"
                />
                <select
                  value={fieldType}
                  onChange={(e) => setFieldType(e.target.value as CustomFieldType)}
                  className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold"
                >
                  {FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={fieldPlaceholder}
                  onChange={(e) => setFieldPlaceholder(e.target.value)}
                  placeholder="Placeholder"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={fieldInstructions}
                  onChange={(e) => setFieldInstructions(e.target.value)}
                  placeholder="Helper instructions"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-xs"
                />
                {(fieldType === 'dropdown' || fieldType === 'multiple_choice') && (
                  <input
                    type="text"
                    value={fieldOptionsCsv}
                    onChange={(e) => setFieldOptionsCsv(e.target.value)}
                    placeholder="Options (comma-separated, e.g. Asia, America, Europe)"
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-xs sm:col-span-2"
                  />
                )}
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={fieldMinLen}
                    onChange={(e) => setFieldMinLen(e.target.value)}
                    placeholder="Min length"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    value={fieldMaxLen}
                    onChange={(e) => setFieldMaxLen(e.target.value)}
                    placeholder="Max length"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-xs"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={fieldRequired}
                    onChange={(e) => setFieldRequired(e.target.checked)}
                  />
                  Required at Checkout
                </label>
                <button
                  type="submit"
                  className="btn-primary rounded-xl py-2 text-xs font-bold sm:col-span-2"
                >
                  + Add Checkout Field (No Passwords/OTPs Allowed)
                </button>
              </form>

              {/* Live Customer Preview */}
              <div className="mt-5 border-t border-neutral-100 pt-4">
                <h4 className="mb-2 text-xs font-bold uppercase text-neutral-500">
                  Live Customer Checkout Preview
                </h4>
                <DynamicFieldsRenderer
                  fields={fields}
                  values={previewValues}
                  onChange={(k, v) => setPreviewValues((p) => ({ ...p, [k]: v }))}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
