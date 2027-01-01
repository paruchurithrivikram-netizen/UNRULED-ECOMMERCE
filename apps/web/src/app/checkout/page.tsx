'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/currency';
import { useStore } from '@/context/StoreContext';
import { Address, OrderRecord } from '@/types/store';

declare global {
  interface Window {
    Razorpay: any;
  }
}

function CheckoutInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, cart, cartSubtotalPaise, clearCart, showToast } = useStore();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD'>('RAZORPAY');
  const [couponCode, setCouponCode] = useState(searchParams.get('coupon') || '');
  const [discountPaise, setDiscountPaise] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `idem-${Date.now()}`,
  );

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user.fullName || '',
      phone: prev.phone || user.phone || '',
      email: prev.email || user.email || '',
    }));
    apiClient
      .get<Address[]>('/users/addresses')
      .then((list) => {
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def.id);
      })
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    if (!couponCode.trim() || cartSubtotalPaise <= 0) return;
    apiClient
      .post<{ discountPaise: number }>(
        '/coupons/validate',
        { code: couponCode.trim(), subtotalPaise: cartSubtotalPaise },
        'none',
      )
      .then((r) => setDiscountPaise(r.discountPaise))
      .catch(() => setDiscountPaise(0));
  }, [couponCode, cartSubtotalPaise]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <Lock className="w-10 h-10 text-[#FF6B1A] mx-auto" />
        <h1 className="text-2xl font-black text-[#151515]">Sign in to Checkout</h1>
        <p className="text-sm text-[#777777]">
          Log in with Email, Mobile OTP, or Google so your order &amp; Razorpay payment
          stay linked to your account.
        </p>
        <Link
          href="/login?next=/checkout"
          className="inline-block px-7 py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
        >
          Sign In to Continue
        </Link>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-black">Your bag is empty</h1>
        <Link
          href="/shop"
          className="inline-block px-7 py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
        >
          Browse Drop 01
        </Link>
      </div>
    );
  }

  const taxable = Math.max(0, cartSubtotalPaise - discountPaise);
  const shippingPaise = taxable >= 199900 ? 0 : 9900;
  const totalPaise = taxable + shippingPaise;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      let shippingAddress = form;
      if (selectedAddressId !== 'new') {
        const chosen = addresses.find((a) => a.id === selectedAddressId);
        if (!chosen) throw new Error('Select a valid delivery address');
        shippingAddress = {
          fullName: chosen.fullName,
          phone: chosen.phone,
          email: user.email || form.email,
          line1: chosen.line1,
          line2: chosen.line2 || '',
          city: chosen.city,
          state: chosen.state,
          postalCode: chosen.postalCode,
          country: chosen.country,
        };
      } else {
        if (!form.fullName || !form.phone || !form.line1 || !form.city || !form.state || !form.postalCode) {
          throw new Error('Please complete all required delivery address fields');
        }
        // Save new address for future checkouts
        await apiClient.post('/users/addresses', form).catch(() => undefined);
      }

      const order = await apiClient.post<OrderRecord>(
        '/orders',
        {
          items: cart.map((c) => ({ variantId: c.variantId, quantity: c.quantity })),
          shippingAddress,
          paymentMethod,
          couponCode: couponCode.trim() || undefined,
          idempotencyKey,
        },
        'customer',
        { 'X-Idempotency-Key': idempotencyKey },
      );

      if (paymentMethod === 'COD') {
        await clearCart();
        showToast(`Order ${order.orderNumber} confirmed!`);
        router.push(`/track-order?orderNumber=${order.orderNumber}`);
        return;
      }

      // Razorpay Flow: Request real Razorpay order ID from backend, open official SDK modal, verify HMAC signature on server
      const rzpOrder = await apiClient.post<{
        razorpayOrderId: string;
        amountPaise: number;
        currency: string;
        keyId: string;
        orderNumber: string;
      }>('/payments/razorpay/create-order', { orderId: order.id });

      if (typeof window.Razorpay === 'undefined') {
        throw new Error(
          'Razorpay Checkout SDK could not load. Please check your network connection and retry from My Orders.',
        );
      }

      const rzp = new window.Razorpay({
        key: rzpOrder.keyId,
        amount: rzpOrder.amountPaise,
        currency: rzpOrder.currency,
        name: 'UNRULED',
        description: `NO RULES. NO LIMITS. • ${rzpOrder.orderNumber}`,
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: shippingAddress.fullName,
          email: shippingAddress.email,
          contact: shippingAddress.phone,
        },
        theme: { color: '#FF6B1A' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            await apiClient.post('/payments/razorpay/verify', {
              orderId: order.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            await clearCart();
            showToast(`Payment verified! Order ${order.orderNumber} confirmed.`);
            router.push(`/track-order?orderNumber=${order.orderNumber}`);
          } catch (err) {
            setErrorMsg(
              err instanceof Error
                ? `Verification failed: ${err.message}`
                : 'Payment signature verification failed',
            );
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            setErrorMsg(
              `Payment window closed before completion. Order ${order.orderNumber} remains pending.`,
            );
          },
        },
      });

      rzp.on('payment.failed', (resp: any) => {
        setSubmitting(false);
        setErrorMsg(
          resp?.error?.description ||
            'Payment failed. Your card/bank was not debited. Please try again.',
        );
      });

      rzp.open();
    } catch (err) {
      setSubmitting(false);
      setErrorMsg(err instanceof Error ? err.message : 'Checkout failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          Secure Checkout
        </p>
        <h1 className="text-3xl font-black text-[#151515]">Delivery &amp; Payment</h1>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleCheckout} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-6">
          {/* Saved Addresses */}
          <div className="p-6 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#FF6B1A]" />
              <h2 className="text-lg font-extrabold">Delivery Address</h2>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`p-4 rounded-2xl border text-left transition-all ${
                      selectedAddressId === addr.id
                        ? 'bg-white border-[#FF6B1A] ring-2 ring-[#FF6B1A]/15'
                        : 'bg-white/70 border-[#EEEEEE]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-[#FF6B1A]">
                        {addr.label}
                      </span>
                      {selectedAddressId === addr.id && (
                        <CheckCircle2 className="w-4 h-4 text-[#FF6B1A]" />
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#151515] mt-1">{addr.fullName}</p>
                    <p className="text-xs text-[#777777] mt-0.5">
                      {addr.line1}, {addr.city}, {addr.state} - {addr.postalCode}
                    </p>
                    <p className="text-xs text-[#151515] mt-1">{addr.phone}</p>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedAddressId('new')}
                  className={`p-4 rounded-2xl border text-left flex items-center justify-center text-xs font-bold ${
                    selectedAddressId === 'new'
                      ? 'bg-white border-[#FF6B1A] text-[#FF6B1A]'
                      : 'bg-white/70 border-[#EEEEEE] text-[#151515]'
                  }`}
                >
                  + Add New Delivery Address
                </button>
              </div>
            )}

            {selectedAddressId === 'new' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <input
                  required
                  placeholder="Full Name *"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="px-4 py-3 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  required
                  placeholder="Mobile Number (e.g. +919876543210) *"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="px-4 py-3 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  type="email"
                  placeholder="Email for Order Updates"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="sm:col-span-2 px-4 py-3 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  required
                  placeholder="House / Flat / Street Address *"
                  value={form.line1}
                  onChange={(e) => setForm({ ...form, line1: e.target.value })}
                  className="sm:col-span-2 px-4 py-3 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  placeholder="Landmark / Apartment (optional)"
                  value={form.line2}
                  onChange={(e) => setForm({ ...form, line2: e.target.value })}
                  className="sm:col-span-2 px-4 py-3 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  required
                  placeholder="City *"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="px-4 py-3 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  required
                  placeholder="State *"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="px-4 py-3 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  required
                  placeholder="PIN Code *"
                  value={form.postalCode}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                  className="px-4 py-3 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
              </div>
            )}
          </div>

          {/* Payment Methods */}
          <div className="p-6 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#FF6B1A]" />
              <h2 className="text-lg font-extrabold">Payment Method</h2>
            </div>

            <div className="space-y-3">
              <label
                className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                  paymentMethod === 'RAZORPAY'
                    ? 'bg-white border-[#FF6B1A]'
                    : 'bg-white/70 border-[#EEEEEE]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'RAZORPAY'}
                  onChange={() => setPaymentMethod('RAZORPAY')}
                  className="mt-1 accent-[#FF6B1A]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#151515]">
                      Razorpay Instant Checkout
                    </span>
                    <Smartphone className="w-4 h-4 text-[#FF6B1A]" />
                  </div>
                  <p className="text-xs text-[#777777] mt-1">
                    UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards &amp; Net Banking.
                    Secured with HMAC-SHA256 verification.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                  paymentMethod === 'COD'
                    ? 'bg-white border-[#FF6B1A]'
                    : 'bg-white/70 border-[#EEEEEE]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-[#FF6B1A]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#151515]">
                      Cash on Delivery (COD)
                    </span>
                    <Truck className="w-4 h-4 text-[#151515]" />
                  </div>
                  <p className="text-xs text-[#777777] mt-1">
                    Pay in cash or UPI upon doorstep delivery across India.
                  </p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Summary Column */}
        <div className="lg:col-span-5">
          <div className="p-6 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] space-y-5 sticky top-24">
            <h2 className="text-lg font-extrabold">Items ({cart.length})</h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.variantId} className="flex items-center gap-3">
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-14 h-16 rounded-xl bg-white object-contain p-1"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#151515] truncate">
                      {item.productName}
                    </p>
                    <p className="text-[11px] text-[#777777]">
                      {item.size} • {item.color} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#151515]">
                    {formatPaise(item.lineTotalPaise)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-[#EEEEEE]">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Coupon code"
                className="flex-1 px-4 py-2.5 rounded-full bg-white border border-[#EEEEEE] text-xs font-semibold outline-none"
              />
            </div>

            <div className="space-y-2 text-sm border-t border-[#EEEEEE] pt-4">
              <div className="flex justify-between">
                <span className="text-[#777777]">Subtotal</span>
                <span className="font-semibold">{formatPaise(cartSubtotalPaise)}</span>
              </div>
              {discountPaise > 0 && (
                <div className="flex justify-between text-[#FF6B1A] font-semibold">
                  <span>Discount</span>
                  <span>-{formatPaise(discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#777777]">Shipping</span>
                <span className="font-semibold">
                  {shippingPaise === 0 ? 'FREE' : formatPaise(shippingPaise)}
                </span>
              </div>
              <div className="flex justify-between text-lg font-black pt-3 border-t border-[#EEEEEE]">
                <span>Total Payable</span>
                <span>{formatPaise(totalPaise)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] disabled:opacity-60 text-white text-sm font-bold orange-glow transition-colors"
            >
              {submitting
                ? 'Processing...'
                : paymentMethod === 'COD'
                  ? `Place COD Order (${formatPaise(totalPaise)})`
                  : `Pay Securely with Razorpay (${formatPaise(totalPaise)})`}
            </button>

            <p className="text-[11px] text-[#777777] flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#FF6B1A]" />
              Zero card/CVV details are stored by UNRULED.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Loading checkout...</div>}>
      <CheckoutInner />
    </Suspense>
  );
}
