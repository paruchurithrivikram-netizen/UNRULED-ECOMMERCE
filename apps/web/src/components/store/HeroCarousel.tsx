'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { Banner } from '@/types/store';

export function HeroCarousel({ banners }: { banners: Banner[] }) {
  const heroBanners = banners.filter((b) => b.placement === 'HERO' && b.isActive);
  const slides =
    heroBanners.length > 0
      ? heroBanners
      : [
          {
            id: 'default-hero',
            title: 'DROP 01: NO RULES. NO LIMITS.',
            subtitle: 'Up to 30% Off Heavyweight Streetwear Essentials',
            badgeText: 'SEASON 01',
            ctaText: 'Shop Now',
            ctaLink: '/shop',
            imageUrl: '/images/products/hoodie-bone-front.svg',
            bgGradient: 'linear-gradient(135deg, #FF6B1A 0%, #E9570A 100%)',
            placement: 'HERO' as const,
            sortOrder: 1,
            isActive: true,
          },
        ];

  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((curr) => (curr + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const active = slides[index] || slides[0];

  return (
    <div className="space-y-3">
      <div
        className="relative overflow-hidden rounded-3xl min-h-[210px] sm:min-h-[290px] lg:min-h-[360px] flex items-center card-shadow"
        style={{ background: active.bgGradient }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={active.id}
            initial={{ opacity: 0.85, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0.85, x: -8 }}
            transition={{ duration: 0.2 }}
            className="w-full grid grid-cols-12 items-center px-6 py-7 sm:px-10 lg:px-14 gap-4"
          >
            <div className="col-span-7 sm:col-span-7 space-y-2.5 sm:space-y-4 z-10">
              {active.badgeText && (
                <span className="inline-block px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-white text-[10px] sm:text-xs font-bold tracking-[0.2em] uppercase">
                  {active.badgeText}
                </span>
              )}
              <h1 className="text-xl sm:text-3xl lg:text-5xl font-black text-white leading-[1.08] tracking-tight">
                {active.title}
              </h1>
              {active.subtitle && (
                <p className="text-xs sm:text-sm lg:text-base text-white/90 max-w-md font-medium">
                  {active.subtitle}
                </p>
              )}
              <div className="pt-1 sm:pt-2">
                <Link
                  href={active.ctaLink || '/shop'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 sm:px-7 sm:py-3.5 rounded-full bg-[#FFFFFF] text-[#151515] hover:bg-[#F7F7F7] text-xs sm:text-sm font-bold shadow-lg transition-transform active:scale-95"
                >
                  {active.ctaText || 'Shop Now'}
                  <ArrowRight className="w-4 h-4 text-[#FF6B1A]" />
                </Link>
              </div>
            </div>

            <div className="col-span-5 sm:col-span-5 flex justify-end items-center">
              <div className="relative w-32 h-36 sm:w-56 sm:h-64 lg:w-72 lg:h-80 rounded-2xl overflow-hidden bg-white/15 backdrop-blur-xs p-2 border border-white/20 shadow-xl">
                <img
                  src={active.imageUrl}
                  alt={active.title}
                  className="w-full h-full object-contain drop-shadow-2xl rounded-xl bg-[#F7F7F7]/90"
                />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Carousel Indicators matching reference */}
      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(idx)}
              aria-label={`Slide ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === index ? 'w-6 bg-[#FF6B1A]' : 'w-2 bg-[#EEEEEE]'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
