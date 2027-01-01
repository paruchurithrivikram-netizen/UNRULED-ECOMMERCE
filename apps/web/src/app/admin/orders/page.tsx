'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCcw, Search, Truck, X } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/currency';
import { OrderRecord } from '@/types/store';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [nextStatus, setNextStatus] = useState('SHIPPED');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadOrders = async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (statusFilter) params.set('status', statusFilter);
    const res = await apiClient.get<{ items: OrderRecord[] }>(
      `/admin/orders?${params.toString()}`,
      'admin',
    );
    setOrders(res.items || []);
  };

  useEffect(() => {
    loadOrders().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  const openOrder = (o: OrderRecord) => {
    setSelected(o);
    setNextStatus(o.status);
    setCourierName(o.courierName || '');
    setTrackingNumber(o.trackingNumber || '');
    setTrackingUrl(o.trackingUrl || '');
  };

  const updateOrderStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await apiClient.patch(
        `/admin/orders/${selected.id}/status`,
        { status: nextStatus, courierName, trackingNumber, trackingUrl },
        'admin',
      );
      setMsg(`Order ${selected.orderNumber} updated to ${nextStatus}`);
      setSelected(null);
      await loadOrders();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const issueRefund = async (orderId: string) => {
    try {
      await apiClient.post(`/admin/orders/${orderId}/refund`, {}, 'admin');
      setMsg('Razorpay refund processed');
      setSelected(null);
      await loadOrders();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Refund failed');
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#151515]">Order Management</h1>
          <p className="text-xs text-[#777777]">
            Inspect complete customer details, update fulfillment, and process Razorpay refunds.
          </p>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-2xl bg-[#FFF7F2] border border-[#FF6B1A]/30 text-xs font-semibold flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg(null)}>Dismiss</button>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="flex items-center bg-white rounded-full px-4 py-2.5 border border-[#EEEEEE] flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#777777] mr-2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order ID, customer name, email, phone..."
            className="text-xs outline-none w-full"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-full bg-white border border-[#EEEEEE] text-xs font-bold"
        >
          <option value="">All Statuses</option>
          {['PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'].map(
            (st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ),
          )}
        </select>
      </div>

      <div className="bg-white rounded-3xl border border-[#EEEEEE] card-shadow overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#EEEEEE] text-[#777777]">
              <th className="p-4 font-bold">Order ID</th>
              <th className="p-4 font-bold">Customer &amp; Contact</th>
              <th className="p-4 font-bold">Items</th>
              <th className="p-4 font-bold">Payment</th>
              <th className="p-4 font-bold">Status</th>
              <th className="p-4 font-bold text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.id}
                onClick={() => openOrder(o)}
                className="border-b border-[#EEEEEE]/70 hover:bg-[#F7F7F7]/60 cursor-pointer"
              >
                <td className="p-4 font-bold text-[#151515]">
                  {o.orderNumber}
                  <p className="text-[10px] text-[#777777] font-normal">
                    {new Date(o.placedAt).toLocaleString('en-IN')}
                  </p>
                </td>
                <td className="p-4">
                  <p className="font-bold">{o.customerName}</p>
                  <p className="text-[11px] text-[#777777]">
                    {o.customerPhone} • {o.customerEmail}
                  </p>
                </td>
                <td className="p-4">
                  {o.items.map((it) => (
                    <p key={it.id} className="text-[11px]">
                      {it.productName} ({it.size}/{it.color}) × {it.quantity}
                    </p>
                  ))}
                </td>
                <td className="p-4">
                  <p className="font-bold">{o.paymentMethod}</p>
                  <p className="text-[11px] text-[#777777]">{o.paymentStatus}</p>
                </td>
                <td className="p-4">
                  <span className="px-2.5 py-1 rounded-full bg-[#FFF7F2] text-[#FF6B1A] font-bold">
                    {o.status}
                  </span>
                </td>
                <td className="p-4 text-right font-black">{formatPaise(o.totalPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#EEEEEE]">
              <div>
                <h2 className="text-lg font-black">{selected.orderNumber}</h2>
                <p className="text-xs text-[#777777]">
                  {selected.customerName} • {selected.customerPhone} • {selected.customerEmail}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#F7F7F7] text-xs space-y-1">
              <p className="font-bold text-[#151515]">Delivery Address</p>
              <p className="text-[#777777]">
                {selected.shippingAddressJson?.line1}, {selected.shippingAddressJson?.city},{' '}
                {selected.shippingAddressJson?.state} - {selected.shippingAddressJson?.postalCode}
              </p>
            </div>

            <form onSubmit={updateOrderStatus} className="space-y-3 text-xs">
              <p className="font-bold">Update Order &amp; Tracking</p>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F7F7] font-bold"
              >
                {['PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map(
                  (st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ),
                )}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Courier (e.g. BlueDart)"
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F7]"
                />
                <input
                  placeholder="Tracking Number (AWB)"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F7]"
                />
              </div>
              <input
                placeholder="Tracking URL"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F7F7]"
              />
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-full bg-[#FF6B1A] text-white font-bold flex items-center justify-center gap-1.5"
                >
                  <Truck className="w-4 h-4" /> Save &amp; Notify Customer
                </button>
                {selected.paymentMethod === 'RAZORPAY' &&
                  selected.paymentStatus === 'PAID' && (
                    <button
                      type="button"
                      onClick={() => issueRefund(selected.id)}
                      className="px-4 py-3 rounded-full border border-red-200 text-red-600 font-bold flex items-center gap-1"
                    >
                      <RefreshCcw className="w-3.5 h-3.5" /> Razorpay Refund
                    </button>
                  )}
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
