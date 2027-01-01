'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import { Product } from '@/types/store';
import { formatPaise } from '@/lib/currency';
import { useStore } from '@/context/StoreContext';

export function ProductCard({ product }: { product: Product }) {
  const { wishlistIds, toggleWishlist, addToCart } = useStore();
  const [quickSizeOpen, setQuickSizeOpen] = useState(false);

  const isSaved = wishlistIds.includes(product.id);
  const inStockVariants = (product.variants || []).filter(
    (v) => (v.inventory?.stockQuantity ?? 0) - (v.inventory?.reservedQuantity ?? 0) > 0,
  );
  const uniqueSizes = Array.from(new Set(inStockVariants.map((v) => v.size)));
  const totalStock = inStockVariants.reduce(
    (s, v) => s + ((v.inventory?.stockQuantity ?? 0) - (v.inventory?.reservedQuantity ?? 0)),
    0,
  );

  const handleQuickAdd = async (size?: string) => {
    const chosen = size
      ? inStockVariants.find((v) => v.size === size)
      : inStockVariants[0];
    if (!chosen) return;
    await addToCart(product, chosen, 1);
    setQuickSizeOpen(false);
  };

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="group relative bg-[#FFFFFF] rounded-3xl p-2.5 sm:p-3 border border-[#EEEEEE] card-shadow flex flex-col"
    >
      {/* Image Box (#F7F7F7 studio frame inspired by reference UI) */}
      <div className="relative aspect-[4/5] rounded-2xl bg-[#F7F7F7] overflow-hidden">
        <Link href={`/products/${product.slug}`} className="block w-full h-full">
          <img
            src={product.images[0] || '/images/products/oversized-tee-black-front.svg'}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Top-left badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          {product.discountPercent > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-[#FF6B1A] text-white text-[10px] font-bold tracking-wide">
              -{product.discountPercent}%
            </span>
          )}
          {product.isNewArrival && (
            <span className="px-2.5 py-1 rounded-full bg-[#151515] text-white text-[10px] font-semibold tracking-wider uppercase">
              NEW
            </span>
          )}
        </div>

        {/* Top-right Heart Wishlist button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-2.5 right-2.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FFFFFF] floating-shadow flex items-center justify-center transition-transform active:scale-90"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isSaved ? 'fill-[#FF6B1A] text-[#FF6B1A]' : 'text-[#151515]'
            }`}
          />
        </button>

        {/* Quick Size Popover on Bag Tap */}
        {quickSizeOpen && uniqueSizes.length > 0 && (
          <div className="absolute inset-x-2.5 bottom-2.5 bg-[#FFFFFF]/95 backdrop-blur-md rounded-2xl p-2.5 border border-[#EEEEEE] shadow-lg z-20">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#777777]">
                Select Size
              </span>
              <button
                type="button"
                onClick={() => setQuickSizeOpen(false)}
                className="text-[10px] text-[#777777] hover:text-[#151515]"
              >
                Close
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {uniqueSizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => handleQuickAdd(sz)}
                  className="px-2.5 py-1 rounded-lg bg-[#F7F7F7] hover:bg-[#FF6B1A] hover:text-white text-[11px] font-semibold text-[#151515] transition-colors"
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Product Info + Floating Orange Bag CTA */}
      <div className="pt-3 px-1 pb-1 flex items-end justify-between gap-2 flex-1">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-[#777777] mb-0.5">
            <span className="truncate">{product.category?.name || product.gender}</span>
            {product.reviewCount > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#151515] font-medium shrink-0">
                • <Star className="w-3 h-3 fill-[#FF6B1A] text-[#FF6B1A]" />
                {product.ratingAvg.toFixed(1)}
              </span>
            )}
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="block text-xs sm:text-sm font-semibold text-[#151515] line-clamp-2 leading-snug hover:text-[#FF6B1A] transition-colors"
          >
            {product.name}
          </Link>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm sm:text-base font-extrabold text-[#151515]">
              {formatPaise(product.sellingPricePaise)}
            </span>
            {product.originalPricePaise > product.sellingPricePaise && (
              <span className="text-xs text-[#777777] line-through">
                {formatPaise(product.originalPricePaise)}
              </span>
            )}
          </div>
        </div>

        {/* Circular Orange Quick-Add Button matching reference */}
        <button
          type="button"
          disabled={totalStock <= 0}
          onClick={() => {
            if (uniqueSizes.length <= 1) {
              handleQuickAdd(uniqueSizes[0]);
            } else {
              setQuickSizeOpen((v) => !v);
            }
          }}
          aria-label="Quick add to bag"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] disabled:bg-[#EEEEEE] disabled:text-[#777777] text-white flex items-center justify-center shrink-0 orange-glow transition-all active:scale-95"
        >
          <ShoppingBag className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
