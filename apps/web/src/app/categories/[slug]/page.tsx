import React from 'react';
import { CatalogBrowser } from '@/components/store/CatalogBrowser';

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const formatted = slug
    .replace(/^(men|women|accessories)-/, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase());

  return (
    <CatalogBrowser
      title={formatted}
      subtitle="UNRULED Category Edit"
      fixedCategorySlug={slug}
    />
  );
}
