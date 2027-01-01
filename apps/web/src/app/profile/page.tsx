'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { Address } from '@/types/store';

export default function ProfilePage() {
  const { user, authLoading, refreshUser, logout, showToast } = useStore();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addingAddr, setAddingAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'Home',
    fullName: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
  });

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || '');
    setPhone(user.phone || '');
    apiClient
      .get<Address[]>('/users/addresses')
      .then(setAddresses)
      .catch(() => undefined);
  }, [user]);

  if (authLoading) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-sm text-[#777777]">Loading profile...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <User className="w-10 h-10 text-[#FF6B1A] mx-auto" />
        <h1 className="text-2xl font-black">My Profile</h1>
        <p className="text-sm text-[#777777]">Sign in to view your account, addresses, and orders.</p>
        <Link
          href="/login"
          className="inline-block px-7 py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.patch('/users/me', { fullName, phone });
      await refreshUser();
      showToast('Profile updated');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await apiClient.post<Address>('/users/addresses', {
        ...newAddr,
        isDefault: addresses.length === 0,
      });
      setAddresses((prev) => [created, ...prev]);
      setAddingAddr(false);
      setNewAddr({
        label: 'Home',
        fullName: '',
        phone: '',
        line1: '',
        city: '',
        state: '',
        postalCode: '',
      });
      showToast('Address saved');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save address');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await apiClient.delete(`/users/addresses/${id}`);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address deleted');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EEEEEE]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
            UNRULED Member
          </p>
          <h1 className="text-3xl font-black text-[#151515]">Hello, {user.fullName}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/orders"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] text-xs font-bold"
          >
            <Package className="w-4 h-4 text-[#FF6B1A]" /> My Orders
          </Link>
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#EEEEEE] text-xs font-bold text-[#777777] hover:text-red-600"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <form
          onSubmit={saveProfile}
          className="md:col-span-5 p-6 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] space-y-4 h-fit"
        >
          <h2 className="text-lg font-extrabold">Account Details</h2>
          <div>
            <label className="block text-xs font-bold mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Email</label>
            <input
              disabled
              value={user.email || 'Registered via Mobile OTP'}
              className="w-full px-4 py-2.5 rounded-xl bg-[#EEEEEE] text-sm text-[#777777]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919876543210"
              className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
          >
            Save Profile
          </button>
        </form>

        <div className="md:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#FF6B1A]" /> Saved Delivery Addresses
            </h2>
            <button
              type="button"
              onClick={() => setAddingAddr((v) => !v)}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#151515] text-white text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Address
            </button>
          </div>

          {addingAddr && (
            <form
              onSubmit={handleAddAddress}
              className="p-5 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <input
                placeholder="Label (Home / Work)"
                value={newAddr.label}
                onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm"
              />
              <input
                required
                placeholder="Recipient Name *"
                value={newAddr.fullName}
                onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm"
              />
              <input
                required
                placeholder="Phone *"
                value={newAddr.phone}
                onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm"
              />
              <input
                required
                placeholder="PIN Code *"
                value={newAddr.postalCode}
                onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm"
              />
              <input
                required
                placeholder="Address Line 1 *"
                value={newAddr.line1}
                onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm"
              />
              <input
                required
                placeholder="City *"
                value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm"
              />
              <input
                required
                placeholder="State *"
                value={newAddr.state}
                onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                className="px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-3 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
              >
                Save Delivery Address
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[#F7F7F7] text-center text-sm text-[#777777]">
              No saved addresses yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-5 rounded-3xl border border-[#EEEEEE] bg-white space-y-1.5 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFF7F2] text-[#FF6B1A] text-[10px] font-bold uppercase">
                      {addr.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-[#777777] hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm font-bold text-[#151515]">{addr.fullName}</p>
                  <p className="text-xs text-[#777777]">
                    {addr.line1}
                    {addr.line2 ? `, ${addr.line2}` : ''}, {addr.city}, {addr.state} -{' '}
                    {addr.postalCode}
                  </p>
                  <p className="text-xs font-semibold text-[#151515]">{addr.phone}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
