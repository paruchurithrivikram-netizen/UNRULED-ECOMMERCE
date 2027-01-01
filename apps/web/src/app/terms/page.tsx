import React from 'react';

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-6">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          Legal
        </p>
        <h1 className="text-3xl font-black text-[#151515]">Terms &amp; Conditions</h1>
      </div>

      <div className="space-y-4 text-sm text-[#777777] leading-relaxed">
        <p>
          Welcome to UNRULED. By accessing or purchasing from this platform, you agree to the
          following terms governing orders, pricing, intellectual property, and returns.
        </p>
        <h2 className="text-base font-bold text-[#151515] pt-2">1. Pricing &amp; Availability</h2>
        <p>
          All prices are listed in Indian Rupees (INR) inclusive of applicable taxes. Inventory is
          tracked in real time; orders are confirmed only after atomic stock verification and
          verified payment events (or COD confirmation).
        </p>
        <h2 className="text-base font-bold text-[#151515] pt-2">2. Brand &amp; Intellectual Property</h2>
        <p>
          The UNRULED emblem, wordmark, &ldquo;NO RULES. NO LIMITS.&rdquo; tagline, product designs,
          and studio photography are the exclusive property of UNRULED Apparel Pvt. Ltd.
        </p>
        <h2 className="text-base font-bold text-[#151515] pt-2">3. Cancellations &amp; Disputes</h2>
        <p>
          Orders in PENDING or CONFIRMED status may be cancelled directly from your account prior
          to dispatch. Disputed transactions are resolved strictly via verified Razorpay transaction logs.
        </p>
      </div>
    </div>
  );
}
