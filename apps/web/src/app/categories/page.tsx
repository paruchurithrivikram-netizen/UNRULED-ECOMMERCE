'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Category, Gender } from '@/types/store';
import { FALLBACK_CATEGORIES } from '@/lib/fallback-catalog';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES);

  useEffect(() => {
    apiClient
      .get<Category[]>('/categories', 'none')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) setCategories(res);
      })
      .catch(() => undefined);
  }, []);

  const groups: Array<{ gender: Gender; title: string; badge: string }> = [
    { gender: 'MEN', title: 'Men Streetwear', badge: '9 Categories' },
    { gender: 'WOMEN', title: 'Women Streetwear', badge: '8 Categories' },
    { gender: 'ACCESSORIES', title: 'Hardware & Accessories', badge: '3 Categories' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-12">
      <div className="space-y-2 pb-6 border-b border-[#EEEEEE]">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">
          UNRULED Directory
        </p>
        <h1 className="text-3xl sm:text-4xl font-black text-[#151515]">
          Shop by Categories
        </h1>
        <p className="text-sm text-[#777777]">
          Every silhouette engineered in heavyweight fabrics with minimal detailing.
        </p>
      </div>

      {groups.map((grp) => {
        const list = categories.filter((c) => c.gender === grp.gender);
        return (
          <section key={grp.gender} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#151515]">
                {grp.title}
              </h2>
              <span className="px-3 py-1 rounded-full bg-[#F7F7F7] text-xs font-bold text-[#777777]">
                {list.length} Categories
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {list.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="group p-4 rounded-3xl bg-[#F7F7F7] hover:bg-[#FFFFFF] border border-transparent hover:border-[#EEEEEE] card-shadow transition-all flex items-center gap-4"
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white p-1.5 shrink-0 overflow-hidden">
                    <img
                      src={cat.imageUrl || '/images/products/oversized-tee-black-front.svg'}
                      alt={cat.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#151515] group-hover:text-[#FF6B1A] truncate">
                      {cat.name}
                    </p>
                    <p className="text-xs text-[#777777] line-clamp-2 mt-0.5">
                      {cat.description || 'Explore Drop 01 pieces'}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#777777] group-hover:text-[#FF6B1A] shrink-0" />
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
