'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { UnruledLogo } from '@/components/brand/UnruledLogo';
import { UserProfile } from '@/types/store';

export default function RegisterPage() {
  const router = useRouter();
  const { loginWithToken, showToast } = useStore();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload: Record<string, string> = {
        fullName: form.fullName,
        email: form.email,
        password: form.password,
      };
      if (form.phone.trim()) payload.phone = form.phone.trim();

      const res = await apiClient.post<{ user: UserProfile; token: string }>(
        '/auth/register',
        payload,
        'none',
      );
      await loginWithToken(res.token, res.user);
      showToast('Account created! Welcome to UNRULED.');
      router.push('/profile');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 pt-10 pb-16">
      <div className="p-7 sm:p-9 rounded-3xl bg-[#FFFFFF] border border-[#EEEEEE] card-shadow space-y-6">
        <div className="text-center space-y-2">
          <UnruledLogo variant="light" size="lg" showTagline className="justify-center" />
          <h1 className="text-2xl font-black text-[#151515] pt-2">
            Join UNRULED Studio
          </h1>
          <p className="text-xs text-[#777777]">
            Get early Drop 01 notifications, saved bags, and express tracking.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5">Full Name</label>
            <input
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Koushik Rao"
              className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">
              Mobile Number (optional, E.164 format)
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+919876543210"
              className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5">
              Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-bold orange-glow"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#777777]">
          Already registered?{' '}
          <Link href="/login" className="text-[#FF6B1A] font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
