'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles, Tag } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { HomepagePayload, Product } from '@/types/store';
import { EMPTY_HOMEPAGE_PAYLOAD } from '@/lib/fallback-catalog';
import { HeroCarousel } from '@/components/store/HeroCarousel';
import { ProductCard } from '@/components/store/ProductCard';
import { useStore } from '@/context/StoreContext';

function SectionHeader({
  title,
  subtitle,
  href,
}: {
  title: string;
  subtitle?: string;
  href?: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4 sm:mb-5">
      <div>
        {subtitle && (
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#FF6B1A] mb-1">
            {subtitle}
          </p>
        )}
        <h2 className="text-lg sm:text-2xl font-extrabold text-[#151515] tracking-tight">
          {title}
        </h2>
      </div>
      {href && (
        <Link
          href={href}
          className="text-xs sm:text-sm font-semibold text-[#777777] hover:text-[#FF6B1A] inline-flex items-center gap-1 shrink-0 transition-colors"
        >
          See all <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

export default function HomePage() {
  const { user, recentlyViewed } = useStore();
  const [data, setData] = useState<HomepagePayload>(EMPTY_HOMEPAGE_PAYLOAD);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [filteredGrid, setFilteredGrid] = useState<Product[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiClient
      .get<HomepagePayload>('/products/home', 'none')
      .then((payload) => {
        if (!mounted) return;
        setData(payload);
        setFilteredGrid(payload.newArrivals || []);
        setApiError(null);
      })
      .catch((err) => {
        if (!mounted) return;
        setApiError(
          err instanceof Error
            ? `Backend API unreachable (${err.message}). Start the NestJS API on port 4000 to browse live inventory.`
            : 'Backend API unavailable',
        );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (selectedCategory === 'ALL') {
      setFilteredGrid(data.newArrivals);
      return;
    }
    apiClient
      .get<{ items: Product[] }>(
        `/products?categorySlug=${encodeURIComponent(selectedCategory)}&limit=8`,
        'none',
      )
      .then((res) => setFilteredGrid(res.items || []))
      .catch(() => undefined);
  }, [selectedCategory, data.newArrivals]);

  const exclusiveBanner = data.banners.find(
    (b) => b.placement === 'EXCLUSIVE_OFFER' && b.isActive,
  );

  const isSectionVisible = (key: string) => {
    const found = data.sections.find((s) => s.key === key);
    return found ? found.isVisible : true;
  };

  const quickCategoryPills = [
    { slug: 'ALL', label: 'All' },
    ...data.categories.slice(0, 10).map((c) => ({
      slug: c.slug,
      label: `${c.gender === 'WOMEN' ? 'Women ' : c.gender === 'MEN' ? 'Men ' : ''}${c.name}`,
    })),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-10 sm:space-y-14">
      {/* Greeting Strip (Mobile-First Reference Alignment) */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-[#777777] font-medium">
            {user ? `Hello, ${user.fullName.split(' ')[0]}` : 'NO RULES. NO LIMITS.'}
          </p>
          <p className="text-base sm:text-xl font-extrabold text-[#151515] tracking-tight">
            {user ? 'Ready for Drop 01?' : 'UNRULED Streetwear Studio'}
          </p>
        </div>
        <Link
          href="/shop"
          className="px-4 py-2 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE] text-xs font-bold text-[#151515] transition-colors"
        >
          Drop 01 Live
        </Link>
      </div>

      {apiError && (
        <div className="p-4 rounded-2xl bg-[#FFF6F0] border border-[#FF6B1A]/30 text-xs sm:text-sm text-[#151515]">
          <span className="font-bold text-[#FF6B1A]">Live API Notice:</span> {apiError}
        </div>
      )}

      {/* 1. Hero Promotional Banner */}
      <HeroCarousel banners={data.banners} />

      {/* 2. Shop by Categories (Reference Horizontal Pills + Image Grid) */}
      {isSectionVisible('categories') && (
        <section>
          <SectionHeader title="Categories" subtitle="Shop By Silhouette" href="/categories" />
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
            {quickCategoryPills.map((pill) => {
              const active = selectedCategory === pill.slug;
              return (
                <button
                  key={pill.slug}
                  type="button"
                  onClick={() => setSelectedCategory(pill.slug)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-[#FF6B1A] text-white orange-glow'
                      : 'bg-[#F7F7F7] text-[#151515] hover:bg-[#EEEEEE]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-4">
            {data.categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group p-3 rounded-2xl bg-[#F7F7F7] hover:bg-[#FFFFFF] border border-transparent hover:border-[#EEEEEE] card-shadow transition-all flex flex-col items-center text-center gap-2"
              >
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white overflow-hidden p-1.5">
                  <img
                    src={cat.imageUrl || '/images/products/oversized-tee-black-front.svg'}
                    alt={cat.name}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                  />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B1A]">
                    {cat.gender}
                  </p>
                  <p className="text-[11px] sm:text-xs font-bold text-[#151515] line-clamp-2 leading-tight">
                    {cat.name}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 3. New Arrivals (or Active Category Filter Preview) */}
      {isSectionVisible('new_arrivals') && (
        <section>
          <SectionHeader
            title={
              selectedCategory === 'ALL'
                ? 'New Arrivals'
                : data.categories.find((c) => c.slug === selectedCategory)?.name || 'Filtered Drop'
            }
            subtitle="Season 01"
            href="/shop?isNewArrival=true"
          />
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="aspect-[3/4] rounded-3xl bg-[#F7F7F7] animate-pulse" />
              ))}
            </div>
          ) : filteredGrid.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
              {filteredGrid.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#777777] py-6">
              No products in this selection yet.
            </p>
          )}
        </section>
      )}

      {/* 4. Trending Products */}
      {isSectionVisible('trending') && data.trending.length > 0 && (
        <section>
          <SectionHeader
            title="Trending Products"
            subtitle="High Rotation"
            href="/shop?isTrending=true"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {data.trending.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Exclusive Offers Spotlight */}
      {isSectionVisible('exclusive_offers') && (
        <section>
          <div
            className="rounded-3xl p-6 sm:p-10 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 card-shadow"
            style={{
              background:
                exclusiveBanner?.bgGradient ||
                'linear-gradient(135deg, #FF6B1A 0%, #D94D05 100%)',
            }}
          >
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[11px] font-bold uppercase tracking-widest">
                <Tag className="w-3.5 h-3.5" /> {exclusiveBanner?.badgeText || 'EXCLUSIVE OFFER'}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                {exclusiveBanner?.title || 'USE CODE UNRULED15 FOR 15% OFF'}
              </h2>
              <p className="text-sm text-white/90">
                {exclusiveBanner?.subtitle ||
                  'Valid on orders above ₹2,499. Free express shipping on ₹1,999+.'}
              </p>
            </div>
            <Link
              href={exclusiveBanner?.ctaLink || '/shop'}
              className="px-7 py-3.5 rounded-full bg-[#FFFFFF] text-[#151515] font-bold text-sm hover:bg-[#F7F7F7] transition-colors shrink-0"
            >
              {exclusiveBanner?.ctaText || 'Claim Offer'}
            </Link>
          </div>
        </section>
      )}

      {/* 6. Best Sellers */}
      {isSectionVisible('best_sellers') && data.bestSellers.length > 0 && (
        <section>
          <SectionHeader
            title="Best Sellers"
            subtitle="Most Copped"
            href="/shop?sort=best_selling"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {data.bestSellers.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 7. Men's Collection */}
      {isSectionVisible('mens') && data.mens.length > 0 && (
        <section>
          <SectionHeader
            title="Men's Collection"
            subtitle="Boxy Tees • Hoodies • Utility Cargos"
            href="/men"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {data.mens.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 8. Women's Collection */}
      {isSectionVisible('womens') && data.womens.length > 0 && (
        <section>
          <SectionHeader
            title="Women's Collection"
            subtitle="Sculpted Tops • Cropped Fleece • Wide Trousers"
            href="/women"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {data.womens.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 9. Featured Products */}
      {isSectionVisible('featured') && data.featured.length > 0 && (
        <section>
          <SectionHeader
            title="Featured Products"
            subtitle="Studio Archive"
            href="/shop?isFeatured=true"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {data.featured.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 10. Recently Viewed */}
      {isSectionVisible('recently_viewed') && recentlyViewed.length > 0 && (
        <section>
          <SectionHeader title="Recently Viewed" subtitle="Your History" href="/shop" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {recentlyViewed.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 11. Recommended Products */}
      {isSectionVisible('recommended') && data.recommended.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-[#FF6B1A]" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF6B1A]">
              Curated For You
            </span>
          </div>
          <SectionHeader title="Recommended Products" href="/shop" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {data.recommended.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
