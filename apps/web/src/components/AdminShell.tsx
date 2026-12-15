'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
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
import {
  apiFetch,
  clearAdminTokens,
  getAdminAccessToken,
  API_URL,
} from '@/lib/api';
import { AdminMobileNav } from '@/components/AdminMobileNav';
import { ThemeToggle } from '@/components/ThemeToggle';

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { href: '/admin/products', label: 'Products & Fields', icon: Package },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { href: '/admin/settings', label: 'Settings & Logs', icon: Settings },
];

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
  const [ready, setReady] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const token = getAdminAccessToken();
    if (!token) {
      router.replace('/admin/login');
      return;
    }
    apiFetch('/api/auth/me', { token })
      .then(() => {
        setReady(true);
        return apiFetch<{ unreadNotifications: number }>('/api/admin/overview', {
          token,
        });
      })
      .then((ov) => setUnreadCount(ov.unreadNotifications || 0))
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
      setUnreadCount((c) => c + 1);
    });
    return () => es.close();
  }, [ready]);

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
    <div className="flex min-h-screen bg-neutral-100 dark:bg-[#12090c]">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#800020]/30 bg-[#101010] text-neutral-300 lg:flex">
        <div className="flex items-center gap-3 border-b border-[#800020]/30 bg-gradient-to-r from-[#4A0018]/40 to-transparent px-5 py-5">
          <img
            src="/logo.png"
            alt="MiyxMoto Admin"
            className="h-10 w-10 rounded-full border border-[#D94A65] object-cover"
          />
          <div>
            <div className="text-sm font-extrabold text-white">MiyxMoto Admin</div>
            <div className="text-[11px] text-[#D94A65]">Web Dashboard</div>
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
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? 'admin-side-link-active text-white'
                    : 'text-neutral-300 hover:bg-[#800020]/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-neutral-800 p-3 space-y-1">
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
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-[#101010] text-neutral-300">
            <div className="flex items-center justify-between border-b border-neutral-800 px-5 py-4">
              <span className="font-extrabold text-white">MiyxMoto Admin</span>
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
            <div className="border-t border-neutral-800 p-3">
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
        <header className="admin-topbar sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-[#3a242b] dark:bg-[#160d10]/95 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-neutral-700 hover:bg-neutral-100 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-extrabold text-[#101010] dark:text-[#f7f2f3] sm:text-xl">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/admin/orders"
              className="relative rounded-full border border-[#800020]/10 bg-[#800020]/5 p-2 text-[#800020] transition hover:bg-[#800020]/10"
              title="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D94A65] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="admin-content flex-1 p-4 pb-28 sm:p-6 lg:pb-6">{children}</main>
      </div>
      <AdminMobileNav />
    </div>
  );
}
