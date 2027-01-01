'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { Product } from '@/types/store';
import { ProductCard } from '@/components/store/ProductCard';

export default function WishlistPage() {
  const { user, wishlistIds } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (user) {
      apiClient
        .get<Product[]>('/wishlist')
        .then(setProducts)
        .catch(() => setProducts([]))
        .finally(() => setLoading(false));
    } else if (wishlistIds.length > 0) {
      apiClient
        .get<{ items: Product[] }>('/products?limit=48', 'none')
        .then((res) =>
          setProducts((res.items || []).filter((p) => wishlistIds.includes(p.id))),
        )
        .catch(() => setProducts([]))
        .finally(() => setLoading(false));
    } else {
      setProducts([]);
      setLoading(false);
    }
  }, [user, wishlistIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
      <div className="pb-5 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          Saved Pieces
        </p>
        <h1 className="text-3xl font-black text-[#151515]">My Wishlist</h1>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-3xl bg-[#F7F7F7] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center bg-[#F7F7F7] rounded-3xl space-y-4">
          <div className="w-16 h-16 rounded-full bg-white mx-auto flex items-center justify-center">
            <Heart className="w-7 h-7 text-[#777777]" />
          </div>
          <p className="text-lg font-bold">No saved favorites yet</p>
          <p className="text-sm text-[#777777]">
            Tap the heart icon on any UNRULED drop to save it here.
          </p>
          <Link
            href="/shop"
            className="inline-block px-7 py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
