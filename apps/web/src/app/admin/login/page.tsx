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
    <div className="flex min-h-screen items-center justify-center bg-[#f5f1f0] px-4 py-8 dark:bg-[#120b0e] sm:px-6">
      <div className="animate-fade-up w-full max-w-md border border-neutral-200 bg-white p-6 dark:border-[#3a242b] dark:bg-[#1b1115] sm:p-8">
        <div className="border-t-2 border-[#800020] pt-6 text-center dark:border-[#d94a65]">
          <img
            src="/logo.png"
            alt="MiyxMoto Shop"
            className="mx-auto h-16 w-16 rounded-full border border-neutral-200 object-cover dark:border-[#4a2f36] sm:h-20 sm:w-20"
          />
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500 dark:text-[#bdaeb2]">MiyxMoto Shop</p>
          <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-[#101010] dark:text-[#f7f2f3] sm:text-3xl">
            Admin sign-in
          </h1>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
            Access for authorized store administrators.
          </p>
        </div>

        {error && (
          <div className="mt-5 border border-red-200 bg-red-50 p-3 text-sm font-medium text-[#800020] dark:border-red-500/30 dark:bg-red-500/10 dark:text-[#f1a7b6]" role="alert">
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
            className="btn-primary mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 px-4 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>

        <div className="mt-6 border-t border-neutral-200 pt-5 text-center dark:border-[#3a242b]">
          <Link href="/" className="inline-flex min-h-[44px] items-center justify-center px-2 text-sm font-medium text-neutral-600 underline decoration-neutral-300 underline-offset-4 transition hover:text-[#800020] dark:text-[#bdaeb2] dark:decoration-[#5a3a42] dark:hover:text-[#f1a7b6]">
            Back to storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
