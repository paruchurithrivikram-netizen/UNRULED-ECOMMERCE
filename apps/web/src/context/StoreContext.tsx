'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, CUSTOMER_TOKEN_KEY } from '@/lib/api';
import {
  CartLineItem,
  NotificationItem,
  Product,
  ProductVariant,
  UserProfile,
} from '@/types/store';

interface StoreContextValue {
  user: UserProfile | null;
  authLoading: boolean;
  cart: CartLineItem[];
  cartCount: number;
  cartSubtotalPaise: number;
  wishlistIds: string[];
  recentlyViewed: Product[];
  notifications: NotificationItem[];
  unreadNotifications: number;
  isBagOpen: boolean;
  setIsBagOpen: (open: boolean) => void;
  isNotifOpen: boolean;
  setIsNotifOpen: (open: boolean) => void;
  refreshUser: () => Promise<void>;
  loginWithToken: (token: string, user: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  addToCart: (product: Product, variant: ProductVariant, quantity?: number) => Promise<void>;
  updateCartQty: (variantId: string, quantity: number) => Promise<void>;
  removeFromCart: (variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<boolean>;
  trackViewed: (product: Product) => void;
  markNotificationRead: (id: string) => Promise<void>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const GUEST_CART_KEY = 'unruled_guest_cart';
const GUEST_WISHLIST_KEY = 'unruled_guest_wishlist';
const RECENTLY_VIEWED_KEY = 'unruled_recently_viewed';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const hydrateCartFromApi = useCallback(async () => {
    const res = await apiClient.get<{ items: any[] }>('/cart');
    const mapped: CartLineItem[] = (res.items || []).map((it) => ({
      variantId: it.variantId,
      quantity: it.quantity,
      unitPricePaise: it.unitPricePaise,
      lineTotalPaise: it.lineTotalPaise,
      availableStock: it.availableStock,
      productName: it.variant?.product?.name || 'UNRULED Item',
      productSlug: it.variant?.product?.slug || '',
      imageUrl: it.variant?.imageUrl || it.variant?.product?.images?.[0] || '',
      size: it.variant?.size || '',
      color: it.variant?.color || '',
      colorHex: it.variant?.colorHex || '#151515',
    }));
    setCart(mapped);
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const list = await apiClient.get<NotificationItem[]>('/notifications');
      setNotifications(Array.isArray(list) ? list : []);
    } catch {
      // Optional
    }
  }, []);

  const refreshUser = useCallback(async () => {
    setAuthLoading(true);
    try {
      const token =
        typeof window !== 'undefined'
          ? window.localStorage.getItem(CUSTOMER_TOKEN_KEY)
          : null;
      if (!token) {
        setUser(null);
        setAuthLoading(false);
        return;
      }
      const profile = await apiClient.get<UserProfile>('/users/me');
      setUser(profile);
      await hydrateCartFromApi();
      const wish = await apiClient.get<Product[]>('/wishlist').catch(() => []);
      setWishlistIds(wish.map((p) => p.id));
    } catch {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(CUSTOMER_TOKEN_KEY);
      }
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [hydrateCartFromApi]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const storedCart = window.localStorage.getItem(GUEST_CART_KEY);
        if (storedCart) setCart(JSON.parse(storedCart));
        const storedWish = window.localStorage.getItem(GUEST_WISHLIST_KEY);
        if (storedWish) setWishlistIds(JSON.parse(storedWish));
        const storedViewed = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
        if (storedViewed) setRecentlyViewed(JSON.parse(storedViewed));
      } catch {
        // Ignore parse failures
      }
    }
    refreshUser();
    refreshNotifications();
  }, [refreshUser, refreshNotifications]);

  const loginWithToken = useCallback(
    async (token: string, nextUser: UserProfile) => {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
      }
      setUser(nextUser);

      // Merge any guest cart items into authenticated persistent DB cart
      if (typeof window !== 'undefined') {
        try {
          const guestRaw = window.localStorage.getItem(GUEST_CART_KEY);
          const guestItems: CartLineItem[] = guestRaw ? JSON.parse(guestRaw) : [];
          if (guestItems.length > 0) {
            await apiClient.post('/cart/merge', {
              items: guestItems.map((g) => ({
                variantId: g.variantId,
                quantity: g.quantity,
              })),
            });
            window.localStorage.removeItem(GUEST_CART_KEY);
          }
        } catch {
          // Safe fallback
        }
      }

      await hydrateCartFromApi().catch(() => undefined);
      const wish = await apiClient.get<Product[]>('/wishlist').catch(() => []);
      setWishlistIds(wish.map((p) => p.id));
      await refreshNotifications();
    },
    [hydrateCartFromApi, refreshNotifications],
  );

  const logout = useCallback(async () => {
    await apiClient.post('/auth/logout').catch(() => undefined);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(CUSTOMER_TOKEN_KEY);
    }
    setUser(null);
    setCart([]);
    setWishlistIds([]);
    showToast('Signed out');
  }, [showToast]);

  const addToCart = useCallback(
    async (product: Product, variant: ProductVariant, quantity = 1) => {
      const available =
        (variant.inventory?.stockQuantity ?? 0) -
        (variant.inventory?.reservedQuantity ?? 0);
      if (available < quantity) {
        showToast('Selected size/color is out of stock');
        return;
      }

      if (user) {
        try {
          await apiClient.post('/cart/items', { variantId: variant.id, quantity });
          await hydrateCartFromApi();
          showToast(`Added ${product.name} (${variant.size}) to bag`);
          setIsBagOpen(true);
          return;
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Unable to add item');
          return;
        }
      }

      const unitPricePaise = variant.priceOverridePaise ?? product.sellingPricePaise;
      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === variant.id);
        let next: CartLineItem[];
        if (existing) {
          const nextQty = Math.min(available, existing.quantity + quantity);
          next = prev.map((i) =>
            i.variantId === variant.id
              ? { ...i, quantity: nextQty, lineTotalPaise: nextQty * i.unitPricePaise }
              : i,
          );
        } else {
          next = [
            ...prev,
            {
              variantId: variant.id,
              quantity,
              unitPricePaise,
              lineTotalPaise: unitPricePaise * quantity,
              availableStock: available,
              productName: product.name,
              productSlug: product.slug,
              imageUrl: variant.imageUrl || product.images[0] || '',
              size: variant.size,
              color: variant.color,
              colorHex: variant.colorHex,
            },
          ];
        }
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
        }
        return next;
      });
      showToast(`Added ${product.name} (${variant.size}) to bag`);
      setIsBagOpen(true);
    },
    [user, hydrateCartFromApi, showToast],
  );

  const updateCartQty = useCallback(
    async (variantId: string, quantity: number) => {
      if (user) {
        try {
          await apiClient.patch(`/cart/items/${variantId}`, { quantity });
          await hydrateCartFromApi();
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Failed to update quantity');
        }
        return;
      }

      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((i) => i.variantId !== variantId)
            : prev.map((i) =>
                i.variantId === variantId
                  ? {
                      ...i,
                      quantity: Math.min(i.availableStock, quantity),
                      lineTotalPaise:
                        Math.min(i.availableStock, quantity) * i.unitPricePaise,
                    }
                  : i,
              );
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
        }
        return next;
      });
    },
    [user, hydrateCartFromApi, showToast],
  );

  const removeFromCart = useCallback(
    async (variantId: string) => {
      if (user) {
        await apiClient.delete(`/cart/items/${variantId}`);
        await hydrateCartFromApi();
        return;
      }
      setCart((prev) => {
        const next = prev.filter((i) => i.variantId !== variantId);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(next));
        }
        return next;
      });
    },
    [user, hydrateCartFromApi],
  );

  const clearCart = useCallback(async () => {
    if (user) {
      await apiClient.delete('/cart').catch(() => undefined);
    }
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(GUEST_CART_KEY);
    }
    setCart([]);
  }, [user]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (user) {
        const res = await apiClient.post<{ saved: boolean }>('/wishlist/toggle', {
          productId,
        });
        setWishlistIds((prev) =>
          res.saved ? [...new Set([...prev, productId])] : prev.filter((id) => id !== productId),
        );
        showToast(res.saved ? 'Saved to Wishlist' : 'Removed from Wishlist');
        return res.saved;
      }

      let savedNow = false;
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        savedNow = !exists;
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
        }
        return next;
      });
      showToast(savedNow ? 'Saved to Wishlist' : 'Removed from Wishlist');
      return savedNow;
    },
    [user, showToast],
  );

  const trackViewed = useCallback((product: Product) => {
    setRecentlyViewed((prev) => {
      const next = [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 8);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const markNotificationRead = useCallback(
    async (id: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      if (user) {
        await apiClient.post(`/notifications/${id}/read`).catch(() => undefined);
      }
    },
    [user],
  );

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartSubtotalPaise = cart.reduce((s, i) => s + i.lineTotalPaise, 0);
  const unreadNotifications = notifications.filter((n) => !n.isRead).length;

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        cart,
        cartCount,
        cartSubtotalPaise,
        wishlistIds,
        recentlyViewed,
        notifications,
        unreadNotifications,
        isBagOpen,
        setIsBagOpen,
        isNotifOpen,
        setIsNotifOpen,
        refreshUser,
        loginWithToken,
        logout,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        trackViewed,
        markNotificationRead,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
