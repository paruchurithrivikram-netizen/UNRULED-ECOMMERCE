'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, Smartphone } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { UnruledLogo } from '@/components/brand/UnruledLogo';
import { UserProfile } from '@/types/store';

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/profile';
  const { loginWithToken, showToast } = useStore();

  const [mode, setMode] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+91');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [googleTokenInput, setGoogleTokenInput] = useState('');
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post<{ user: UserProfile; token: string }>(
        '/auth/login',
        { email, password },
        'none',
      );
      await loginWithToken(res.token, res.user);
      showToast(`Welcome back, ${res.user.fullName}`);
      router.push(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiClient.post('/auth/otp/request', { phone }, 'none');
      setOtpSent(true);
      showToast('6-digit OTP dispatched');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post<{ user: UserProfile; token: string }>(
        '/auth/otp/verify',
        { phone, otp },
        'none',
      );
      await loginWithToken(res.token, res.user);
      showToast('Phone verified! Welcome to UNRULED.');
      router.push(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post<{ user: UserProfile; token: string }>(
        '/auth/google',
        { idToken: googleTokenInput },
        'none',
      );
      await loginWithToken(res.token, res.user);
      router.push(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 pt-10 pb-16">
      <div className="p-7 sm:p-9 rounded-3xl bg-[#FFFFFF] border border-[#EEEEEE] card-shadow space-y-6">
        <div className="text-center space-y-2">
          <UnruledLogo variant="light" size="lg" showTagline className="justify-center" />
          <h1 className="text-2xl font-black text-[#151515] pt-2">Customer Sign In</h1>
          <p className="text-xs text-[#777777]">
            Access saved addresses, Drop 01 wishlist, and order tracking.
          </p>
        </div>

        <div className="grid grid-cols-2 p-1 rounded-full bg-[#F7F7F7]">
          <button
            type="button"
            onClick={() => {
              setMode('email');
              setError(null);
            }}
            className={`py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mode === 'email' ? 'bg-[#FFFFFF] text-[#151515] shadow-sm' : 'text-[#777777]'
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> Email
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('otp');
              setError(null);
            }}
            className={`py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mode === 'otp' ? 'bg-[#FFFFFF] text-[#151515] shadow-sm' : 'text-[#777777]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Mobile OTP
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {mode === 'email' ? (
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#151515] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="koushik@unruled.store"
                className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none focus:ring-2 focus:ring-[#FF6B1A]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#151515] mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none focus:ring-2 focus:ring-[#FF6B1A]/30"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-bold orange-glow transition-colors"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        ) : !otpSent ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#151515] mb-1.5">
                Mobile Number (with country code)
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-sm outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-bold orange-glow"
            >
              {loading ? 'Sending OTP...' : 'Send 6-Digit OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#151515] mb-1.5">
                Enter OTP sent to {phone}
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full px-4 py-3 rounded-2xl bg-[#F7F7F7] text-center tracking-[0.5em] text-lg font-bold outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
            >
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setOtpSent(false)}
              className="w-full text-xs text-[#777777] underline"
            >
              Change phone number
            </button>
          </form>
        )}

        <div className="relative py-1 flex items-center">
          <div className="flex-1 border-t border-[#EEEEEE]" />
          <span className="px-3 text-[11px] text-[#777777] font-semibold">OR</span>
          <div className="flex-1 border-t border-[#EEEEEE]" />
        </div>

        <button
          type="button"
          onClick={() => setShowGoogleModal((v) => !v)}
          className="w-full py-3 rounded-full border border-[#EEEEEE] bg-[#F7F7F7] hover:bg-[#EEEEEE] text-xs font-bold text-[#151515] transition-colors"
        >
          Continue with Google OAuth
        </button>

        {showGoogleModal && (
          <form onSubmit={handleGoogleLogin} className="p-4 rounded-2xl bg-[#F7F7F7] space-y-2">
            <p className="text-[11px] text-[#777777]">
              Paste Google Identity ID Token (from Google Sign-In client SDK when{' '}
              <code>GOOGLE_CLIENT_ID</code> is configured):
            </p>
            <input
              type="text"
              required
              value={googleTokenInput}
              onChange={(e) => setGoogleTokenInput(e.target.value)}
              placeholder="Google ID Token..."
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#EEEEEE] text-xs outline-none"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-full bg-[#151515] text-white text-xs font-bold"
            >
              Verify Google Token
            </button>
          </form>
        )}

        <p className="text-center text-xs text-[#777777]">
          New to UNRULED?{' '}
          <Link href="/register" className="text-[#FF6B1A] font-bold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Loading...</div>}>
      <LoginInner />
    </Suspense>
  );
}
