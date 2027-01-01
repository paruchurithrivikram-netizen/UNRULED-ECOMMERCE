'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/currency';

interface OverviewData {
  kpis: {
    totalRevenuePaise: number;
    totalSalesCount: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
  };
  monthlyRevenue: Array<{ month: string; revenuePaise: number; orders: number }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    totalPaise: number;
    status: string;
    paymentStatus: string;
    placedAt: string;
  }>;
  lowStockAlerts: Array<{
    id: string;
    stockQuantity: number;
    variant: {
      sku: string;
      size: string;
      color: string;
      product: { name: string };
    };
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    apiClient
      .get<OverviewData>('/admin/overview', 'admin')
      .then(setData)
      .catch(() => undefined);
  }, []);

  const maxRev = Math.max(
    1,
    ...(data?.monthlyRevenue || []).map((m) => m.revenuePaise),
  );

  const cards = data
    ? [
        {
          label: 'Total Revenue',
          value: formatPaise(data.kpis.totalRevenuePaise),
          icon: IndianRupee,
          accent: true,
        },
        {
          label: 'Total Sales',
          value: String(data.kpis.totalSalesCount),
          icon: ShoppingBag,
        },
        {
          label: 'Total Orders',
          value: String(data.kpis.totalOrders),
          icon: Package,
        },
        {
          label: 'Pending Orders',
          value: String(data.kpis.pendingOrders),
          icon: Clock,
        },
        {
          label: 'Completed Orders',
          value: String(data.kpis.completedOrders),
          icon: CheckCircle2,
        },
        {
          label: 'Total Customers',
          value: String(data.kpis.totalCustomers),
          icon: Users,
        },
        {
          label: 'Active Products',
          value: String(data.kpis.totalProducts),
          icon: ShoppingBag,
        },
        {
          label: 'Low Stock SKUs',
          value: String(data.kpis.lowStockCount),
          icon: AlertTriangle,
        },
      ]
    : [];

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF6B1A]">
            Executive Telemetry
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-[#151515]">
            UNRULED Store Overview
          </h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/products"
            className="px-4 py-2.5 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
          >
            + Manage Products
          </Link>
          <Link
            href="/admin/reports"
            className="px-4 py-2.5 rounded-full bg-[#FFFFFF] border border-[#EEEEEE] text-xs font-bold"
          >
            Export Reports
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="p-5 rounded-3xl bg-[#FFFFFF] border border-[#EEEEEE] card-shadow space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#777777]">{c.label}</span>
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    c.accent
                      ? 'bg-[#FF6B1A] text-white'
                      : 'bg-[#F7F7F7] text-[#151515]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-black text-[#151515]">{c.value}</p>
            </div>
          );
        })}
      </div>

      {/* Monthly Revenue Chart + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-3xl bg-[#FFFFFF] border border-[#EEEEEE] card-shadow space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#151515]">
                Monthly Revenue Analytics
              </h2>
              <p className="text-xs text-[#777777]">Trailing 12 months (INR)</p>
            </div>
          </div>

          <div className="h-56 flex items-end gap-2 sm:gap-3 pt-4">
            {(data?.monthlyRevenue || []).map((m) => {
              const heightPct = Math.max(6, Math.round((m.revenuePaise / maxRev) * 100));
              return (
                <div
                  key={m.month}
                  className="flex-1 flex flex-col items-center gap-2 group"
                >
                  <div className="w-full relative flex flex-col items-center justify-end h-44 bg-[#F7F7F7] rounded-xl p-1">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 px-2 py-0.5 rounded bg-[#151515] text-white text-[10px] font-bold whitespace-nowrap z-10">
                      {formatPaise(m.revenuePaise)} ({m.orders})
                    </span>
                    <div
                      className="w-full rounded-lg bg-[#FF6B1A] group-hover:bg-[#E9570A] transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#777777]">{m.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-3xl bg-[#FFFFFF] border border-[#EEEEEE] card-shadow space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Low-Stock Alerts</h2>
            <Link
              href="/admin/inventory"
              className="text-xs font-bold text-[#FF6B1A] flex items-center gap-0.5"
            >
              Inventory <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5 max-h-60 overflow-y-auto">
            {(data?.lowStockAlerts || []).length === 0 ? (
              <p className="text-xs text-[#777777]">All SKUs healthy.</p>
            ) : (
              data!.lowStockAlerts.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-[#F7F7F7] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{item.variant.product.name}</p>
                    <p className="text-[11px] text-[#777777]">
                      {item.variant.size} • {item.variant.color}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      item.stockQuantity === 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-[#FFF0E6] text-[#FF6B1A]'
                    }`}
                  >
                    {item.stockQuantity === 0 ? 'OUT' : `${item.stockQuantity} left`}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="p-6 rounded-3xl bg-[#FFFFFF] border border-[#EEEEEE] card-shadow space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">Recent Orders</h2>
          <Link href="/admin/orders" className="text-xs font-bold text-[#FF6B1A]">
            View All Orders
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EEEEEE] text-[#777777]">
                <th className="pb-3 font-bold">Order ID</th>
                <th className="pb-3 font-bold">Customer</th>
                <th className="pb-3 font-bold">Payment</th>
                <th className="pb-3 font-bold">Status</th>
                <th className="pb-3 font-bold text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentOrders || []).map((o) => (
                <tr key={o.id} className="border-b border-[#EEEEEE]/70 last:border-none">
                  <td className="py-3 font-bold">{o.orderNumber}</td>
                  <td className="py-3">{o.customerName}</td>
                  <td className="py-3">{o.paymentStatus}</td>
                  <td className="py-3">
                    <span className="px-2.5 py-1 rounded-full bg-[#F7F7F7] font-bold">
                      {o.status}
                    </span>
                  </td>
                  <td className="py-3 text-right font-bold">{formatPaise(o.totalPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
