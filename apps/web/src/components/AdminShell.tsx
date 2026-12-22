'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  CheckCheck,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Package,
  Settings,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react';
import { formatManilaDateTime } from '@miyxmoto/shared';
import {
  apiFetch,
  clearAdminTokens,
  getAdminAccessToken,
  API_URL,
} from '@/lib/api';

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/products', label: 'Products & Fields', icon: Package },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { href: '/admin/settings', label: 'Settings & Logs', icon: Settings },
];

interface AdminNotification {
  id: string;
  title: string;
  body: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [ready, setReady] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async (token: string) => {
    const res = await apiFetch<{ notifications: AdminNotification[] }>(
      '/api/admin/notifications',
      { token },
    ).catch(() => ({ notifications: [] }));
    setNotifications(res.notifications);
    setUnreadCount(res.notifications.filter((n) => !n.isRead).length);
  };

  useEffect(() => {
    const token = getAdminAccessToken();
    if (!token) {
      router.replace('/admin/login');
      return;
    }
    apiFetch('/api/auth/me', { token })
      .then(() => {
        setReady(true);
        return loadNotifications(token);
      })
      .catch(() => {
        clearAdminTokens();
        router.replace('/admin/login');
      });
  }, [router]);

  useEffect(() => {
    const token = getAdminAccessToken();
    if (!token || !ready) return;
    const es = new EventSource(`${API_URL}/api/events?token=${encodeURIComponent(token)}`);
    es.addEventListener('notification.created', () => {
      loadNotifications(token);
    });
    return () => es.close();
  }, [ready]);

  const handleMarkAllRead = async () => {
    const token = getAdminAccessToken();
    if (!token) return;
    await apiFetch('/api/admin/notifications/read-all', {
      method: 'PATCH',
      token,
    }).catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const handleLogout = async () => {
    const token = getAdminAccessToken();
    if (token) {
      await apiFetch('/api/auth/logout', { method: 'POST', token }).catch(() => {});
    }
    clearAdminTokens();
    router.replace('/admin/login');
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#101010] text-sm font-semibold text-white">
        Verifying admin session...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f4f3f5] pb-16 lg:pb-0">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#101010] text-neutral-300 lg:flex">
        <div className="flex items-center gap-3 border-b border-neutral-800/90 bg-gradient-to-r from-[#2b000e] to-[#101010] px-5 py-5">
          <img
            src="/logo.png"
            alt="MiyxMoto Admin"
            className="h-10 w-10 rounded-full border-2 border-[#D94A65] object-cover"
          />
          <div>
            <div className="font-display text-sm font-extrabold text-white">
              MiyxMoto Admin
            </div>
            <div className="text-[11px] font-semibold text-[#ff8aa1]">
              Store Control Center
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-[#800020] to-[#a1082f] text-white shadow-md shadow-[#800020]/30'
                    : 'text-neutral-300 hover:bg-neutral-800/80 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-neutral-800 p-3">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-neutral-300 hover:bg-neutral-800 hover:text-white"
          >
            <Store className="h-4 w-4" /> View Storefront
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-400 hover:bg-neutral-800"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-[#101010] text-neutral-300">
            <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
              <span className="font-display font-extrabold text-white">
                MiyxMoto Admin
              </span>
              <button type="button" onClick={() => setDrawerOpen(false)}>
                <X className="h-5 w-5 text-white" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/admin'
                    ? pathname === '/admin'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                      active
                        ? 'bg-[#800020] text-white'
                        : 'text-neutral-300 hover:bg-neutral-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="space-y-1 border-t border-neutral-800 p-3">
              <Link
                href="/"
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-neutral-300"
              >
                <Store className="h-4 w-4" /> Storefront
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-red-400"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200/80 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl p-2 text-neutral-700 hover:bg-neutral-100 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-extrabold text-[#101010] sm:text-xl">
              {title}
            </h1>
          </div>

          <div className="relative flex items-center gap-2.5">
            <Link
              href="/"
              className="hidden rounded-full border border-neutral-200 px-3 py-1.5 text-xs font-bold text-neutral-700 hover:border-[#800020] hover:text-[#800020] sm:inline-flex"
            >
              Storefront ↗
            </Link>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative rounded-full bg-neutral-100 p-2.5 text-neutral-700 transition hover:bg-[#800020]/10 hover:text-[#800020]"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D94A65] px-1 text-[10px] font-extrabold text-white shadow">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {notifOpen && (
              <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl sm:w-96">
                <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#101010]">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#800020] hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 divide-y divide-neutral-100 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="p-6 text-center text-xs text-neutral-500">
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.slice(0, 12).map((n) => (
                      <Link
                        key={n.id}
                        href={n.type === 'NEW_REVIEW' ? '/admin/reviews' : '/admin/orders'}
                        onClick={() => setNotifOpen(false)}
                        className={`block px-4 py-3 transition hover:bg-neutral-50 ${
                          !n.isRead ? 'bg-pink-50/40' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#101010]">
                            {n.title}
                          </span>
                          {!n.isRead && (
                            <span className="h-2 w-2 rounded-full bg-[#D94A65]" />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-neutral-600">{n.body}</p>
                        <span className="mt-1 block text-[10px] text-neutral-400">
                          {formatManilaDateTime(n.createdAt)}
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>

      {/* Mobile Admin Bottom Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-neutral-200 bg-white/95 py-1.5 backdrop-blur-md lg:hidden">
        {[
          { href: '/admin', label: 'Overview', icon: LayoutDashboard },
          { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
          { href: '/admin/products', label: 'Products', icon: Package },
          { href: '/admin/categories', label: 'Categories', icon: FolderTree },
          { href: '/admin/settings', label: 'Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
                active ? 'text-[#800020]' : 'text-neutral-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
