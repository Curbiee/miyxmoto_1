'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { apiFetch, setAdminTokens } from '@/lib/api';
import { useToast } from '@/components/Toast';

export default function AdminLoginPage() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState('admin@miyxmoto.shop');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{
        accessToken: string;
        refreshToken: string;
        admin: unknown;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, deviceName: 'Admin Web Browser' }),
      });
      setAdminTokens(res.accessToken, res.refreshToken, res.admin);
      toast.success('Signed in successfully.', 'Welcome back');
      router.replace('/admin');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setError(message);
      toast.error(message, 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-maroon-gradient px-4 py-8 sm:px-6">
      <div className="card-accent-top animate-fade-up w-full max-w-md rounded-3xl border border-white/10 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="animate-float rounded-full bg-[#800020]/5 p-1.5 ring-1 ring-[#800020]/10">
            <img
              src="/logo.png"
              alt="MiyxMoto Shop"
              className="h-16 w-16 rounded-full border-2 border-[#800020] object-cover shadow-[0_10px_24px_rgba(128,0,32,0.25)] sm:h-20 sm:w-20"
            />
          </div>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-[#800020]">MiyxMoto Shop</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#101010] sm:text-3xl">
            Admin Sign-In
          </h1>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-neutral-500">
            Secure access for authorized MiyxMoto Shop administrators.
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-semibold text-[#D94A65]" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600">
              Admin Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field mt-1.5 w-full text-sm"
              placeholder="admin@miyxmoto.shop"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-600">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="field mt-1.5 w-full text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary animate-glow mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold shadow transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="mt-6 border-t border-neutral-100 pt-5 text-center">
          <Link href="/" className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-2 text-sm font-semibold text-[#800020] hover:underline">
            ← Back to Customer Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
