import React from 'react';
import Link from 'next/link';
import { UnruledLogo } from '@/components/brand/UnruledLogo';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
      <div className="rounded-3xl bg-[#151515] text-white p-8 sm:p-14 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-7 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#FF6B1A]">
            THE MANIFESTO
          </p>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            NO RULES. NO LIMITS.
          </h1>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed">
            UNRULED was born from architectural minimalism and relentless street utility.
            We reject throwaway fast fashion in favor of 280 GSM combed cotton tees,
            460 GSM heavyweight brushed French terry hoodies, and precision-cut ripstop cargos.
          </p>
          <Link
            href="/shop"
            className="inline-block px-7 py-3.5 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] text-white text-sm font-bold transition-colors"
          >
            Explore Drop 01
          </Link>
        </div>
        <div className="md:col-span-5 flex justify-center">
          <img
            src="/brand/unruled-logo-original.jpg"
            alt="UNRULED Official Crest"
            className="w-64 rounded-2xl border border-white/15 shadow-2xl"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          {
            title: '280–460 GSM Craft',
            desc: 'Custom-milled heavy jersey and French terry fabrics engineered to hold clean boxy drape wash after wash.',
          },
          {
            title: 'Zero Compromise Fit',
            desc: 'Every silhouette is pattern-graded across Men, Women, and Unisex drops for balanced street proportion.',
          },
          {
            title: 'Limited Release Drops',
            desc: 'Small-batch studio drops tracked to the single variant unit—never overproduced.',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="p-6 rounded-3xl bg-[#F7F7F7] border border-[#EEEEEE] space-y-2"
          >
            <UnruledLogo variant="mark-only" size="sm" />
            <h2 className="text-lg font-extrabold text-[#151515] pt-2">{card.title}</h2>
            <p className="text-sm text-[#777777] leading-relaxed">{card.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
