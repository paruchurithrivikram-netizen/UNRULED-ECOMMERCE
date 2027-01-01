'use client';

import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useStore } from '@/context/StoreContext';

export default function ContactPage() {
  const { showToast } = useStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient.post('/contact', form, 'none');
      setSubmitted(true);
      showToast('Inquiry received! Our studio team will reply shortly.');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send message');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-10">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          Studio Concierge
        </p>
        <h1 className="text-3xl sm:text-4xl font-black text-[#151515]">Contact UNRULED</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 space-y-4">
          <div className="p-6 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#FF6B1A] mt-0.5" />
              <div>
                <p className="font-bold">Email Support</p>
                <p className="text-[#777777]">support@unruled.store</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#FF6B1A] mt-0.5" />
              <div>
                <p className="font-bold">Studio Desk</p>
                <p className="text-[#777777]">Mon–Sat, 10:00 AM – 7:00 PM IST</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#FF6B1A] mt-0.5" />
              <div>
                <p className="font-bold">Flagship Studio</p>
                <p className="text-[#777777]">
                  Road No. 36, Jubilee Hills, Hyderabad, Telangana 500033, India
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          {submitted ? (
            <div className="p-8 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#FF6B1A] mx-auto" />
              <h2 className="text-xl font-extrabold">Message Received</h2>
              <p className="text-sm text-[#777777]">
                Your message has been logged in our system and routed to our customer care team.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-6 py-2.5 rounded-full bg-[#151515] text-white text-xs font-bold"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Your Name *"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="px-4 py-3 rounded-2xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  type="email"
                  required
                  placeholder="Email Address *"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="px-4 py-3 rounded-2xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="Phone (optional)"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="px-4 py-3 rounded-2xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
                <input
                  required
                  placeholder="Subject (e.g. Sizing, Order Inquiry) *"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="px-4 py-3 rounded-2xl bg-white border border-[#EEEEEE] text-sm outline-none"
                />
              </div>
              <textarea
                required
                rows={4}
                placeholder="How can we help?"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl bg-white border border-[#EEEEEE] text-sm outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-3.5 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-bold orange-glow"
              >
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
