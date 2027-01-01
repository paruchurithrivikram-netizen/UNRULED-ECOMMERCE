'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatPaise } from '@/lib/currency';
import { apiClient } from '@/lib/api';

export default function CartPage() {
  const { cart, cartSubtotalPaise, updateCartQty, removeFromCart, showToast } = useStore();
  const [couponCode, setCouponCode] = useState('');
  const [discountPaise, setDiscountPaise] = useState(0);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplying(true);
    try {
      const res = await apiClient.post<{ code: string; discountPaise: number }>(
        '/coupons/validate',
        { code: couponCode.trim(), subtotalPaise: cartSubtotalPaise },
        'none',
      );
      setDiscountPaise(res.discountPaise);
      setAppliedCode(res.code);
      showToast(`Applied ${res.code} (-${formatPaise(res.discountPaise)})`);
    } catch (err) {
      setDiscountPaise(0);
      setAppliedCode(null);
      showToast(err instanceof Error ? err.message : 'Invalid coupon');
    } finally {
      setApplying(false);
    }
  };

  const taxable = Math.max(0, cartSubtotalPaise - discountPaise);
  const shippingPaise = cart.length === 0 || taxable >= 199900 ? 0 : 9900;
  const totalPaise = taxable + shippingPaise;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          UNRULED Bag
        </p>
        <h1 className="text-3xl font-black text-[#151515]">Shopping Cart</h1>
      </div>

      {cart.length === 0 ? (
        <div className="py-20 text-center bg-[#F7F7F7] rounded-3xl space-y-4">
          <div className="w-16 h-16 rounded-full bg-white mx-auto flex items-center justify-center">
            <ShoppingBag className="w-7 h-7 text-[#777777]" />
          </div>
          <p className="text-lg font-bold text-[#151515]">Your shopping cart is empty</p>
          <p className="text-sm text-[#777777]">
            Discover heavyweight tees, hoodies, and technical utility cargos.
          </p>
          <Link
            href="/shop"
            className="inline-block px-7 py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
          >
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            {cart.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-4 p-4 sm:p-5 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE]"
              >
                <Link href={`/products/${item.productSlug}`} className="shrink-0">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-24 h-28 sm:w-28 sm:h-32 rounded-2xl object-contain bg-white p-1.5"
                  />
                </Link>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <Link
                      href={`/products/${item.productSlug}`}
                      className="text-base font-bold text-[#151515] hover:text-[#FF6B1A]"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-xs text-[#777777] mt-1">
                      Size: <span className="font-semibold text-[#151515]">{item.size}</span> •{' '}
                      Colour: <span className="font-semibold text-[#151515]">{item.color}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="inline-flex items-center gap-3 bg-white rounded-full px-3 py-1.5 border border-[#EEEEEE]">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.availableStock}
                        onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-base font-extrabold text-[#151515]">
                        {formatPaise(item.lineTotalPaise)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        className="text-[#777777] hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="p-6 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] space-y-5">
              <h2 className="text-lg font-extrabold text-[#151515]">Order Summary</h2>

              <form onSubmit={applyCoupon} className="flex gap-2">
                <div className="flex-1 flex items-center bg-white rounded-full px-3.5 border border-[#EEEEEE]">
                  <Tag className="w-4 h-4 text-[#FF6B1A] mr-2 shrink-0" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Promo code (e.g. UNRULED15)"
                    className="bg-transparent text-xs font-semibold outline-none w-full py-2.5"
                  />
                </div>
                <button
                  type="submit"
                  disabled={applying}
                  className="px-4 py-2.5 rounded-full bg-[#151515] text-white text-xs font-bold"
                >
                  Apply
                </button>
              </form>

              <div className="space-y-2.5 text-sm border-t border-[#EEEEEE] pt-4">
                <div className="flex justify-between">
                  <span className="text-[#777777]">Subtotal</span>
                  <span className="font-semibold">{formatPaise(cartSubtotalPaise)}</span>
                </div>
                {discountPaise > 0 && (
                  <div className="flex justify-between text-[#FF6B1A] font-semibold">
                    <span>Promo ({appliedCode})</span>
                    <span>-{formatPaise(discountPaise)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#777777]">Shipping</span>
                  <span className="font-semibold">
                    {shippingPaise === 0 ? 'FREE' : formatPaise(shippingPaise)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-[#151515] pt-3 border-t border-[#EEEEEE]">
                  <span>Total</span>
                  <span>{formatPaise(totalPaise)}</span>
                </div>
              </div>

              <Link
                href={appliedCode ? `/checkout?coupon=${appliedCode}` : '/checkout'}
                className="w-full py-4 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-bold flex items-center justify-center gap-2 orange-glow transition-colors"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
