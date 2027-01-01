'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Check,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/currency';
import { Product, ProductVariant } from '@/types/store';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from '@/components/store/ProductCard';

export default function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, addToCart, wishlistIds, toggleWishlist, trackViewed, showToast } =
    useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState<number>(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<{ product: Product; related: Product[] }>(
        `/products/${slug}`,
      );
      setProduct(res.product);
      setRelated(res.related || []);
      trackViewed(res.product);

      const firstInStock =
        res.product.variants.find(
          (v) => (v.inventory?.stockQuantity ?? 0) > 0,
        ) || res.product.variants[0];
      if (firstInStock) {
        setSelectedColor(firstInStock.color);
        setSelectedSize(firstInStock.size);
      }
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProduct();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const colors = useMemo(() => {
    if (!product) return [];
    const map = new Map<string, string>();
    for (const v of product.variants) {
      if (!map.has(v.color)) map.set(v.color, v.colorHex);
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [product]);

  const sizesForColor = useMemo(() => {
    if (!product) return [];
    return product.variants.filter((v) => v.color === selectedColor);
  }, [product, selectedColor]);

  const activeVariant: ProductVariant | undefined = useMemo(() => {
    if (!product) return undefined;
    return (
      product.variants.find(
        (v) => v.color === selectedColor && v.size === selectedSize,
      ) || sizesForColor[0]
    );
  }, [product, selectedColor, selectedSize, sizesForColor]);

  const availableStock = Math.max(
    0,
    (activeVariant?.inventory?.stockQuantity ?? 0) -
      (activeVariant?.inventory?.reservedQuantity ?? 0),
  );

  useEffect(() => {
    setQuantity((q) => Math.max(1, Math.min(q, availableStock || 1)));
  }, [availableStock]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      await apiClient.post(`/products/${product.id}/reviews`, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });
      setReviewTitle('');
      setReviewComment('');
      showToast('Review submitted');
      await loadProduct();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="aspect-[4/5] rounded-3xl bg-[#F7F7F7] animate-pulse" />
        <div className="space-y-4">
          <div className="h-8 w-2/3 bg-[#F7F7F7] rounded-xl animate-pulse" />
          <div className="h-6 w-1/3 bg-[#F7F7F7] rounded-xl animate-pulse" />
          <div className="h-32 w-full bg-[#F7F7F7] rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <h1 className="text-2xl font-bold">Product not found</h1>
        <Link
          href="/shop"
          className="inline-block px-6 py-3 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);
  const pricePaise = activeVariant?.priceOverridePaise ?? product.sellingPricePaise;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 space-y-16">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#777777]">
        <Link href="/" className="hover:text-[#151515]">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#151515]">Shop</Link>
        <span>/</span>
        {product.category && (
          <>
            <Link
              href={`/categories/${product.category.slug}`}
              className="hover:text-[#151515]"
            >
              {product.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-[#151515] font-semibold truncate">{product.name}</span>
      </nav>

      {/* Main Product Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left: Multi-Image Gallery & Zoom */}
        <div className="lg:col-span-7 space-y-4">
          <div
            onClick={() => {
              setZoomScale(1.6);
              setZoomOpen(true);
            }}
            className="relative aspect-[4/5] rounded-3xl bg-[#F7F7F7] overflow-hidden cursor-zoom-in group border border-[#EEEEEE]"
          >
            <img
              src={product.images[activeImage] || product.images[0]}
              alt={product.name}
              className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500"
            />
            {product.discountPercent > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-[#FF6B1A] text-white text-xs font-bold">
                SAVE {product.discountPercent}%
              </span>
            )}
            <button
              type="button"
              className="absolute bottom-4 right-4 px-3.5 py-2 rounded-full bg-white/90 text-[#151515] text-xs font-semibold flex items-center gap-1.5 shadow-md"
            >
              <ZoomIn className="w-3.5 h-3.5" /> Tap to Zoom
            </button>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
            {product.images.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveImage(i)}
                className={`aspect-square rounded-2xl bg-[#F7F7F7] overflow-hidden border-2 transition-all ${
                  activeImage === i
                    ? 'border-[#FF6B1A]'
                    : 'border-transparent hover:border-[#EEEEEE]'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-contain p-1.5" />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Buy Box */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 pb-5 border-b border-[#EEEEEE]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF6B1A]">
                {product.category?.name || product.gender} • SKU {activeVariant?.sku || product.sku}
              </span>
              <div className="flex items-center gap-1 text-xs font-semibold">
                <Star className="w-3.5 h-3.5 fill-[#FF6B1A] text-[#FF6B1A]" />
                <span>{product.ratingAvg.toFixed(1)}</span>
                <span className="text-[#777777]">({product.reviewCount})</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-[#151515] tracking-tight">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-2xl sm:text-3xl font-black text-[#151515]">
                {formatPaise(pricePaise)}
              </span>
              {product.originalPricePaise > pricePaise && (
                <span className="text-base text-[#777777] line-through">
                  {formatPaise(product.originalPricePaise)}
                </span>
              )}
              {product.discountPercent > 0 && (
                <span className="text-xs font-bold text-[#FF6B1A]">
                  ({product.discountPercent}% OFF)
                </span>
              )}
            </div>
            <p className="text-xs text-[#777777]">Inclusive of all taxes</p>
          </div>

          {/* Color Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-[#777777]">
                Colour: <span className="text-[#151515]">{selectedColor}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {colors.map((c) => {
                const active = selectedColor === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setSelectedColor(c.name);
                      const firstAvail = product.variants.find(
                        (v) => v.color === c.name && (v.inventory?.stockQuantity ?? 0) > 0,
                      );
                      if (firstAvail) setSelectedSize(firstAvail.size);
                    }}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-semibold transition-all ${
                      active
                        ? 'border-[#FF6B1A] bg-[#FFF7F2] text-[#151515]'
                        : 'border-[#EEEEEE] bg-white text-[#151515]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector + Size Guide */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#777777]">
                Select Size
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#FF6B1A] hover:underline"
              >
                <Ruler className="w-3.5 h-3.5" /> Size Guide
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {sizesForColor.map((v) => {
                const stock =
                  (v.inventory?.stockQuantity ?? 0) - (v.inventory?.reservedQuantity ?? 0);
                const out = stock <= 0;
                const active = selectedSize === v.size;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={out}
                    onClick={() => setSelectedSize(v.size)}
                    className={`py-3 rounded-2xl border text-xs font-bold transition-all ${
                      out
                        ? 'bg-[#F7F7F7] text-[#777777]/50 border-[#EEEEEE] line-through cursor-not-allowed'
                        : active
                          ? 'bg-[#151515] text-white border-[#151515]'
                          : 'bg-white text-[#151515] border-[#EEEEEE] hover:border-[#151515]'
                    }`}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-semibold">
              {availableStock <= 0 ? (
                <span className="text-red-600">Out of stock in this variant</span>
              ) : availableStock <= 5 ? (
                <span className="text-[#FF6B1A]">
                  Hurry — only {availableStock} left in stock
                </span>
              ) : (
                <span className="text-emerald-700 inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> In Stock ({availableStock} units available)
                </span>
              )}
            </p>
          </div>

          {/* Quantity + Add to Bag / Buy Now / Wishlist */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center bg-[#F7F7F7] rounded-full px-3 py-2 border border-[#EEEEEE]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 flex items-center justify-center text-[#151515]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(availableStock || 1, q + 1))
                  }
                  className="w-7 h-7 flex items-center justify-center text-[#151515]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!activeVariant || availableStock <= 0}
                onClick={() => activeVariant && addToCart(product, activeVariant, quantity)}
                className="flex-1 py-4 rounded-full bg-[#FF6B1A] hover:bg-[#E9570A] disabled:bg-[#EEEEEE] disabled:text-[#777777] text-white font-bold text-sm flex items-center justify-center gap-2 orange-glow transition-all active:scale-[0.99]"
              >
                <ShoppingBag className="w-4 h-4" />
                {availableStock > 0 ? 'Add to Bag' : 'Out of Stock'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className="w-13 h-13 rounded-full border border-[#EEEEEE] bg-[#F7F7F7] flex items-center justify-center shrink-0"
                aria-label="Wishlist"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWishlisted ? 'fill-[#FF6B1A] text-[#FF6B1A]' : 'text-[#151515]'
                  }`}
                />
              </button>
            </div>

            {availableStock > 0 && activeVariant && (
              <button
                type="button"
                onClick={async () => {
                  await addToCart(product, activeVariant, quantity);
                  router.push('/checkout');
                }}
                className="w-full py-3.5 rounded-full bg-[#151515] hover:bg-black text-white font-bold text-sm transition-colors"
              >
                Buy Now — Express Checkout
              </button>
            )}
          </div>

          {/* Description & Fabric Care */}
          <div className="p-5 rounded-3xl bg-[#F7F7F7] space-y-3 text-sm">
            <h3 className="font-bold text-[#151515]">Craft &amp; Fit Details</h3>
            <p className="text-[#777777] leading-relaxed">{product.description}</p>
            {product.fabricCare && (
              <p className="text-xs text-[#151515] font-medium pt-1 border-t border-[#EEEEEE]">
                {product.fabricCare}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-[#151515]">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#FF6B1A]" /> Free shipping above ₹1,999
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#FF6B1A]" /> 14-Day Easy Returns
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Reviews */}
      <section className="pt-8 border-t border-[#EEEEEE] grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-xl font-extrabold text-[#151515]">
            Customer Reviews ({product.reviewCount})
          </h2>
          {user ? (
            <form
              onSubmit={handleReviewSubmit}
              className="p-5 rounded-3xl bg-[#F7F7F7] space-y-3"
            >
              <p className="text-sm font-bold">Write a Review</p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating
                          ? 'fill-[#FF6B1A] text-[#FF6B1A]'
                          : 'text-[#777777]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (optional)"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
              />
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your thoughts on fabric weight, sizing & fit..."
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#EEEEEE] text-sm outline-none"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-6 py-2.5 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
              >
                {submittingReview ? 'Posting...' : 'Submit Review'}
              </button>
            </form>
          ) : (
            <div className="p-5 rounded-3xl bg-[#F7F7F7] text-sm text-[#777777]">
              <Link href="/login" className="text-[#FF6B1A] font-bold underline">
                Sign in
              </Link>{' '}
              to leave a verified streetwear review.
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-3">
          {(product.reviews || []).length === 0 ? (
            <p className="text-sm text-[#777777]">No reviews yet. Be the first!</p>
          ) : (
            product.reviews!.map((r) => (
              <div
                key={r.id}
                className="p-5 rounded-3xl border border-[#EEEEEE] bg-white space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#151515]">
                      {r.user.fullName}
                    </span>
                    {r.isVerifiedPurchase && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                        Verified Buyer
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[...Array(r.rating)].map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-3.5 h-3.5 fill-[#FF6B1A] text-[#FF6B1A]"
                      />
                    ))}
                  </div>
                </div>
                {r.title && <p className="text-sm font-semibold">{r.title}</p>}
                <p className="text-sm text-[#777777]">{r.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-8 border-t border-[#EEEEEE]">
          <h2 className="text-xl sm:text-2xl font-extrabold mb-5">
            Complete the Uniform
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Interactive Image Zoom Lightbox */}
      {zoomOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4">
          <div className="flex items-center justify-between w-full max-w-4xl mb-3 text-white">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomScale((s) => Math.max(1, s - 0.4))}
                className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold"
              >
                - Zoom
              </button>
              <button
                type="button"
                onClick={() => setZoomScale((s) => Math.min(3, s + 0.4))}
                className="px-3 py-1 rounded-full bg-[#FF6B1A] text-xs font-bold"
              >
                + Zoom
              </button>
            </div>
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="w-full max-w-3xl h-[75vh] bg-[#F7F7F7] rounded-3xl overflow-auto flex items-center justify-center">
            <img
              src={product.images[activeImage] || product.images[0]}
              alt={product.name}
              style={{ transform: `scale(${zoomScale})` }}
              className="max-h-full object-contain transition-transform duration-200"
            />
          </div>
        </div>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-[#151515]">
                UNRULED Size Guide
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F7F7F7] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {product.sizeGuideJson ? (
              <>
                <p className="text-xs text-[#777777]">{product.sizeGuideJson.note}</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F7F7F7]">
                        {product.sizeGuideJson.headers.map((h) => (
                          <th key={h} className="p-2.5 font-bold text-[#151515]">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {product.sizeGuideJson.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-t border-[#EEEEEE]">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="p-2.5 text-[#151515]">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <p className="text-sm text-[#777777]">
                Relaxed streetwear boxy fit. Take your usual size.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
