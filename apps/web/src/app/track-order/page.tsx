'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, PackageCheck, Search, Truck } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/currency';
import { useStore } from '@/context/StoreContext';
import { OrderRecord } from '@/types/store';

const STEPS = ['PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'];

function TrackOrderInner() {
  const searchParams = useSearchParams();
  const { user } = useStore();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('orderNumber') || '');
  const [contact, setContact] = useState('');
  const [tracked, setTracked] = useState<OrderRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const initialNum = searchParams.get('orderNumber');
    if (initialNum && user) {
      setLoading(true);
      apiClient
        .get<OrderRecord>(`/orders/${encodeURIComponent(initialNum)}`)
        .then(setTracked)
        .catch(() => undefined)
        .finally(() => setLoading(false));
    }
  }, [searchParams, user]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiClient.post<OrderRecord>(
        '/orders/track',
        { orderNumber, contact },
        'none',
      );
      setTracked(res);
    } catch (err) {
      setTracked(null);
      setError(err instanceof Error ? err.message : 'Unable to locate order');
    } finally {
      setLoading(false);
    }
  };

  const currentIdx = tracked ? Math.max(0, STEPS.indexOf(tracked.status)) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          Live Logistics
        </p>
        <h1 className="text-3xl font-black text-[#151515]">Order Tracking</h1>
        <p className="text-sm text-[#777777] mt-1">
          Enter your Order Number and registered Email or Mobile to track shipment milestones.
        </p>
      </div>

      <form
        onSubmit={handleTrack}
        className="p-6 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] grid grid-cols-1 sm:grid-cols-12 gap-3"
      >
        <input
          required
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
          placeholder="Order Number (e.g. UNR-2026-1001)"
          className="sm:col-span-5 px-4 py-3 rounded-2xl bg-white border border-[#EEEEEE] text-sm outline-none"
        />
        <input
          required
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="Email or Mobile Number"
          className="sm:col-span-5 px-4 py-3 rounded-2xl bg-white border border-[#EEEEEE] text-sm outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="sm:col-span-2 py-3 rounded-2xl bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-bold flex items-center justify-center gap-1.5"
        >
          <Search className="w-4 h-4" /> Track
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {tracked && (
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#EEEEEE] card-shadow space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EEEEEE]">
            <div>
              <p className="text-lg font-black text-[#151515]">{tracked.orderNumber}</p>
              <p className="text-xs text-[#777777]">
                {tracked.customerName} • {tracked.paymentMethod} ({tracked.paymentStatus})
              </p>
            </div>
            <div className="text-right">
              <span className="px-3.5 py-1.5 rounded-full bg-[#FF6B1A] text-white text-xs font-bold">
                {tracked.status}
              </span>
              <p className="text-sm font-extrabold mt-1">{formatPaise(tracked.totalPaise)}</p>
            </div>
          </div>

          {tracked.status === 'CANCELLED' || tracked.status === 'REFUNDED' ? (
            <div className="p-4 rounded-2xl bg-[#F7F7F7] text-sm font-bold text-[#151515]">
              Order Status: {tracked.status}
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2 pt-2">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div key={step} className="flex flex-col items-center text-center gap-2">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${
                        done
                          ? 'bg-[#FF6B1A] text-white'
                          : 'bg-[#F7F7F7] text-[#777777]'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : idx + 1}
                    </div>
                    <span
                      className={`text-[10px] sm:text-xs font-bold ${
                        done ? 'text-[#151515]' : 'text-[#777777]'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {tracked.trackingNumber && (
            <div className="p-4 rounded-2xl bg-[#F7F7F7] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Truck className="w-5 h-5 text-[#FF6B1A]" />
                <div className="text-xs">
                  <p className="font-bold text-[#151515]">
                    {tracked.courierName || 'Courier Partner'}
                  </p>
                  <p className="text-[#777777]">AWB: {tracked.trackingNumber}</p>
                </div>
              </div>
              {tracked.trackingUrl && (
                <a
                  href={tracked.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-full bg-[#151515] text-white text-xs font-bold"
                >
                  Open Carrier Tracking
                </a>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#777777] flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-[#FF6B1A]" /> Items in Shipment
            </h3>
            {tracked.items.map((item) => (
              <div key={item.id} className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F7F7]">
                <img
                  src={item.imageUrl}
                  alt={item.productName}
                  className="w-12 h-14 rounded-xl bg-white object-contain p-1"
                />
                <div className="flex-1 text-xs">
                  <p className="font-bold">{item.productName}</p>
                  <p className="text-[#777777]">
                    {item.size} • {item.color} × {item.quantity}
                  </p>
                </div>
                <span className="text-xs font-bold">{formatPaise(item.totalPaise)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Loading tracker...</div>}>
      <TrackOrderInner />
    </Suspense>
  );
}
