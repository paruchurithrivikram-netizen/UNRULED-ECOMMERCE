'use client';

import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Category, Gender, Product } from '@/types/store';
import { ProductCard } from '@/components/store/ProductCard';

interface CatalogBrowserProps {
  title: string;
  subtitle?: string;
  fixedGender?: Gender;
  fixedCategorySlug?: string;
  initialSearch?: string;
}

export function CatalogBrowser({
  title,
  subtitle,
  fixedGender,
  fixedCategorySlug,
  initialSearch = '',
}: CatalogBrowserProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState(initialSearch);
  const [gender, setGender] = useState<string>(fixedGender || 'ALL');
  const [categorySlug, setCategorySlug] = useState<string>(fixedCategorySlug || 'ALL');
  const [size, setSize] = useState<string>('ALL');
  const [sort, setSort] = useState<string>('newest');
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const q = fixedGender ? `?gender=${fixedGender}` : '';
    apiClient
      .get<Category[]>(`/categories${q}`, 'none')
      .then(setCategories)
      .catch(() => undefined);
  }, [fixedGender]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (gender !== 'ALL') params.set('gender', gender);
    if (categorySlug !== 'ALL') params.set('categorySlug', categorySlug);
    if (size !== 'ALL') params.set('size', size);
    if (sort) params.set('sort', sort);
    params.set('limit', '36');

    apiClient
      .get<{ items: Product[] }>(`/products?${params.toString()}`, 'none')
      .then((res) => setProducts(res.items || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [search, gender, categorySlug, size, sort]);

  const sizes = ['ALL', 'XS', 'S', 'M', 'L', 'XL', '28', '30', '32', '34', 'ONE SIZE'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#EEEEEE]">
        <div>
          {subtitle && (
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A] mb-1.5">
              {subtitle}
            </p>
          )}
          <h1 className="text-2xl sm:text-4xl font-black text-[#151515] tracking-tight">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-[#F7F7F7] rounded-full px-4 py-2.5 flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#777777] mr-2 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="bg-transparent text-sm outline-none w-full"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')}>
                <X className="w-3.5 h-3.5 text-[#777777]" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] text-xs font-bold text-[#151515]"
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-4 py-2.5 rounded-full bg-[#F7F7F7] text-xs font-bold text-[#151515] outline-none"
          >
            <option value="newest">Newest</option>
            <option value="best_selling">Best Selling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Biggest Discount</option>
          </select>
        </div>
      </div>

      {/* Category Horizontal Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setCategorySlug('ALL')}
          className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
            categorySlug === 'ALL'
              ? 'bg-[#FF6B1A] text-white'
              : 'bg-[#F7F7F7] text-[#151515] hover:bg-[#EEEEEE]'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategorySlug(cat.slug)}
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
              categorySlug === cat.slug
                ? 'bg-[#FF6B1A] text-white'
                : 'bg-[#F7F7F7] text-[#151515] hover:bg-[#EEEEEE]'
            }`}
          >
            {!fixedGender ? `${cat.gender} • ${cat.name}` : cat.name}
          </button>
        ))}
      </div>

      {/* Expandable Gender & Size Filter Drawer */}
      {filtersOpen && (
        <div className="p-5 rounded-3xl bg-[#F7F7F7] space-y-4 border border-[#EEEEEE]">
          {!fixedGender && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#777777] mb-2">
                Collection
              </p>
              <div className="flex flex-wrap gap-2">
                {['ALL', 'MEN', 'WOMEN', 'ACCESSORIES'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                      gender === g
                        ? 'bg-[#151515] text-white'
                        : 'bg-white text-[#151515] border border-[#EEEEEE]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#777777] mb-2">
              Size
            </p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                    size === s
                      ? 'bg-[#FF6B1A] text-white'
                      : 'bg-white text-[#151515] border border-[#EEEEEE]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-[3/4] rounded-3xl bg-[#F7F7F7] animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-[#F7F7F7] rounded-3xl space-y-3">
          <p className="text-base font-bold text-[#151515]">No products match those filters</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSize('ALL');
              if (!fixedGender) setGender('ALL');
              if (!fixedCategorySlug) setCategorySlug('ALL');
            }}
            className="px-5 py-2.5 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
