'use client';

import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/currency';
import { Category, Gender, Product } from '@/types/store';

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [newCat, setNewCat] = useState({
    name: '',
    gender: 'MEN' as Gender,
    description: '',
  });

  const [form, setForm] = useState({
    name: '',
    sku: '',
    description: '',
    fabricCare: '100% Combed Cotton',
    originalPriceRupees: '2499',
    sellingPriceRupees: '1799',
    categoryId: '',
    gender: 'MEN' as Gender,
    images: ['/images/products/oversized-tee-black-front.svg'],
    isNewArrival: true,
    isTrending: false,
    isBestSeller: false,
    isFeatured: false,
    variants: [
      { size: 'S', color: 'Jet Black', colorHex: '#151515', stockQuantity: 15 },
      { size: 'M', color: 'Jet Black', colorHex: '#151515', stockQuantity: 20 },
      { size: 'L', color: 'Jet Black', colorHex: '#151515', stockQuantity: 12 },
    ],
  });

  const loadData = async () => {
    const [prodRes, catRes] = await Promise.all([
      apiClient.get<{ items: Product[] }>(
        `/admin/products?search=${encodeURIComponent(search)}&limit=100`,
        'admin',
      ),
      apiClient.get<Category[]>('/admin/categories', 'admin'),
    ]);
    setProducts(prodRes.items || []);
    setCategories(catRes || []);
    if (!form.categoryId && catRes?.[0]) {
      setForm((f) => ({ ...f, categoryId: catRes[0].id }));
    }
  };

  useEffect(() => {
    loadData().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await apiClient.post<{ url: string }>(
        '/admin/storage/upload',
        fd,
        'admin',
      );
      setForm((f) => ({ ...f, images: [...f.images, res.url] }));
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({
      name: '',
      sku: `UNR-${Date.now().toString().slice(-4)}`,
      description: '',
      fabricCare: '100% Heavyweight Cotton',
      originalPriceRupees: '2499',
      sellingPriceRupees: '1799',
      categoryId: categories[0]?.id || '',
      gender: 'MEN',
      images: ['/images/products/oversized-tee-black-front.svg'],
      isNewArrival: true,
      isTrending: false,
      isBestSeller: false,
      isFeatured: false,
      variants: [
        { size: 'S', color: 'Jet Black', colorHex: '#151515', stockQuantity: 10 },
        { size: 'M', color: 'Jet Black', colorHex: '#151515', stockQuantity: 15 },
        { size: 'L', color: 'Jet Black', colorHex: '#151515', stockQuantity: 10 },
      ],
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      sku: p.sku,
      description: p.description,
      fabricCare: p.fabricCare || '',
      originalPriceRupees: String(Math.round(p.originalPricePaise / 100)),
      sellingPriceRupees: String(Math.round(p.sellingPricePaise / 100)),
      categoryId: p.categoryId,
      gender: p.gender,
      images: p.images,
      isNewArrival: p.isNewArrival,
      isTrending: p.isTrending,
      isBestSeller: p.isBestSeller,
      isFeatured: p.isFeatured,
      variants: p.variants.map((v) => ({
        size: v.size,
        color: v.color,
        colorHex: v.colorHex,
        stockQuantity: v.inventory?.stockQuantity ?? 0,
      })),
    });
    setModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      sku: form.sku,
      description: form.description,
      fabricCare: form.fabricCare,
      originalPricePaise: Math.round(Number(form.originalPriceRupees) * 100),
      sellingPricePaise: Math.round(Number(form.sellingPriceRupees) * 100),
      categoryId: form.categoryId,
      gender: form.gender,
      images: form.images.filter(Boolean),
      isNewArrival: form.isNewArrival,
      isTrending: form.isTrending,
      isBestSeller: form.isBestSeller,
      isFeatured: form.isFeatured,
      variants: form.variants,
    };

    try {
      if (editingId) {
        await apiClient.put(`/admin/products/${editingId}`, payload, 'admin');
        setStatusMsg('Product updated & storefront cache refreshed');
      } else {
        await apiClient.post('/admin/products', payload, 'admin');
        setStatusMsg('Product created & published live');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Save failed');
    }
  };

  const deleteProduct = async (id: string) => {
    await apiClient.delete(`/admin/products/${id}`, 'admin');
    setStatusMsg('Product deleted/archived');
    await loadData();
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/admin/categories', newCat, 'admin');
      setNewCat({ name: '', gender: 'MEN', description: '' });
      setCatModalOpen(false);
      setStatusMsg('New category added');
      await loadData();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Category error');
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#151515]">Products &amp; Categories</h1>
          <p className="text-xs text-[#777777]">
            Changes immediately sync to the live UNRULED customer storefront.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCatModalOpen(true)}
            className="px-4 py-2.5 rounded-full bg-white border border-[#EEEEEE] text-xs font-bold"
          >
            + Add Category
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="px-5 py-2.5 rounded-full bg-[#FF6B1A] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-[#FFF7F2] border border-[#FF6B1A]/30 text-xs font-semibold text-[#151515] flex justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg(null)}>Dismiss</button>
        </div>
      )}

      <div className="flex items-center bg-white rounded-full px-4 py-2.5 border border-[#EEEEEE] max-w-md">
        <Search className="w-4 h-4 text-[#777777] mr-2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search SKU or product name..."
          className="text-xs outline-none w-full"
        />
      </div>

      <div className="bg-white rounded-3xl border border-[#EEEEEE] card-shadow overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#EEEEEE] text-[#777777]">
              <th className="p-4 font-bold">Product</th>
              <th className="p-4 font-bold">Category</th>
              <th className="p-4 font-bold">Price</th>
              <th className="p-4 font-bold">Total Stock</th>
              <th className="p-4 font-bold">Tags</th>
              <th className="p-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const totalStock = (p.variants || []).reduce(
                (s, v) => s + (v.inventory?.stockQuantity ?? 0),
                0,
              );
              return (
                <tr key={p.id} className="border-b border-[#EEEEEE]/70 last:border-none">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className="w-11 h-12 rounded-xl bg-[#F7F7F7] object-contain p-1"
                      />
                      <div>
                        <p className="font-bold text-[#151515]">{p.name}</p>
                        <p className="text-[11px] text-[#777777]">{p.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    {p.gender} • {p.category?.name}
                  </td>
                  <td className="p-4 font-bold">{formatPaise(p.sellingPricePaise)}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-full bg-[#F7F7F7] font-bold">
                      {totalStock} units
                    </span>
                  </td>
                  <td className="p-4 space-x-1">
                    {p.isNewArrival && (
                      <span className="px-2 py-0.5 rounded bg-[#151515] text-white text-[10px]">
                        NEW
                      </span>
                    )}
                    {p.isBestSeller && (
                      <span className="px-2 py-0.5 rounded bg-[#FF6B1A] text-white text-[10px]">
                        BEST
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-2 rounded-full bg-[#F7F7F7] hover:bg-[#EEEEEE]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(p.id)}
                      className="p-2 rounded-full bg-[#F7F7F7] hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={saveProduct}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#EEEEEE]">
              <h2 className="text-lg font-black">
                {editingId ? 'Edit Product' : 'Create New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                required
                placeholder="Product Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F7] outline-none"
              />
              <input
                required
                disabled={Boolean(editingId)}
                placeholder="SKU *"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F7] outline-none"
              />
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F7] outline-none"
              >
                <option value="MEN">MEN</option>
                <option value="WOMEN">WOMEN</option>
                <option value="ACCESSORIES">ACCESSORIES</option>
                <option value="UNISEX">UNISEX</option>
              </select>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F7] outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.gender} • {c.name}
                  </option>
                ))}
              </select>
              <input
                required
                type="number"
                placeholder="Original Price (INR ₹)"
                value={form.originalPriceRupees}
                onChange={(e) => setForm({ ...form, originalPriceRupees: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F7] outline-none"
              />
              <input
                required
                type="number"
                placeholder="Selling Price (INR ₹)"
                value={form.sellingPriceRupees}
                onChange={(e) => setForm({ ...form, sellingPriceRupees: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-[#F7F7F7] outline-none"
              />
            </div>

            <textarea
              required
              rows={3}
              placeholder="Product Description *"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F7F7] text-xs outline-none"
            />

            {/* Flags */}
            <div className="flex flex-wrap gap-4 text-xs font-semibold">
              {[
                { key: 'isNewArrival', label: 'New Arrival' },
                { key: 'isTrending', label: 'Trending' },
                { key: 'isBestSeller', label: 'Best Seller' },
                { key: 'isFeatured', label: 'Featured' },
              ].map((flag) => (
                <label key={flag.key} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(form as any)[flag.key]}
                    onChange={(e) =>
                      setForm({ ...form, [flag.key]: e.target.checked })
                    }
                    className="accent-[#FF6B1A]"
                  />
                  {flag.label}
                </label>
              ))}
            </div>

            {/* Multiple Images */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">Product Images</span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#151515] text-white text-[11px] font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {form.images.map((img, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={img}
                    onChange={(e) => {
                      const next = [...form.images];
                      next[i] = e.target.value;
                      setForm({ ...form, images: next });
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-[#F7F7F7] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        images: form.images.filter((_, idx) => idx !== i),
                      })
                    }
                    className="px-3 text-red-600 text-xs"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Size & Colour Stock Matrix */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">Size &amp; Colour Stock Matrix</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      variants: [
                        ...form.variants,
                        { size: 'XL', color: 'Jet Black', colorHex: '#151515', stockQuantity: 10 },
                      ],
                    })
                  }
                  className="text-xs font-bold text-[#FF6B1A]"
                >
                  + Add Variant
                </button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {form.variants.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2 text-xs">
                    <input
                      value={v.size}
                      placeholder="Size"
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].size = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                      className="px-2.5 py-2 rounded-xl bg-[#F7F7F7]"
                    />
                    <input
                      value={v.color}
                      placeholder="Colour"
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].color = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                      className="px-2.5 py-2 rounded-xl bg-[#F7F7F7]"
                    />
                    <input
                      value={v.colorHex}
                      placeholder="#Hex"
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].colorHex = e.target.value;
                        setForm({ ...form, variants: next });
                      }}
                      className="px-2.5 py-2 rounded-xl bg-[#F7F7F7]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={v.stockQuantity}
                      onChange={(e) => {
                        const next = [...form.variants];
                        next[idx].stockQuantity = Number(e.target.value);
                        setForm({ ...form, variants: next });
                      }}
                      className="px-2.5 py-2 rounded-xl bg-[#F7F7F7]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-[#FF6B1A] text-white text-sm font-bold"
            >
              {editingId ? 'Save Changes' : 'Publish Product'}
            </button>
          </form>
        </div>
      )}

      {/* Add Category Modal */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={createCategory}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">Add New Category</h2>
              <button type="button" onClick={() => setCatModalOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              required
              placeholder="Category Name (e.g. Varsity Jackets)"
              value={newCat.name}
              onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#F7F7F7] text-sm"
            />
            <select
              value={newCat.gender}
              onChange={(e) => setNewCat({ ...newCat, gender: e.target.value as Gender })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#F7F7F7] text-sm"
            >
              <option value="MEN">MEN</option>
              <option value="WOMEN">WOMEN</option>
              <option value="ACCESSORIES">ACCESSORIES</option>
            </select>
            <input
              placeholder="Short description"
              value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[#F7F7F7] text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-[#FF6B1A] text-white text-xs font-bold"
            >
              Create Category
            </button>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
