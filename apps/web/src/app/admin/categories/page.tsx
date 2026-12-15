'use client';

import React, { useEffect, useState } from 'react';
import { CategoryDTO } from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';
import { useToast } from '@/components/Toast';
import { ListSkeleton } from '@/components/Skeleton';

export default function AdminCategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reassignTarget, setReassignTarget] = useState<Record<string, string>>({});

  const loadCategories = async () => {
    const token = getAdminAccessToken();
    if (!token) {
      setLoadingCategories(false);
      return;
    }
    try {
      const res = await apiFetch<{ categories: CategoryDTO[] }>('/api/admin/categories', {
        token,
      });
      setCategories(res.categories);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load categories.', 'Categories');
    } finally {
      setLoadingCategories(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setDisplayOrder(0);
    setIsActive(true);
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAdminAccessToken();
    if (!token) return;
    setError(null);

    try {
      setSaving(true);
      if (editingId) {
        await apiFetch(`/api/admin/categories/${editingId}`, {
          method: 'PUT',
          token,
          body: JSON.stringify({ name, description, displayOrder, isActive }),
        });
        toast.success(`Category "${name}" updated.`, 'Category updated');
      } else {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          token,
          body: JSON.stringify({ name, description, displayOrder, isActive }),
        });
        toast.success(`Category "${name}" created.`, 'Category created');
      }
      resetForm();
      await loadCategories();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save category';
      setError(message);
      toast.error(message, 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: CategoryDTO) => {
    const token = getAdminAccessToken();
    if (!token) return;
    setError(null);

    const assigned = cat._count?.products ?? 0;
    const reassignTo = reassignTarget[cat.id];

    if (assigned > 0 && !reassignTo) {
      const message = `Category "${cat.name}" has ${assigned} assigned product(s). Choose a target category to reassign them first.`;
      setError(message);
      toast.error(message, 'Reassignment needed');
      return;
    }

    if (!window.confirm(`Delete category "${cat.name}"?`)) return;

    try {
      setDeletingId(cat.id);
      const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : '';
      await apiFetch(`/api/admin/categories/${cat.id}${qs}`, {
        method: 'DELETE',
        token,
      });
      toast.success(`Category "${cat.name}" deleted.`, 'Category deleted');
      await loadCategories();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed';
      setError(message);
      toast.error(message, 'Delete failed');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminShell title="Category Management">
      <div className="grid gap-5 xl:grid-cols-12 xl:gap-6">
        <form
          onSubmit={handleSave}
          className="card h-fit space-y-4 p-4 sm:p-6 xl:col-span-4"
        >
          <div className="border-b border-neutral-100 pb-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#800020]">Catalog</p>
            <h2 className="mt-1 text-base font-extrabold text-[#101010] sm:text-lg">
              {editingId ? 'Edit Category' : 'New Category'}
            </h2>
            <p className="mt-1 text-xs text-neutral-500">Organize products into clear, customer-friendly groups.</p>
          </div>
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-[#D94A65]">
              {error}
            </div>
          )}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="field mt-1.5 w-full text-sm"
              placeholder="e.g. Game Credits"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="field mt-1.5 w-full text-sm"
              placeholder="Optional short description"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Display Order
              </label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="field mt-1.5 w-full text-sm"
              />
            </div>
            <label className="flex min-h-[44px] items-center gap-2 self-end rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm font-semibold text-neutral-800">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <span className="inline-flex items-center gap-1">Saving<span className="loading-dots" aria-hidden="true" /></span>
              ) : (
                editingId ? 'Update Category' : 'Create Category'
              )}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3 xl:col-span-8">
          {loadingCategories ? (
            <div className="card p-4 sm:p-5">
              <ListSkeleton rows={4} />
            </div>
          ) : categories.length === 0 ? (
            <div className="card border-dashed p-8 text-center text-sm text-neutral-500">
              No categories yet. Create one to start organizing products.
            </div>
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className="card p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-extrabold text-[#101010]">
                        {cat.name}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${
                          cat.isActive
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                            : 'bg-neutral-100 text-neutral-600 ring-neutral-200'
                        }`}
                      >
                        {cat.isActive ? 'ACTIVE' : 'HIDDEN'}
                      </span>
                      <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[10px] font-bold text-neutral-600 ring-1 ring-neutral-200">
                        {cat._count?.products ?? 0} product{(cat._count?.products ?? 0) === 1 ? '' : 's'}
                      </span>
                    </div>
                    {cat.description ? (
                      <p className="mt-2 text-sm text-neutral-600">{cat.description}</p>
                    ) : null}
                    <p className="mt-2 text-xs text-neutral-500">
                      Slug: <span className="font-medium text-neutral-700">{cat.slug}</span> · Order: {cat.displayOrder}
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap lg:w-auto lg:justify-end">
                    {(cat._count?.products ?? 0) > 0 && (
                      <select
                        value={reassignTarget[cat.id] || ''}
                        onChange={(e) =>
                          setReassignTarget((p) => ({ ...p, [cat.id]: e.target.value }))
                        }
                        className="field min-h-[44px] w-full bg-white text-sm sm:w-[220px]"
                        aria-label={`Reassign products from ${cat.name}`}
                      >
                        <option value="">Reassign to...</option>
                        {categories
                          .filter((other) => other.id !== cat.id)
                          .map((other) => (
                            <option key={other.id} value={other.id}>
                              {other.name}
                            </option>
                          ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cat.id);
                        setName(cat.name);
                        setDescription(cat.description || '');
                        setDisplayOrder(cat.displayOrder);
                        setIsActive(cat.isActive);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-bold text-neutral-800 hover:bg-neutral-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      disabled={deletingId === cat.id}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-red-50 px-4 py-2 text-sm font-bold text-[#D94A65] hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {deletingId === cat.id ? (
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
      </div>
    </AdminShell>
  );
}
