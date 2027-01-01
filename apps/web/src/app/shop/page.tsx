import React, { Suspense } from 'react';
import { CatalogBrowser } from '@/components/store/CatalogBrowser';

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#777777]">Loading catalog...</div>}>
      <CatalogBrowser
        title="Shop All Drop 01"
        subtitle="NO RULES. NO LIMITS."
        initialSearch={sp?.search || ''}
      />
    </Suspense>
  );
}
