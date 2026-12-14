'use client';

import React, { useEffect, useState } from 'react';
import { CategoryDTO } from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reassignTarget, setReassignTarget] = useState<Record<string, string>>({});

  const loadCategories = async () => {
    const token = getAdminAccessToken();
    if (!token) return;
    const res = await apiFetch<{ categories: CategoryDTO[] }>('/api/admin/categories', {
      token,
    });
    setCategories(res.categories);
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
      if (editingId) {
        await apiFetch(`/api/admin/categories/${editingId}`, {
          method: 'PUT',
          token,
          body: JSON.stringify({ name, description, displayOrder, isActive }),
        });
      } else {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          token,
          body: JSON.stringify({ name, description, displayOrder, isActive }),
        });
      }
      resetForm();
      loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category');
    }
  };

  const handleDelete = async (cat: CategoryDTO) => {
    const token = getAdminAccessToken();
    if (!token) return;
    setError(null);

    const assigned = cat._count?.products ?? 0;
    const reassignTo = reassignTarget[cat.id];

    if (assigned > 0 && !reassignTo) {
      setError(
        `Category "${cat.name}" has ${assigned} assigned product(s). Choose a target category to reassign them first.`,
      );
      return;
    }

    if (!window.confirm(`Delete category "${cat.name}"?`)) return;

    try {
      const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : '';
      await apiFetch(`/api/admin/categories/${cat.id}${qs}`, {
        method: 'DELETE',
        token,
      });
      loadCategories();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <AdminShell title="Category Management">
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="h-fit space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm lg:col-span-4"
        >
          <h2 className="text-base font-extrabold text-[#101010]">
            {editingId ? 'Edit Category' : 'New Category'}
          </h2>
          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-[#D94A65]">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Name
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
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <label className="block text-xs font-bold uppercase text-neutral-500">
                Order
              </label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <label className="mt-5 flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="btn-primary flex-1 rounded-xl py-2.5 text-sm font-bold"
            >
              {editingId ? 'Update' : 'Create Category'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3 lg:col-span-8">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold text-[#101010]">
                    {cat.name}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      cat.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-neutral-100 text-neutral-500'
                    }`}
                  >
                    {cat.isActive ? 'ACTIVE' : 'HIDDEN'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  Slug: {cat.slug} • Products: {cat._count?.products ?? 0}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(cat._count?.products ?? 0) > 0 && (
                  <select
                    value={reassignTarget[cat.id] || ''}
                    onChange={(e) =>
                      setReassignTarget((p) => ({ ...p, [cat.id]: e.target.value }))
                    }
                    className="rounded-lg border border-neutral-300 px-2 py-1.5 text-xs"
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
                  }}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-bold hover:bg-neutral-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat)}
                  className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-[#D94A65] hover:bg-red-100"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
