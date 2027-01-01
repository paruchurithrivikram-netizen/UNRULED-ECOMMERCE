import React from 'react';

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-6">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          Data &amp; Security
        </p>
        <h1 className="text-3xl font-black text-[#151515]">Privacy Policy</h1>
      </div>

      <div className="space-y-4 text-sm text-[#777777] leading-relaxed">
        <p>
          UNRULED Apparel Pvt. Ltd. respects your privacy and handles personal data in accordance
          with India&apos;s Digital Personal Data Protection (DPDP) Act and modern security standards.
        </p>
        <h2 className="text-base font-bold text-[#151515] pt-2">1. Information We Collect</h2>
        <p>
          We collect your name, email address, phone number, delivery addresses, and order history
          strictly to fulfill orders, verify OTP logins, provide tracking updates, and improve sizing recommendations.
        </p>
        <h2 className="text-base font-bold text-[#151515] pt-2">2. Payment Data Protection</h2>
        <p>
          All online payments are processed exclusively through Razorpay&apos;s PCI-DSS compliant checkout.
          UNRULED never collects, transmits, or stores debit/credit card numbers, CVVs, or UPI PINs.
        </p>
        <h2 className="text-base font-bold text-[#151515] pt-2">3. Security &amp; Cookies</h2>
        <p>
          Authentication relies on HttpOnly encrypted JWT cookies and strict separation between
          customer and administrative access endpoints.
        </p>
      </div>
    </div>
  );
}
