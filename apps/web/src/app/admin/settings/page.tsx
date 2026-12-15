'use client';

import React, { useEffect, useState } from 'react';
import { formatManilaDateTime, PAYMENT_METHODS, PaymentMethod } from '@miyxmoto/shared';
import { apiFetch, getAdminAccessToken } from '@/lib/api';
import { AdminShell } from '@/components/AdminShell';
import { useToast } from '@/components/Toast';
import { ListSkeleton } from '@/components/Skeleton';

interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  details: string | null;
  createdAt: string;
  admin: { name: string; email: string } | null;
}

export default function AdminSettingsPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingQr, setUploadingQr] = useState<string | null>(null);
  const [storeName, setStoreName] = useState('MiyxMoto Shop');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [announcementText, setAnnouncementText] = useState('');
  const [manualPaymentInstructions, setManualPaymentInstructions] = useState('');
  const [gcashAccountName, setGcashAccountName] = useState('');
  const [gcashAccountNumber, setGcashAccountNumber] = useState('');
  const [gcashQrUrl, setGcashQrUrl] = useState('');
  const [maribankAccountName, setMaribankAccountName] = useState('');
  const [maribankAccountNumber, setMaribankAccountNumber] = useState('');
  const [maribankQrUrl, setMaribankQrUrl] = useState('');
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
    if (!token) {
      setLoading(false);
      return;
    }
    try {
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
      setGcashAccountName(String(s.gcashAccountName || ''));
      setGcashAccountNumber(String(s.gcashAccountNumber || ''));
      setGcashQrUrl(String(s.gcashQrUrl || ''));
      setMaribankAccountName(String(s.maribankAccountName || ''));
      setMaribankAccountNumber(String(s.maribankAccountNumber || ''));
      setMaribankQrUrl(String(s.maribankQrUrl || ''));
      setEnabledPaymentMethods(
        (s.enabledPaymentMethods as PaymentMethod[]) || ['GCASH', 'QRPH', 'MANUAL'],
      );
      setMaintenanceMode(Boolean(s.maintenanceMode));
      setMaintenanceMessage(String(s.maintenanceMessage || ''));
      setLogs(lRes.logs);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load settings.', 'Settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleMethod = (m: PaymentMethod) => {
    setEnabledPaymentMethods((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m],
    );
  };

  const handleQrUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void,
    label: string,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const token = getAdminAccessToken();
    if (!token) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      setUploadingQr(label);
      const res = await apiFetch<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        token,
        body: fd,
      });
      setter(res.url);
      toast.success(`${label} QR uploaded.`, 'Upload complete');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'QR upload failed.', 'Upload failed');
    } finally {
      setUploadingQr(null);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAdminAccessToken();
    if (!token) return;
    try {
      setSaving(true);
      setSavedMsg(null);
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
          gcashAccountName: gcashAccountName || null,
          gcashAccountNumber: gcashAccountNumber || null,
          gcashQrUrl: gcashQrUrl || null,
          maribankAccountName: maribankAccountName || null,
          maribankAccountNumber: maribankAccountNumber || null,
          maribankQrUrl: maribankQrUrl || null,
          enabledPaymentMethods,
          maintenanceMode,
          maintenanceMessage,
        }),
      });
      const message = 'Store settings saved and synchronized across all interfaces.';
      setSavedMsg(message);
      toast.success(message, 'Settings saved');
      await loadData();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save settings.';
      setSavedMsg(message);
      toast.error(message, 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="Store Settings & Audit Logs">
      <div className="grid gap-5 xl:grid-cols-12 xl:gap-6">
        <form
          onSubmit={handleSave}
          className="card space-y-5 p-4 sm:p-6 xl:col-span-7"
        >
          <div className="border-b border-neutral-100 pb-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#800020]">Configuration</p>
            <h2 className="mt-1 text-base font-extrabold text-[#101010] sm:text-lg">
              Store Settings (PHP · Asia/Manila)
            </h2>
            <p className="mt-1 text-sm text-neutral-600">Update storefront details, payment instructions, and maintenance mode.</p>
          </div>
          {savedMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
              {savedMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Store Name
              </label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="field mt-1.5 w-full text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Tagline
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="field mt-1.5 w-full text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Contact Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="field mt-1.5 w-full text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
                Contact Phone
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="field mt-1.5 w-full text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Announcement Banner
            </label>
            <input
              type="text"
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="field mt-1.5 w-full text-sm"
              placeholder="Optional message shown to customers"
            />
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Enabled Payment Methods
            </label>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {PAYMENT_METHODS.map((m) => (
                <label key={m} className="flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm font-semibold text-neutral-800">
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
            <label className="block text-[11px] font-bold uppercase tracking-wide text-neutral-500">
              Manual Payment Instructions
            </label>
            <textarea
              rows={3}
              value={manualPaymentInstructions}
              onChange={(e) => setManualPaymentInstructions(e.target.value)}
              className="field mt-1.5 w-full text-sm"
              placeholder="Instructions customers see for manual payment"
            />
          </div>

          {/* Seller GCash Details */}
          <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
            <div>
              <h3 className="text-sm font-extrabold text-[#800020]">
                Seller GCash Details
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500">Shown to buyers at checkout when GCash/manual is used.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Account Name</label>
                <input
                  type="text"
                  value={gcashAccountName}
                  onChange={(e) => setGcashAccountName(e.target.value)}
                  placeholder="GCash Account Name"
                  className="field w-full bg-white text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Account Number</label>
                <input
                  type="text"
                  value={gcashAccountNumber}
                  onChange={(e) => setGcashAccountNumber(e.target.value)}
                  placeholder="09XX..."
                  className="field w-full bg-white text-sm"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={gcashQrUrl}
                onChange={(e) => setGcashQrUrl(e.target.value)}
                placeholder="GCash QR Image URL (or upload)"
                className="field min-w-0 flex-1 bg-white text-sm"
              />
              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-100">
                {uploadingQr === 'GCash' ? <span className="inline-flex items-center gap-1">Uploading<span className="loading-dots" aria-hidden="true" /></span> : 'Upload QR'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleQrUpload(e, setGcashQrUrl, 'GCash')}
                  className="hidden"
                />
              </label>
            </div>
            {gcashQrUrl && (
              <div className="rounded-xl border border-neutral-200 bg-white p-3">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-neutral-500">GCash QR Preview</p>
                <img
                  src={gcashQrUrl}
                  alt="GCash QR Preview"
                  className="h-40 w-40 max-w-full rounded-lg border border-neutral-200 bg-white object-contain p-1"
                />
              </div>
            )}
          </div>

          {/* Seller MariBank Details */}
          <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
            <div>
              <h3 className="text-sm font-extrabold text-[#800020]">
                Seller MariBank / QR Ph Details
              </h3>
              <p className="mt-0.5 text-xs text-neutral-500">Shown to buyers at checkout when QR Ph/manual is used.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Account Name</label>
                <input
                  type="text"
                  value={maribankAccountName}
                  onChange={(e) => setMaribankAccountName(e.target.value)}
                  placeholder="MariBank Account Name"
                  className="field w-full bg-white text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-neutral-500">Account / Mobile Number</label>
                <input
                  type="text"
                  value={maribankAccountNumber}
                  onChange={(e) => setMaribankAccountNumber(e.target.value)}
                  placeholder="Account or mobile number"
                  className="field w-full bg-white text-sm"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={maribankQrUrl}
                onChange={(e) => setMaribankQrUrl(e.target.value)}
                placeholder="MariBank QR Image URL (or upload)"
                className="field min-w-0 flex-1 bg-white text-sm"
              />
              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 hover:bg-neutral-100">
                {uploadingQr === 'MariBank' ? <span className="inline-flex items-center gap-1">Uploading<span className="loading-dots" aria-hidden="true" /></span> : 'Upload QR'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleQrUpload(e, setMaribankQrUrl, 'MariBank')}
                  className="hidden"
                />
              </label>
            </div>
            {maribankQrUrl && (
              <div className="rounded-xl border border-neutral-200 bg-white p-3">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-neutral-500">MariBank QR Preview</p>
                <img
                  src={maribankQrUrl}
                  alt="MariBank QR Preview"
                  className="h-40 w-40 max-w-full rounded-lg border border-neutral-200 bg-white object-contain p-1"
                />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#800020]/15 bg-[#800020]/[0.03] p-4">
            <label className="flex min-h-[44px] items-start gap-3 text-sm font-bold text-[#800020]">
              <input
                type="checkbox"
                checked={maintenanceMode}
                onChange={(e) => setMaintenanceMode(e.target.checked)}
                className="mt-1"
              />
              <span>
                Enable Storefront Maintenance Mode
                <span className="mt-1 block text-xs font-medium text-neutral-600">Temporarily show a maintenance message on the customer storefront.</span>
              </span>
            </label>
            <input
              type="text"
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder="Maintenance message"
              className="field mt-3 w-full bg-white text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-primary inline-flex min-h-[48px] w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {saving ? (
              <span className="inline-flex items-center gap-1">Saving<span className="loading-dots" aria-hidden="true" /></span>
            ) : (
              'Save Store Settings'
            )}
          </button>
        </form>

        {/* Audit Logs */}
        <div className="card p-4 sm:p-6 xl:col-span-5">
          <div className="border-b border-neutral-100 pb-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#800020]">Activity</p>
            <h2 className="mt-1 text-base font-extrabold text-[#101010] sm:text-lg">
              Recent Audit Logs
            </h2>
            <p className="mt-1 text-sm text-neutral-600">Track important admin actions for accountability.</p>
          </div>
          <div className="mt-4 max-h-[520px] space-y-2.5 overflow-y-auto pr-1 sm:max-h-[720px]">
            {loading ? (
              <ListSkeleton rows={5} />
            ) : logs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center text-sm text-neutral-500">
                No audit logs yet.
              </div>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs"
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <span className="font-extrabold text-[#800020]">{log.action}</span>
                    <span className="text-neutral-500">
                      {formatManilaDateTime(log.createdAt)}
                    </span>
                  </div>
                  <div className="mt-1.5 text-neutral-700">
                    <span className="font-medium">{log.entityType}</span>
                    <span className="text-neutral-400"> · </span>
                    <span>By: {log.admin?.name || 'System'}</span>
                  </div>
                  {log.details && (
                    <div className="mt-2 break-words rounded-lg bg-white px-2.5 py-2 font-mono text-[11px] leading-relaxed text-neutral-600 ring-1 ring-neutral-200">
                      {log.details}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
