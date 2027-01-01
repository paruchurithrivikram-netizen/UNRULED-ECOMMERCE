'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Boxes, History, Plus } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiClient } from '@/lib/api';

interface InventoryRow {
  id: string;
  stockQuantity: number;
  lowStockThreshold: number;
  variant: {
    sku: string;
    size: string;
    color: string;
    product: { name: string; sku: string };
  };
}

interface AdjustmentRow {
  id: string;
  delta: number;
  previousQty: number;
  newQty: number;
  reason: string;
  note?: string | null;
  createdAt: string;
  inventory: {
    variant: { size: string; color: string; product: { name: string } };
  };
}

export default function AdminInventoryPage() {
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [items, setItems] = useState<InventoryRow[]>([]);
  const [adjustments, setAdjustments] = useState<AdjustmentRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const loadAll = async () => {
    const [inv, adj] = await Promise.all([
      apiClient.get<InventoryRow[]>(`/admin/inventory?filter=${filter}`, 'admin'),
      apiClient.get<AdjustmentRow[]>('/admin/inventory/adjustments', 'admin'),
    ]);
    setItems(inv || []);
    setAdjustments(adj || []);
  };

  useEffect(() => {
    loadAll().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const quickAdjust = async (id: string, delta: number, reason: string) => {
    try {
      await apiClient.post(
        `/admin/inventory/${id}/adjust`,
        { delta, reason, note: `Admin quick ${delta > 0 ? 'restock' : 'adjustment'}` },
        'admin',
      );
      setMsg('Inventory updated');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Adjustment failed');
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#151515]">Inventory Ledger</h1>
          <p className="text-xs text-[#777777]">
            Size-wise and colour-wise stock control with immutable audit trail.
          </p>
        </div>

        <div className="flex gap-2">
          {[
            { key: 'all', label: 'All Stock' },
            { key: 'low', label: 'Low-Stock Alerts' },
            { key: 'out', label: 'Out-of-Stock' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key as any)}
              className={`px-4 py-2 rounded-full text-xs font-bold ${
                filter === tab.key
                  ? 'bg-[#FF6B1A] text-white'
                  : 'bg-white border border-[#EEEEEE] text-[#151515]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-2xl bg-[#FFF7F2] border border-[#FF6B1A]/30 text-xs font-semibold">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#EEEEEE] card-shadow overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EEEEEE] text-[#777777]">
                <th className="p-4 font-bold">Product &amp; Variant</th>
                <th className="p-4 font-bold">SKU</th>
                <th className="p-4 font-bold">Stock</th>
                <th className="p-4 font-bold text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isOut = item.stockQuantity === 0;
                const isLow = item.stockQuantity > 0 && item.stockQuantity <= item.lowStockThreshold;
                return (
                  <tr key={item.id} className="border-b border-[#EEEEEE]/70 last:border-none">
                    <td className="p-4">
                      <p className="font-bold">{item.variant.product.name}</p>
                      <p className="text-[11px] text-[#777777]">
                        Size {item.variant.size} • {item.variant.color}
                      </p>
                    </td>
                    <td className="p-4 text-[#777777]">{item.variant.sku}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold ${
                          isOut
                            ? 'bg-red-100 text-red-700'
                            : isLow
                              ? 'bg-[#FFF0E6] text-[#FF6B1A]'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {(isOut || isLow) && <AlertTriangle className="w-3 h-3" />}
                        {item.stockQuantity}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={() => quickAdjust(item.id, 10, 'RESTOCK')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#151515] text-white text-[11px] font-bold"
                      >
                        <Plus className="w-3 h-3" /> 10
                      </button>
                      <button
                        type="button"
                        disabled={item.stockQuantity <= 0}
                        onClick={() => quickAdjust(item.id, -1, 'CORRECTION')}
                        className="px-2.5 py-1.5 rounded-full border border-[#EEEEEE] text-[11px] font-bold disabled:opacity-40"
                      >
                        -1
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl border border-[#EEEEEE] card-shadow p-5 space-y-4">
          <h2 className="text-sm font-extrabold flex items-center gap-2">
            <History className="w-4 h-4 text-[#FF6B1A]" /> Stock Adjustment History
          </h2>
          <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
            {adjustments.map((adj) => (
              <div key={adj.id} className="p-3 rounded-2xl bg-[#F7F7F7] text-xs space-y-0.5">
                <div className="flex justify-between font-bold">
                  <span className="truncate">{adj.inventory.variant.product.name}</span>
                  <span className={adj.delta >= 0 ? 'text-emerald-700' : 'text-[#FF6B1A]'}>
                    {adj.delta >= 0 ? `+${adj.delta}` : adj.delta}
                  </span>
                </div>
                <p className="text-[11px] text-[#777777]">
                  {adj.inventory.variant.size}/{adj.inventory.variant.color} • {adj.reason} (
                  {adj.previousQty} → {adj.newQty})
                </p>
              </div>
            ))}
            {adjustments.length === 0 && (
              <div className="text-xs text-[#777777] flex items-center gap-2">
                <Boxes className="w-4 h-4" /> No recent adjustments.
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
