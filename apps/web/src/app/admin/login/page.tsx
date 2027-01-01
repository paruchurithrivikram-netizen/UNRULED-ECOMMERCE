'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { ADMIN_TOKEN_KEY, apiClient } from '@/lib/api';
import { UnruledLogo } from '@/components/brand/UnruledLogo';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@unruled.store');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post<{ token: string }>(
        '/admin/auth/login',
        { email, password },
        'none',
      );
      window.localStorage.setItem(ADMIN_TOKEN_KEY, res.token);
      router.push('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FFFFFF] rounded-3xl p-8 border border-[#EEEEEE] card-shadow space-y-6">
        <div className="text-center space-y-2">
          <UnruledLogo variant="light" size="lg" className="justify-center" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF7F2] text-[#FF6B1A] text-[10px] font-bold uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5" /> Isolated Admin Portal
          </div>
          <h1 className="text-2xl font-black text-[#151515] pt-1">Admin Sign In</h1>
          <p className="text-xs text-[#777777]">
            Customer credentials are strictly blocked from administrative access.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-bold orange-glow"
          >
            {loading ? 'Authenticating...' : 'Enter Admin Console'}
          </button>
        </form>

        <div className="text-center">
          <Link href="/" className="text-xs text-[#777777] hover:text-[#151515] underline">
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
