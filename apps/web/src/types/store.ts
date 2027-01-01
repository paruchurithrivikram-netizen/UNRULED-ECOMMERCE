export type Gender = 'MEN' | 'WOMEN' | 'ACCESSORIES' | 'UNISEX';

export interface InventoryInfo {
  id: string;
  variantId: string;
  stockQuantity: number;
  reservedQuantity: number;
  lowStockThreshold: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  priceOverridePaise?: number | null;
  imageUrl?: string | null;
  isActive: boolean;
  inventory?: InventoryInfo | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  gender: Gender;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
  _count?: { products: number };
}

export interface SizeGuide {
  unit: string;
  note?: string;
  headers: string[];
  rows: string[][];
}

export interface Review {
  id: string;
  rating: number;
  title?: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    avatarUrl?: string | null;
  };
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  fabricCare?: string | null;
  sizeGuideJson?: SizeGuide | null;
  originalPricePaise: number;
  sellingPricePaise: number;
  discountPercent: number;
  images: string[];
  categoryId: string;
  category?: { id: string; name: string; slug: string; gender?: Gender };
  gender: Gender;
  tags: string[];
  isNewArrival: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  isActive: boolean;
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
  variants: ProductVariant[];
  reviews?: Review[];
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
  bgGradient: string;
  placement: 'HERO' | 'EXCLUSIVE_OFFER';
  sortOrder: number;
  isActive: boolean;
}

export interface HomeSection {
  id: string;
  key: string;
  title: string;
  subtitle?: string | null;
  isVisible: boolean;
  sortOrder: number;
}

export interface HomepagePayload {
  banners: Banner[];
  sections: HomeSection[];
  categories: Category[];
  newArrivals: Product[];
  trending: Product[];
  bestSellers: Product[];
  mens: Product[];
  womens: Product[];
  featured: Product[];
  recommended: Product[];
}

export interface UserProfile {
  id: string;
  email?: string | null;
  phone?: string | null;
  fullName: string;
  avatarUrl?: string | null;
  addresses?: Address[];
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface CartLineItem {
  variantId: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
  availableStock: number;
  productName: string;
  productSlug: string;
  imageUrl: string;
  size: string;
  color: string;
  colorHex: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'ORDER' | 'PROMO' | 'SYSTEM' | 'STOCK';
  isRead: boolean;
  linkUrl?: string | null;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: 'RAZORPAY' | 'COD';
  paymentStatus: string;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  totalPaise: number;
  couponCode?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddressJson: Record<string, string>;
  courierName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  placedAt: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  items: Array<{
    id: string;
    productName: string;
    sku: string;
    size: string;
    color: string;
    imageUrl: string;
    unitPricePaise: number;
    quantity: number;
    totalPaise: number;
  }>;
  payments?: Array<{
    id: string;
    provider: string;
    method?: string | null;
    status: string;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
    amountPaise: number;
  }>;
}
