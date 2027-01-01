'use client';

import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/currency';

interface CustomerRow {
  id: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  createdAt: string;
  orderCount: number;
  totalSpentPaise: number;
  addresses: Array<{
    id: string;
    label: string;
    line1: string;
    city: string;
    state: string;
    postalCode: string;
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    totalPaise: number;
    placedAt: string;
  }>;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<CustomerRow | null>(null);

  useEffect(() => {
    apiClient
      .get<CustomerRow[]>(
        `/admin/customers?search=${encodeURIComponent(search)}`,
        'admin',
      )
      .then(setCustomers)
      .catch(() => undefined);
  }, [search]);

  return (
    <AdminShell>
      <div>
        <h1 className="text-2xl font-black text-[#151515]">Customer Directory</h1>
        <p className="text-xs text-[#777777]">
          Searchable customer records, saved addresses, and full purchase history.
        </p>
      </div>

      <div className="flex items-center bg-white rounded-full px-4 py-2.5 border border-[#EEEEEE] max-w-md">
        <Search className="w-4 h-4 text-[#777777] mr-2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer name, email, or phone..."
          className="text-xs outline-none w-full"
        />
      </div>

      <div className="bg-white rounded-3xl border border-[#EEEEEE] card-shadow overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#EEEEEE] text-[#777777]">
              <th className="p-4 font-bold">Customer</th>
              <th className="p-4 font-bold">Phone &amp; Email</th>
              <th className="p-4 font-bold">Primary Address</th>
              <th className="p-4 font-bold">Orders</th>
              <th className="p-4 font-bold text-right">Total Purchases</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const addr = c.addresses[0];
              return (
                <tr
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className="border-b border-[#EEEEEE]/70 hover:bg-[#F7F7F7]/60 cursor-pointer"
                >
                  <td className="p-4 font-bold">{c.fullName}</td>
                  <td className="p-4">
                    <p>{c.phone || '-'}</p>
                    <p className="text-[11px] text-[#777777]">{c.email || '-'}</p>
                  </td>
                  <td className="p-4 text-[#777777]">
                    {addr
                      ? `${addr.line1}, ${addr.city} (${addr.postalCode})`
                      : 'No saved address'}
                  </td>
                  <td className="p-4 font-bold">{c.orderCount}</td>
                  <td className="p-4 text-right font-black text-[#FF6B1A]">
                    {formatPaise(c.totalSpentPaise)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEEEEE]">
              <div>
                <h2 className="text-lg font-black">{selected.fullName}</h2>
                <p className="text-xs text-[#777777]">
                  {selected.email} • {selected.phone}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-[#777777]">
                Saved Addresses ({selected.addresses.length})
              </h3>
              {selected.addresses.map((a) => (
                <div key={a.id} className="p-3 rounded-2xl bg-[#F7F7F7] text-xs">
                  <span className="font-bold text-[#FF6B1A]">{a.label}: </span>
                  {a.line1}, {a.city}, {a.state} - {a.postalCode}
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-[#777777]">
                Previous Orders ({selected.orders.length})
              </h3>
              {selected.orders.map((o) => (
                <div
                  key={o.id}
                  className="p-3 rounded-2xl border border-[#EEEEEE] flex justify-between text-xs"
                >
                  <div>
                    <p className="font-bold">{o.orderNumber}</p>
                    <p className="text-[11px] text-[#777777]">
                      {new Date(o.placedAt).toLocaleDateString('en-IN')} • {o.status}
                    </p>
                  </div>
                  <span className="font-black">{formatPaise(o.totalPaise)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
