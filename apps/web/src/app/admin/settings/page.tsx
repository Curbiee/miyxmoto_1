'use client';

import React, { useEffect, useState } from 'react';
import { formatManilaDateTime, PAYMENT_METHODS, PaymentMethod } from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';

interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  details: string | null;
  createdAt: string;
  admin: { name: string; email: string } | null;
}

export default function AdminSettingsPage() {
  const [storeName, setStoreName] = useState('MiyxMoto Shop');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [announcementText, setAnnouncementText] = useState('');
  const [manualPaymentInstructions, setManualPaymentInstructions] = useState('');
  const [enabledPaymentMethods, setEnabledPaymentMethods] = useState<PaymentMethod[]>([
    'GCASH',
    'QRPH',
    'MANUAL',
  ]);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadData = async () => {
    const token = getAdminAccessToken();
    if (!token) return;
    const [sRes, lRes] = await Promise.all([
      apiFetch<{ settings: Record<string, unknown> }>('/api/admin/settings', { token }),
      apiFetch<{ logs: AuditLogItem[] }>('/api/admin/audit-logs', { token }),
    ]);
    const s = sRes.settings;
    setStoreName(String(s.storeName || 'MiyxMoto Shop'));
    setTagline(String(s.tagline || ''));
    setDescription(String(s.description || ''));
    setContactEmail(String(s.contactEmail || ''));
    setContactPhone(String(s.contactPhone || ''));
    setAnnouncementText(String(s.announcementText || ''));
    setManualPaymentInstructions(String(s.manualPaymentInstructions || ''));
    setEnabledPaymentMethods(
      (s.enabledPaymentMethods as PaymentMethod[]) || ['GCASH', 'QRPH', 'MANUAL'],
    );
    setMaintenanceMode(Boolean(s.maintenanceMode));
    setMaintenanceMessage(String(s.maintenanceMessage || ''));
    setLogs(lRes.logs);
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleMethod = (m: PaymentMethod) => {
    setEnabledPaymentMethods((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAdminAccessToken();
    if (!token) return;
    await apiFetch('/api/admin/settings', {
      method: 'PUT',
      token,
      body: JSON.stringify({
        storeName,
        tagline,
        description,
        contactEmail,
        contactPhone,
        announcementText,
        manualPaymentInstructions,
        enabledPaymentMethods,
        maintenanceMode,
        maintenanceMessage,
      }),
    });
    setSavedMsg('Store settings saved and synchronized across all interfaces.');
    loadData();
  };

  return (
    <AdminShell title="Store Settings & Audit Logs">
      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm lg:col-span-6"
        >
          <h2 className="text-base font-extrabold text-[#101010]">
            Store Configuration (PHP • Asia/Manila)
          </h2>
          {savedMsg && (
            <div className="rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
              {savedMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Store Name
            </label>
            <input
              type="text"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-500">
                Contact Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-neutral-500">
                Contact Phone
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Announcement Banner
            </label>
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Enabled Payment Methods
            </label>
            <div className="mt-2 flex flex-wrap gap-3">
              {PAYMENT_METHODS.map((m) => (
                <label key={m} className="flex items-center gap-1.5 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={enabledPaymentMethods.includes(m)}
                    onChange={() => toggleMethod(m)}
                  />
                  {m}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-neutral-500">
              Manual Payment Instructions
            </label>
            <textarea
              rows={2}
              value={manualPaymentInstructions}
              onChange={(e) => setManualPaymentInstructions(e.target.value)}
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
            <label className="flex items-center gap-2 text-sm font-bold text-[#800020]">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
              />
              Enable Storefront Maintenance Mode
            </label>
            <input
              type="text"
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder="Maintenance message"
              className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="btn-primary w-full rounded-xl py-3 text-sm font-bold"
          >
            Save Store Settings
          </button>
        </form>

        {/* Audit Logs */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm lg:col-span-6">
          <h2 className="text-base font-extrabold text-[#101010]">
            Recent Audit Logs
          </h2>
          <div className="mt-4 max-h-[600px] space-y-2.5 overflow-y-auto">
            {logs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-neutral-100 bg-neutral-50 p-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#800020]">{log.action}</span>
                  <span className="text-neutral-400">
                    {formatManilaDateTime(log.createdAt)}
                  </span>
                </div>
                <div className="mt-1 text-neutral-600">
                  {log.entityType} • By: {log.admin?.name || 'System'}
                </div>
                {log.details && (
                  <div className="mt-1 truncate font-mono text-[11px] text-neutral-500">
                    {log.details}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
