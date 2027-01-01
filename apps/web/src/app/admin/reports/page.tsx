'use client';

import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ADMIN_TOKEN_KEY, apiClient, getApiBase } from '@/lib/api';
import { formatPaise } from '@/lib/currency';

interface ReportPayload {
  period: string;
  summary: {
    ordersCount: number;
    totalRevenuePaise: number;
    averageOrderValuePaise: number;
    paidOrders: number;
    codOrders: number;
  };
  productPerformance: Array<{
    id: string;
    sku: string;
    name: string;
    category: string;
    sellingPricePaise: number;
    soldCount: number;
    estimatedRevenuePaise: number;
  }>;
  customerPerformance: Array<{
    id: string;
    fullName: string;
    email?: string;
    phone?: string;
    orderCount: number;
    totalSpentPaise: number;
  }>;
}

export default function AdminReportsPage() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [report, setReport] = useState<ReportPayload | null>(null);

  useEffect(() => {
    apiClient
      .get<ReportPayload>(`/admin/reports?period=${period}`, 'admin')
      .then(setReport)
      .catch(() => undefined);
  }, [period]);

  const downloadExport = async (
    format: 'csv' | 'xlsx',
    type: 'sales' | 'products' | 'customers',
  ) => {
    const token = window.localStorage.getItem(ADMIN_TOKEN_KEY);
    const url = `${getApiBase()}/admin/reports/export?format=${format}&type=${type}&period=${period}`;
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `unruled-${type}-${period}.${format}`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#151515]">Sales &amp; Analytics Reports</h1>
          <p className="text-xs text-[#777777]">
            Daily, weekly, monthly, and yearly breakdowns with real CSV &amp; Excel exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-full text-xs font-bold capitalize ${
                period === p
                  ? 'bg-[#FF6B1A] text-white'
                  : 'bg-white border border-[#EEEEEE] text-[#151515]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Export Bar */}
      <div className="p-5 rounded-3xl bg-white border border-[#EEEEEE] card-shadow flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold text-[#151515]">Export Verified Data:</span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadExport('csv', 'sales')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5 text-[#FF6B1A]" /> Sales CSV
          </button>
          <button
            type="button"
            onClick={() => downloadExport('xlsx', 'sales')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#151515] text-white text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5 text-[#FF6B1A]" /> Sales Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => downloadExport('xlsx', 'products')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5 text-[#FF6B1A]" /> Products Excel
          </button>
          <button
            type="button"
            onClick={() => downloadExport('csv', 'customers')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5 text-[#FF6B1A]" /> Customers CSV
          </button>
        </div>
      </div>

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-white border border-[#EEEEEE]">
              <p className="text-xs text-[#777777]">Revenue ({period})</p>
              <p className="text-2xl font-black mt-1">
                {formatPaise(report.summary.totalRevenuePaise)}
              </p>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-[#EEEEEE]">
              <p className="text-xs text-[#777777]">Orders</p>
              <p className="text-2xl font-black mt-1">{report.summary.ordersCount}</p>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-[#EEEEEE]">
              <p className="text-xs text-[#777777]">Avg Order Value</p>
              <p className="text-2xl font-black mt-1">
                {formatPaise(report.summary.averageOrderValuePaise)}
              </p>
            </div>
            <div className="p-5 rounded-3xl bg-white border border-[#EEEEEE]">
              <p className="text-xs text-[#777777]">Prepaid vs COD</p>
              <p className="text-2xl font-black mt-1">
                {report.summary.paidOrders} / {report.summary.codOrders}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-[#EEEEEE] card-shadow p-6 space-y-4">
            <h2 className="text-base font-extrabold">Product Performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EEEEEE] text-[#777777]">
                    <th className="pb-3 font-bold">Product</th>
                    <th className="pb-3 font-bold">Category</th>
                    <th className="pb-3 font-bold">Units Sold</th>
                    <th className="pb-3 font-bold text-right">Est. Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {report.productPerformance.map((p) => (
                    <tr key={p.id} className="border-b border-[#EEEEEE]/70 last:border-none">
                      <td className="py-3 font-bold">{p.name}</td>
                      <td className="py-3 text-[#777777]">{p.category}</td>
                      <td className="py-3 font-bold">{p.soldCount}</td>
                      <td className="py-3 text-right font-black">
                        {formatPaise(p.estimatedRevenuePaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AdminShell>
  );
}
