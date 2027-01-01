'use client';

import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiClient } from '@/lib/api';
import { Banner, HomeSection } from '@/types/store';

interface CouponRow {
  id: string;
  code: string;
  description?: string | null;
  discountType: 'PERCENT' | 'FLAT';
  discountValue: number;
  usedCount: number;
  isActive: boolean;
}

export default function AdminMarketingPage() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [sections, setSections] = useState<HomeSection[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discountType: 'PERCENT',
    discountValue: '15',
    minOrderRupees: '1999',
  });

  const [newBanner, setNewBanner] = useState({
    title: '',
    subtitle: '',
    badgeText: 'LIMITED DROP',
    ctaText: 'Shop Now',
    ctaLink: '/shop',
    imageUrl: '/images/products/oversized-tee-black-front.svg',
    placement: 'HERO',
  });

  const loadAll = async () => {
    const [c, b, s] = await Promise.all([
      apiClient.get<CouponRow[]>('/admin/coupons', 'admin'),
      apiClient.get<Banner[]>('/admin/banners', 'admin'),
      apiClient.get<HomeSection[]>('/admin/sections', 'admin'),
    ]);
    setCoupons(c || []);
    setBanners(b || []);
    setSections(s || []);
  };

  useEffect(() => {
    loadAll().catch(() => undefined);
  }, []);

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post(
        '/admin/coupons',
        {
          code: newCoupon.code.toUpperCase(),
          description: newCoupon.description,
          discountType: newCoupon.discountType,
          discountValue:
            newCoupon.discountType === 'FLAT'
              ? Math.round(Number(newCoupon.discountValue) * 100)
              : Number(newCoupon.discountValue),
          minOrderPaise: Math.round(Number(newCoupon.minOrderRupees) * 100),
        },
        'admin',
      );
      setNewCoupon({
        code: '',
        description: '',
        discountType: 'PERCENT',
        discountValue: '15',
        minOrderRupees: '1999',
      });
      setMsg('Coupon created');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Coupon failed');
    }
  };

  const addBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/admin/banners', newBanner, 'admin');
    setNewBanner({
      title: '',
      subtitle: '',
      badgeText: 'LIMITED DROP',
      ctaText: 'Shop Now',
      ctaLink: '/shop',
      imageUrl: '/images/products/oversized-tee-black-front.svg',
      placement: 'HERO',
    });
    setMsg('Promotional banner published');
    await loadAll();
  };

  const toggleSection = async (s: HomeSection) => {
    await apiClient.put(
      `/admin/sections/${s.id}`,
      { isVisible: !s.isVisible },
      'admin',
    );
    await loadAll();
  };

  return (
    <AdminShell>
      <div>
        <h1 className="text-2xl font-black text-[#151515]">Marketing &amp; Homepage Control</h1>
        <p className="text-xs text-[#777777]">
          Manage discount coupons, promotional hero banners, and storefront section visibility.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-2xl bg-[#FFF7F2] border border-[#FF6B1A]/30 text-xs font-semibold">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Coupons */}
        <div className="bg-white rounded-3xl border border-[#EEEEEE] card-shadow p-6 space-y-4">
          <h2 className="text-base font-extrabold">Discount Coupons</h2>
          <form onSubmit={addCoupon} className="grid grid-cols-2 gap-2 text-xs">
            <input
              required
              placeholder="Code (e.g. DROP20)"
              value={newCoupon.code}
              onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
              className="px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <select
              value={newCoupon.discountType}
              onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            >
              <option value="PERCENT">Percent (%)</option>
              <option value="FLAT">Flat (₹)</option>
            </select>
            <input
              required
              type="number"
              placeholder="Value (% or ₹)"
              value={newCoupon.discountValue}
              onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <input
              type="number"
              placeholder="Min Order (₹)"
              value={newCoupon.minOrderRupees}
              onChange={(e) => setNewCoupon({ ...newCoupon, minOrderRupees: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <input
              placeholder="Description"
              value={newCoupon.description}
              onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
              className="col-span-2 px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <button
              type="submit"
              className="col-span-2 py-2.5 rounded-full bg-[#FF6B1A] text-white font-bold flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Create Coupon
            </button>
          </form>

          <div className="space-y-2 pt-2">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-2xl bg-[#F7F7F7] flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-black text-[#FF6B1A]">{c.code}</p>
                  <p className="text-[11px] text-[#777777]">
                    {c.discountType === 'PERCENT'
                      ? `${c.discountValue}% off`
                      : `₹${c.discountValue / 100} off`}{' '}
                    • Used {c.usedCount}×
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiClient.delete(`/admin/coupons/${c.id}`, 'admin');
                    await loadAll();
                  }}
                  className="text-[#777777] hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Promotional Banners */}
        <div className="bg-white rounded-3xl border border-[#EEEEEE] card-shadow p-6 space-y-4">
          <h2 className="text-base font-extrabold">Promotional Banners</h2>
          <form onSubmit={addBanner} className="grid grid-cols-2 gap-2 text-xs">
            <input
              required
              placeholder="Headline *"
              value={newBanner.title}
              onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
              className="col-span-2 px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <input
              placeholder="Subtitle"
              value={newBanner.subtitle}
              onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
              className="col-span-2 px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <select
              value={newBanner.placement}
              onChange={(e) => setNewBanner({ ...newBanner, placement: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            >
              <option value="HERO">HERO CAROUSEL</option>
              <option value="EXCLUSIVE_OFFER">EXCLUSIVE OFFER</option>
            </select>
            <input
              placeholder="CTA Link"
              value={newBanner.ctaLink}
              onChange={(e) => setNewBanner({ ...newBanner, ctaLink: e.target.value })}
              className="px-3 py-2.5 rounded-xl bg-[#F7F7F7]"
            />
            <button
              type="submit"
              className="col-span-2 py-2.5 rounded-full bg-[#151515] text-white font-bold"
            >
              Add Promotional Banner
            </button>
          </form>

          <div className="space-y-2 pt-2">
            {banners.map((b) => (
              <div
                key={b.id}
                className="p-3 rounded-2xl bg-[#F7F7F7] flex items-center justify-between text-xs"
              >
                <div>
                  <span className="text-[10px] font-bold text-[#FF6B1A]">{b.placement}</span>
                  <p className="font-bold">{b.title}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiClient.delete(`/admin/banners/${b.id}`, 'admin');
                    await loadAll();
                  }}
                  className="text-[#777777] hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Homepage Sections Manager */}
      <div className="bg-white rounded-3xl border border-[#EEEEEE] card-shadow p-6 space-y-4">
        <h2 className="text-base font-extrabold">Homepage Section Management</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {sections.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => toggleSection(s)}
              className={`p-3.5 rounded-2xl border text-left text-xs flex items-center justify-between transition-all ${
                s.isVisible
                  ? 'bg-[#FFF7F2] border-[#FF6B1A]/40 text-[#151515]'
                  : 'bg-[#F7F7F7] border-[#EEEEEE] text-[#777777]'
              }`}
            >
              <span className="font-bold truncate pr-2">{s.title}</span>
              {s.isVisible ? (
                <Eye className="w-4 h-4 text-[#FF6B1A] shrink-0" />
              ) : (
                <EyeOff className="w-4 h-4 shrink-0" />
              )}
            </button>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
