'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Heart,
  Home,
  Search,
  ShoppingBag,
  Trash2,
  User,
  X,
  Plus,
  Minus,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { UnruledLogo } from '@/components/brand/UnruledLogo';
import { useStore } from '@/context/StoreContext';
import { formatPaise } from '@/lib/currency';

export function StoreShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAdminRoute = pathname?.startsWith('/admin');
  const {
    user,
    cart,
    cartCount,
    cartSubtotalPaise,
    wishlistIds,
    notifications,
    unreadNotifications,
    isBagOpen,
    setIsBagOpen,
    isNotifOpen,
    setIsNotifOpen,
    updateCartQty,
    removeFromCart,
    markNotificationRead,
    toastMessage,
  } = useStore();

  const [headerSearch, setHeaderSearch] = useState('');

  if (isAdminRoute) {
    return <>{children}</>;
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/shop', label: 'Shop' },
    { href: '/men', label: 'Men' },
    { href: '/women', label: 'Women' },
    { href: '/categories', label: 'Categories' },
    { href: '/track-order', label: 'Track Order' },
  ];

  const mobileTabs = [
    { href: '/', label: 'Home', icon: Home, match: (p: string) => p === '/' },
    {
      href: '/shop',
      label: 'Search',
      icon: Search,
      match: (p: string) => p.startsWith('/shop') || p.startsWith('/categories'),
    },
    {
      href: '/wishlist',
      label: 'Wishlist',
      icon: Heart,
      badge: wishlistIds.length,
      match: (p: string) => p.startsWith('/wishlist'),
    },
    {
      href: user ? '/profile' : '/login',
      label: 'Profile',
      icon: User,
      match: (p: string) =>
        p.startsWith('/profile') ||
        p.startsWith('/orders') ||
        p.startsWith('/login') ||
        p.startsWith('/register'),
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#151515] flex flex-col">
      {/* Top Bar — Mobile-First inspired by reference UI + Desktop Navigation */}
      <header className="sticky top-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#EEEEEE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 group">
              <UnruledLogo variant="light" size="md" showTagline />
            </Link>
            {user && (
              <div className="hidden sm:flex lg:hidden flex-col pl-3 border-l border-[#EEEEEE]">
                <span className="text-[11px] text-[#777777]">Hello, {user.fullName.split(' ')[0]}</span>
                <span className="text-xs font-semibold text-[#151515]">Welcome back</span>
              </div>
            )}
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm font-medium transition-colors relative py-1 ${
                    active
                      ? 'text-[#151515] font-semibold'
                      : 'text-[#777777] hover:text-[#151515]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FF6B1A] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Search + Action Circles */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <form
              onSubmit={handleSearchSubmit}
              className="hidden md:flex items-center bg-[#F7F7F7] rounded-full px-3.5 py-2 w-56 xl:w-64 border border-transparent focus-within:border-[#EEEEEE] focus-within:bg-[#FFFFFF] transition-all"
            >
              <Search className="w-4 h-4 text-[#777777] mr-2 shrink-0" />
              <input
                type="text"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search hoodies, cargos..."
                className="bg-transparent text-xs text-[#151515] placeholder:text-[#777777] outline-none w-full"
              />
            </form>

            <button
              type="button"
              onClick={() => setIsNotifOpen(true)}
              aria-label="Notifications"
              className="relative w-10 h-10 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] flex items-center justify-center transition-colors"
            >
              <Bell className="w-4.5 h-4.5 text-[#151515]" />
              {unreadNotifications > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[#FF6B1A] ring-2 ring-[#FFFFFF]" />
              )}
            </button>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="hidden md:flex relative w-10 h-10 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] items-center justify-center transition-colors"
            >
              <Heart className="w-4.5 h-4.5 text-[#151515]" />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#151515] text-white text-[10px] font-bold flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsBagOpen(true)}
              aria-label="Shopping Bag"
              className="relative w-10 h-10 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] flex items-center justify-center transition-colors"
            >
              <ShoppingBag className="w-4.5 h-4.5 text-[#151515]" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF6B1A] text-white text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            <Link
              href={user ? '/profile' : '/login'}
              className="hidden md:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] transition-colors text-xs font-semibold text-[#151515]"
            >
              <span className="w-6 h-6 rounded-full bg-[#151515] text-white flex items-center justify-center text-[10px] font-bold">
                {user ? user.fullName.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
              </span>
              <span>{user ? user.fullName.split(' ')[0] : 'Sign In'}</span>
            </Link>
          </div>
        </div>

        {/* Mobile Search Strip (matching reference app layout) */}
        <div className="md:hidden px-4 pb-3 pt-1 flex items-center gap-2.5">
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 flex items-center bg-[#F7F7F7] rounded-full px-4 py-2.5"
          >
            <Search className="w-4 h-4 text-[#777777] mr-2.5 shrink-0" />
            <input
              type="text"
              value={headerSearch}
              onChange={(e) => setHeaderSearch(e.target.value)}
              placeholder="Search oversized tees, hoodies..."
              className="bg-transparent text-sm text-[#151515] placeholder:text-[#777777] outline-none w-full"
            />
          </form>
          <Link
            href="/shop"
            aria-label="Filter Catalog"
            className="w-10 h-10 rounded-full bg-[#F7F7F7] flex items-center justify-center text-[#151515] shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-12">{children}</main>

      {/* Minimal Luxury Streetwear Footer */}
      <footer className="bg-[#FFFFFF] border-t border-[#EEEEEE] pb-24 md:pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#EEEEEE]">
            <div className="md:col-span-4 space-y-4">
              <UnruledLogo variant="light" size="lg" showTagline />
              <p className="text-sm text-[#777777] max-w-sm leading-relaxed">
                International architectural streetwear crafted in heavyweight fabrics.
                Minimal form. Unapologetic presence.
              </p>
              <div className="flex items-center gap-3 pt-1">
                <img
                  src="/brand/unruled-logo-original.jpg"
                  alt="UNRULED Official Crest"
                  className="w-12 h-12 rounded-xl object-cover border border-[#EEEEEE]"
                />
                <div className="text-xs">
                  <p className="font-bold text-[#151515] tracking-wider">UNRULED STUDIO</p>
                  <p className="text-[#777777]">NO RULES. NO LIMITS.</p>
                </div>
              </div>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#151515]">
                Collections
              </h3>
              <ul className="space-y-2 text-sm text-[#777777]">
                <li><Link href="/shop" className="hover:text-[#FF6B1A]">All Products</Link></li>
                <li><Link href="/men" className="hover:text-[#FF6B1A]">Men&apos;s Collection</Link></li>
                <li><Link href="/women" className="hover:text-[#FF6B1A]">Women&apos;s Collection</Link></li>
                <li><Link href="/categories" className="hover:text-[#FF6B1A]">All Categories</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#151515]">
                Customer Care
              </h3>
              <ul className="space-y-2 text-sm text-[#777777]">
                <li><Link href="/orders" className="hover:text-[#FF6B1A]">My Orders</Link></li>
                <li><Link href="/track-order" className="hover:text-[#FF6B1A]">Track Order</Link></li>
                <li><Link href="/returns" className="hover:text-[#FF6B1A]">Returns &amp; Refunds</Link></li>
                <li><Link href="/contact" className="hover:text-[#FF6B1A]">Contact Studio</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#151515]">
                Brand &amp; Legal
              </h3>
              <ul className="space-y-2 text-sm text-[#777777]">
                <li><Link href="/about" className="hover:text-[#FF6B1A]">About UNRULED</Link></li>
                <li><Link href="/privacy-policy" className="hover:text-[#FF6B1A]">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-[#FF6B1A]">Terms &amp; Conditions</Link></li>
                <li><Link href="/admin/login" className="hover:text-[#FF6B1A]">Admin Console</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#777777]">
            <p>© {new Date().getFullYear()} UNRULED Apparel Pvt. Ltd. All rights reserved.</p>
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-full bg-[#F7F7F7] text-[#151515] font-medium">
                Razorpay Secured
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#F7F7F7] text-[#151515] font-medium">
                UPI • Cards • COD
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Navigation (matching reference screenshot) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF] border-t border-[#EEEEEE] px-4 py-2 floating-shadow">
        <div className="grid grid-cols-4 items-center max-w-md mx-auto">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.match(pathname || '/');
            return (
              <Link
                key={tab.label}
                href={tab.href}
                className="relative flex flex-col items-center justify-center py-1 gap-1"
              >
                {active && (
                  <span className="absolute -top-2 w-2 h-1 rounded-b-full bg-[#FF6B1A]" />
                )}
                <div
                  className={`relative w-9 h-8 rounded-xl flex items-center justify-center transition-colors ${
                    active ? 'bg-[#FF6B1A] text-white' : 'text-[#777777]'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                  {tab.badge ? (
                    <span className="absolute -top-1 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#151515] text-white text-[9px] font-bold flex items-center justify-center">
                      {tab.badge}
                    </span>
                  ) : null}
                </div>
                <span
                  className={`text-[11px] font-medium ${
                    active ? 'text-[#FF6B1A] font-semibold' : 'text-[#777777]'
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Slide-over Shopping Bag Drawer */}
      <AnimatePresence>
        {isBagOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsBagOpen(false)}
              className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative w-full max-w-md bg-[#FFFFFF] h-full z-10 flex flex-col shadow-2xl"
            >
              <div className="px-6 py-5 border-b border-[#EEEEEE] flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-[#151515]">Shopping Bag</h2>
                  <p className="text-xs text-[#777777]">{cartCount} item(s) selected</p>
                </div>
                <button
                  onClick={() => setIsBagOpen(false)}
                  className="w-9 h-9 rounded-full bg-[#F7F7F7] flex items-center justify-center text-[#151515]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {cart.length === 0 ? (
                  <div className="text-center py-16 space-y-4">
                    <div className="w-16 h-16 rounded-full bg-[#F7F7F7] mx-auto flex items-center justify-center text-[#777777]">
                      <ShoppingBag className="w-7 h-7" />
                    </div>
                    <p className="text-sm font-medium text-[#151515]">Your bag is empty</p>
                    <p className="text-xs text-[#777777]">
                      Explore Drop 01 oversized tees, hoodies, and technical cargos.
                    </p>
                    <Link
                      href="/shop"
                      onClick={() => setIsBagOpen(false)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-semibold transition-colors"
                    >
                      Explore Drop 01
                    </Link>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.variantId}
                      className="flex gap-4 p-3 rounded-2xl bg-[#F7F7F7]"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-20 h-24 rounded-xl object-cover bg-white shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <Link
                          href={`/products/${item.productSlug}`}
                          onClick={() => setIsBagOpen(false)}
                          className="text-sm font-semibold text-[#151515] line-clamp-1 hover:text-[#FF6B1A]"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-[#777777] mt-0.5">
                          Size: <span className="text-[#151515] font-medium">{item.size}</span> •{' '}
                          {item.color}
                        </p>
                        <p className="text-sm font-bold text-[#151515] mt-1.5">
                          {formatPaise(item.lineTotalPaise)}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center gap-2 bg-white rounded-full px-2 py-1 border border-[#EEEEEE]">
                            <button
                              onClick={() =>
                                updateCartQty(item.variantId, item.quantity - 1)
                              }
                              className="w-5 h-5 flex items-center justify-center text-[#151515]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-semibold w-4 text-center">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                updateCartQty(item.variantId, item.quantity + 1)
                              }
                              disabled={item.quantity >= item.availableStock}
                              className="w-5 h-5 flex items-center justify-center text-[#151515] disabled:opacity-30"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <button
                            onClick={() => removeFromCart(item.variantId)}
                            className="text-[#777777] hover:text-red-600 p-1"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div className="p-6 border-t border-[#EEEEEE] bg-[#FFFFFF] space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#777777]">Subtotal</span>
                    <span className="text-lg font-bold text-[#151515]">
                      {formatPaise(cartSubtotalPaise)}
                    </span>
                  </div>
                  <p className="text-xs text-[#777777]">
                    {cartSubtotalPaise >= 199900
                      ? 'You unlocked FREE express shipping.'
                      : `Add ${formatPaise(199900 - cartSubtotalPaise)} more for free shipping.`}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Link
                      href="/cart"
                      onClick={() => setIsBagOpen(false)}
                      className="py-3.5 rounded-full border border-[#EEEEEE] text-center text-sm font-semibold text-[#151515] hover:bg-[#F7F7F7] transition-colors"
                    >
                      View Bag
                    </Link>
                    <Link
                      href="/checkout"
                      onClick={() => setIsBagOpen(false)}
                      className="py-3.5 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-center text-sm font-semibold flex items-center justify-center gap-1.5 orange-glow transition-colors"
                    >
                      Checkout <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Notifications Drawer */}
      <AnimatePresence>
        {isNotifOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNotifOpen(false)}
              className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="relative w-full max-w-sm bg-[#FFFFFF] h-full z-10 flex flex-col shadow-2xl"
            >
              <div className="px-6 py-5 border-b border-[#EEEEEE] flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#151515]">Notifications</h2>
                <button
                  onClick={() => setIsNotifOpen(false)}
                  className="w-9 h-9 rounded-full bg-[#F7F7F7] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {notifications.length === 0 ? (
                  <p className="text-sm text-[#777777] text-center py-12">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        markNotificationRead(n.id);
                        if (n.linkUrl) {
                          setIsNotifOpen(false);
                          router.push(n.linkUrl);
                        }
                      }}
                      className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                        n.isRead
                          ? 'bg-[#FFFFFF] border-[#EEEEEE]'
                          : 'bg-[#F7F7F7] border-[#FF6B1A]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B1A]">
                          {n.type}
                        </span>
                        {!n.isRead && (
                          <span className="w-2 h-2 rounded-full bg-[#FF6B1A]" />
                        )}
                      </div>
                      <p className="text-sm font-semibold text-[#151515] mt-1">{n.title}</p>
                      <p className="text-xs text-[#777777] mt-1 leading-relaxed">
                        {n.message}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Subtle Floating Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#151515] text-white text-xs sm:text-sm font-medium shadow-xl whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
