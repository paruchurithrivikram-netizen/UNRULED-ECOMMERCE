import React from 'react';
import { CatalogBrowser } from '@/components/store/CatalogBrowser';

export default function MensCollectionPage() {
  return (
    <CatalogBrowser
      title="Men's Collection"
      subtitle="Boxy Tees • 460GSM Hoodies • Utility Cargos"
      fixedGender="MEN"
    />
  );
}
