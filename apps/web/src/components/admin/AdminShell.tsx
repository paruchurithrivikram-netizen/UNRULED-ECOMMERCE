'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PackageCheck,
  ShoppingBag,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { ADMIN_TOKEN_KEY, apiClient } from '@/lib/api';
import { UnruledLogo } from '@/components/brand/UnruledLogo';

interface AdminSession {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    const token =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(ADMIN_TOKEN_KEY)
        : null;
    if (!token) {
      setChecking(false);
      router.replace('/admin/login');
      return;
    }

    apiClient
      .get<AdminSession>('/admin/auth/me', 'admin')
      .then((session) => setAdmin(session))
      .catch(() => {
        window.localStorage.removeItem(ADMIN_TOKEN_KEY);
        router.replace('/admin/login');
      })
      .finally(() => setChecking(false));
  }, [router]);

  const handleLogout = async () => {
    await apiClient.post('/admin/auth/logout', {}, 'admin').catch(() => undefined);
    window.localStorage.removeItem(ADMIN_TOKEN_KEY);
    router.replace('/admin/login');
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] flex items-center justify-center text-sm text-[#777777]">
        Verifying UNRULED Admin session...
      </div>
    );
  }

  if (!admin) return null;

  const navItems = [
    { href: '/admin', label: 'Overview', icon: LayoutDashboard },
    { href: '/admin/products', label: 'Products & Categories', icon: ShoppingBag },
    { href: '/admin/orders', label: 'Orders', icon: PackageCheck },
    { href: '/admin/customers', label: 'Customers', icon: Users },
    { href: '/admin/inventory', label: 'Inventory', icon: Boxes },
    { href: '/admin/marketing', label: 'Marketing', icon: Megaphone },
    { href: '/admin/reports', label: 'Reports & Export', icon: BarChart3 },
    { href: '/admin/automations', label: 'n8n Automations', icon: Workflow },
  ];

  return (
    <div className="min-h-screen bg-[#F7F7F7] text-[#151515] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#FFFFFF] border-r border-[#EEEEEE] flex-col justify-between p-5 shrink-0 sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="pb-4 border-b border-[#EEEEEE]">
            <UnruledLogo variant="light" size="md" />
            <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-[#FFF7F2] text-[#FF6B1A] text-[10px] font-bold uppercase tracking-widest">
              Admin Console
            </span>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-colors ${
                    active
                      ? 'bg-[#FF6B1A] text-white orange-glow'
                      : 'text-[#777777] hover:bg-[#F7F7F7] hover:text-[#151515]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#EEEEEE] space-y-3">
          <div className="px-2">
            <p className="text-xs font-bold text-[#151515] truncate">{admin.fullName}</p>
            <p className="text-[11px] text-[#777777] truncate">{admin.role}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 text-center py-2 rounded-full bg-[#F7F7F7] text-[11px] font-bold text-[#151515]"
            >
              Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-full border border-[#EEEEEE] text-[#777777] hover:text-red-600"
              aria-label="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#EEEEEE] px-4 h-14 flex items-center justify-between">
          <UnruledLogo variant="light" size="sm" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileNav((v) => !v)}
              className="w-9 h-9 rounded-full bg-[#F7F7F7] flex items-center justify-center"
            >
              {mobileNav ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {mobileNav && (
          <div className="lg:hidden bg-[#FFFFFF] border-b border-[#EEEEEE] p-4 grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNav(false)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl text-xs font-bold ${
                    active ? 'bg-[#FF6B1A] text-white' : 'bg-[#F7F7F7] text-[#151515]'
                  }`}
                >
                  <Icon className="w-4 h-4" /> {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="col-span-2 py-2.5 rounded-xl border border-[#EEEEEE] text-xs font-bold text-red-600"
            >
              Sign Out Admin
            </button>
          </div>
        )}

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
