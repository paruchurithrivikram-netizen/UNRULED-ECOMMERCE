import React from 'react';
import Link from 'next/link';

export default function ReturnsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-6">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          Customer Guarantee
        </p>
        <h1 className="text-3xl font-black text-[#151515]">Returns &amp; Refunds Policy</h1>
      </div>

      <div className="space-y-5 text-sm text-[#777777] leading-relaxed">
        <section className="p-6 rounded-3xl bg-[#F7F7F7] space-y-2">
          <h2 className="text-base font-bold text-[#151515]">14-Day Hassle-Free Return &amp; Exchange</h2>
          <p>
            UNRULED accepts returns or size exchanges within 14 calendar days of delivery.
            Garments must be unworn, unwashed, with original woven hang-tags and packaging intact.
          </p>
        </section>

        <section className="p-6 rounded-3xl bg-[#F7F7F7] space-y-2">
          <h2 className="text-base font-bold text-[#151515]">Razorpay Prepaid Refunds</h2>
          <p>
            Approved refunds for UPI, Google Pay, PhonePe, Cards, and Net Banking orders are
            processed directly via Razorpay back to your original payment source within 5–7 business days.
          </p>
        </section>

        <section className="p-6 rounded-3xl bg-[#F7F7F7] space-y-2">
          <h2 className="text-base font-bold text-[#151515]">Cash on Delivery Refunds</h2>
          <p>
            For COD orders, refunds are issued to your verified UPI ID or bank account within
            3–5 business days after quality inspection at our Hyderabad fulfillment studio.
          </p>
        </section>

        <div className="pt-2">
          <Link
            href="/orders"
            className="inline-block px-6 py-3 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
          >
            Go to My Orders
          </Link>
        </div>
      </div>
    </div>
  );
}
