'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, Truck } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/currency';
import { useStore } from '@/context/StoreContext';
import { OrderRecord } from '@/types/store';

export default function OrdersPage() {
  const { user, authLoading, showToast } = useStore();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = () => {
    setLoading(true);
    apiClient
      .get<OrderRecord[]>('/orders')
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadOrders();
    else if (!authLoading) setLoading(false);
  }, [user, authLoading]);

  const handleCancel = async (orderId: string) => {
    try {
      await apiClient.post(`/orders/${orderId}/cancel`);
      showToast('Order cancelled & inventory restored');
      loadOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel order');
    }
  };

  if (!user && !authLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <Package className="w-10 h-10 text-[#FF6B1A] mx-auto" />
        <h1 className="text-2xl font-black">My Orders</h1>
        <p className="text-sm text-[#777777]">Sign in to view your purchase history.</p>
        <Link
          href="/login?next=/orders"
          className="inline-block px-7 py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          Purchase History
        </p>
        <h1 className="text-3xl font-black text-[#151515]">My Orders</h1>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-36 rounded-3xl bg-[#F7F7F7] animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[#F7F7F7] text-center space-y-4">
          <p className="text-base font-bold">No orders placed yet</p>
          <Link
            href="/shop"
            className="inline-block px-6 py-3 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
          >
            Shop Drop 01
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="p-5 sm:p-6 rounded-3xl bg-[#FFFFFF] border border-[#EEEEEE] card-shadow space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EEEEEE]">
                <div>
                  <p className="text-sm font-black text-[#151515]">{order.orderNumber}</p>
                  <p className="text-xs text-[#777777]">
                    Placed {new Date(order.placedAt).toLocaleDateString('en-IN')} •{' '}
                    {order.paymentMethod} ({order.paymentStatus})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#FFF7F2] text-[#FF6B1A] text-xs font-bold">
                    {order.status}
                  </span>
                  <span className="text-base font-black text-[#151515]">
                    {formatPaise(order.totalPaise)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F7F7F7]">
                    <img
                      src={item.imageUrl}
                      alt={item.productName}
                      className="w-14 h-16 rounded-xl bg-white object-contain p-1"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#151515] truncate">
                        {item.productName}
                      </p>
                      <p className="text-[11px] text-[#777777]">
                        Size {item.size} • {item.color} × {item.quantity}
                      </p>
                      <p className="text-xs font-bold mt-0.5">{formatPaise(item.totalPaise)}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link
                  href={`/track-order?orderNumber=${order.orderNumber}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF6B1A] hover:underline"
                >
                  <Truck className="w-4 h-4" /> Track Shipment
                </Link>
                {(order.status === 'PENDING' || order.status === 'CONFIRMED') && (
                  <button
                    type="button"
                    onClick={() => handleCancel(order.id)}
                    className="px-4 py-2 rounded-full border border-[#EEEEEE] text-xs font-bold text-[#777777] hover:text-red-600"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
