import React from 'react';
import { CatalogBrowser } from '@/components/store/CatalogBrowser';

export default function WomensCollectionPage() {
  return (
    <CatalogBrowser
      title="Women's Collection"
      subtitle="Cropped Fleece • Sculpted Tops • Wide Trousers"
      fixedGender="WOMEN"
    />
  );
}
