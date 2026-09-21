"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  Loader2,
  Package,
  Boxes,
  AlertTriangle,
  Power,
  ImageOff,
} from "lucide-react";
import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { useLang } from "../../lib/lang";

interface ProductSizeStock {
  id: string;
  name: string;
  quantity: number;
  stock: number;
  price: number;
  sort_order: number;
}

interface ProductStock {
  id: string;
  product_number: number;
  name: string;
  price: number;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  category_name: string | null;
  created_at: string;
  sizes: ProductSizeStock[];
}

export default function StockPage() {
  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Manajemen Stok",
      pageTitle: "Manajemen Stok",
      pageSubtitle:
        "Kelola stok produk toko. Produk baru yang diunggah di halaman Product otomatis muncul di sini.",
      totalProducts: "Total Produk",
      totalStock: "Total Stok",
      needsAttention: "Perlu Perhatian",
      inactiveProducts: "Produk Nonaktif",
      productStockTitle: "Stok Produk",
      productsFound: (n: number) => `${n} produk ditemukan`,
      searchPlaceholder: "Cari nama produk atau kategori...",
      loadingStock: "Memuat data stok dari database...",
      noProductsFound: "Produk tidak ditemukan",
      tryDifferentSearch: "Coba gunakan kata pencarian yang berbeda.",
      activeBadge: "Aktif",
      inactiveBadge: "Nonaktif",
      productIdLabel: (id: string) => `Product ID: ${id}`,
      stocksOut: "Habis",
      stockLow: "Menipis",
      stockAvailable: "Tersedia",
      currentStock: "Stok Saat Ini",
      unit: "unit",
      amountLabel: "Stok per Ukuran",
      sizeOut: "Habis",
      saveStock: "Simpan",
      saving: "Menyimpan...",
      addStock: "Tambah Stok",
      deactivate: "Nonaktifkan",
      activate: "Aktifkan",
      invalidStockAmount: "Masukkan jumlah stok yang valid.",
      addAmountPlaceholder: "Jumlah",
      apiNotJson: "Response API stock bukan JSON.",
      errorLoadStock: "Gagal mengambil data stok.",
      errorAddStock: "Gagal menambah stok.",
      errorToggleProduct: "Gagal mengubah status produk.",
    },
    en: {
      navbarTitle: "Stock Management",
      pageTitle: "Stock Management",
      pageSubtitle:
        "Manage your store's product stock. New products uploaded in the Product page automatically appear here.",
      totalProducts: "Total Products",
      totalStock: "Total Stock",
      needsAttention: "Needs Attention",
      inactiveProducts: "Inactive Products",
      productStockTitle: "Product Stock",
      productsFound: (n: number) => `${n} products found`,
      searchPlaceholder: "Search product name or category...",
      loadingStock: "Loading stock data from database...",
      noProductsFound: "No products found",
      tryDifferentSearch: "Try a different search keyword.",
      activeBadge: "Active",
      inactiveBadge: "Inactive",
      productIdLabel: (id: string) => `Product ID: ${id}`,
      stocksOut: "Out of Stock",
      stockLow: "Low",
      stockAvailable: "Available",
      currentStock: "Current Stock",
      unit: "units",
      amountLabel: "Stock per Size",
      sizeOut: "Out of Stock",
      saveStock: "Save",
      saving: "Saving...",
      addStock: "Add Stock",
      deactivate: "Deactivate",
      activate: "Activate",
      invalidStockAmount: "Please enter a valid stock amount.",
      addAmountPlaceholder: "Amount",
      apiNotJson: "Stock API response is not JSON.",
      errorLoadStock: "Failed to load stock data.",
      errorAddStock: "Failed to add stock.",
      errorToggleProduct: "Failed to update product status.",
    },
  };

  const t = dict[lang];

  const [activeMenu, setActiveMenu] = useState("stock");

  const [products, setProducts] = useState<ProductStock[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [adjustingSizeId, setAdjustingSizeId] = useState<string | null>(null);
  const [amountInputs, setAmountInputs] = useState<Record<string, string>>({});

  async function loadProducts() {
    setLoading(true);

    try {
      const res = await fetch("/api/stock", {
        cache: "no-store",
        credentials: "include",
      });

      const text = await res.text();

      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t.apiNotJson);
      }

      if (!res.ok) {
        throw new Error(json.error || t.errorLoadStock);
      }

      const data = Array.isArray(json.data) ? json.data : [];

      setProducts(
        data.map((product: any) => ({
          id: String(product.id),
          product_number: Number(product.product_number ?? 0),
          name: product.name,
          price: Number(product.price ?? 0),
          image_url: product.image_url ?? null,
          stock: Number(product.stock ?? 0),
          is_active: Boolean(product.is_active),
          category_name: product.category_name ?? null,
          created_at: product.created_at,
          sizes: Array.isArray(product.sizes)
            ? product.sizes.map((size: any) => ({
                id: String(size.id),
                name: size.name,
                quantity: Number(size.quantity ?? 0),
                stock: Number(size.stock ?? 0),
                price: Number(size.price ?? 0),
                sort_order: Number(size.sort_order ?? 0),
              }))
            : [],
        }))
      );
    } catch (error: any) {
      console.error("Gagal load stok:", error);
      alert(error.message || t.errorLoadStock);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const patchSizeStock = async (
    sizeId: string,
    productId: string,
    delta: number,
    clearInput = false
  ) => {
    if (adjustingSizeId) return;

    setAdjustingSizeId(sizeId);

    try {
      const res = await fetch(
        `/api/stock/sizes/${encodeURIComponent(sizeId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ stock_delta: delta }),
        }
      );

      const text = await res.text();

      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t.apiNotJson);
      }

      if (!res.ok) {
        throw new Error(json.error || json.message || t.errorAddStock);
      }

      // Optimis update stok UI tanpa fetch ulang penuh.
      setProducts((prev) =>
        prev.map((product) => {
          if (product.id !== productId) {
            return product;
          }

          const sizes = product.sizes.map((size) => {
            if (size.id !== sizeId) {
              return size;
            }
            return {
              ...size,
              stock: Math.max(0, size.stock + delta),
            };
          });

          const totalStock = sizes.reduce((sum, s) => sum + s.stock, 0);

          return {
            ...product,
            sizes,
            stock: totalStock,
          };
        })
      );

      if (clearInput) {
        setAmountInputs((prev) => {
          const next = { ...prev };
          delete next[sizeId];
          return next;
        });
      }
    } catch (error: any) {
      console.error("Gagal perbarui stok size:", error);
      alert(error.message || t.errorAddStock);
      await loadProducts();
    } finally {
      setAdjustingSizeId(null);
    }
  };

  const handleAdjustSizeStock = (
    sizeId: string,
    productId: string,
    delta: number
  ) => {
    patchSizeStock(sizeId, productId, delta);
  };

  const handleAddTypedStock = (
    sizeId: string,
    productId: string,
    amountText: string
  ) => {
    const amount = Number(amountText);

    if (!Number.isInteger(amount) || amount <= 0) {
      alert(t.invalidStockAmount);
      return;
    }

    patchSizeStock(sizeId, productId, amount, true);
  };

  const handleToggle = async (product: ProductStock) => {
    if (togglingId) return;

    const nextActive = !product.is_active;

    setTogglingId(product.id);

    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id ? { ...p, is_active: nextActive } : p
      )
    );

    try {
      const res = await fetch(
        `/api/stock/${encodeURIComponent(product.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ is_active: nextActive }),
        }
      );

      const text = await res.text();

      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t.apiNotJson);
      }

      if (!res.ok) {
        throw new Error(
          json.error || t.errorToggleProduct
        );
      }
    } catch (error: any) {
      console.error("Gagal toggle produk:", error);
      alert(error.message || t.errorToggleProduct);
      await loadProducts();
    } finally {
      setTogglingId(null);
    }
  };

  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return products;

    return products.filter((product) => {
      return (
        product.name.toLowerCase().includes(query) ||
        (product.category_name ?? "").toLowerCase().includes(query)
      );
    });
  }, [products, search]);

  const getStockStatus = (stock: number) => {
    if (stock === 0) {
      return {
        label: t.stocksOut,
        className: "bg-[#F0C4C4]/60 text-[#7A1D1D]",
      };
    }

    if (stock <= 5) {
      return {
        label: t.stockLow,
        className: "bg-[#E4C89A]/60 text-[#694713]",
      };
    }

    return {
      label: t.stockAvailable,
      className: "bg-[#B4D8C2]/60 text-[#1F5434]",
    };
  };

  const totalProducts = products.length;

  const totalStock = products.reduce(
    (total, product) => total + product.stock,
    0
  );

  const lowStockCount = products.filter(
    (product) => product.stock <= 5
  ).length;

  const inactiveCount = products.filter(
    (product) => !product.is_active
  ).length;

  const formatIDR = (value: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(value || 0);

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      {/* SIDEBAR */}
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      {/* RIGHT SIDE */}
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        {/* NAVBAR */}
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        {/* CONTENT */}
        <motion.main
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto"
        >
          {/* HEADER */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <h2 className="font-cormorant-garamond text-4xl font-normal text-[#5A121D] mb-1">
                {t.pageTitle}
              </h2>

              <p className="text-xs text-[#2a2a2a]">
                {t.pageSubtitle}
              </p>
            </div>
          </div>

          {/* SUMMARY CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4"
            >
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D] flex-shrink-0">
                <Package size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.totalProducts}
                </p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : totalProducts}
                </h3>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.15 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4"
            >
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D] flex-shrink-0">
                <Boxes size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.totalStock}
                </p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : totalStock}
                </h3>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4"
            >
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#B45309] flex-shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.needsAttention}
                </p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : lowStockCount}
                </h3>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.25 }}
              className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4"
            >
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D] flex-shrink-0">
                <Power size={20} />
              </div>
              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.inactiveProducts}
                </p>
                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : inactiveCount}
                </h3>
              </div>
            </motion.div>
          </div>

          {/* SEARCH */}
          <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center mb-6">
            <div>
              <h3 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                {t.productStockTitle}
              </h3>

              <p className="text-[10px] text-[#2a2a2a] mt-1">
                {t.productsFound(filteredProducts.length)}
              </p>
            </div>

            <div className="relative w-full sm:w-80">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#2a2a2a]/60">
                <Search size={14} />
              </span>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-4 py-2.5 text-xs bg-[#F5EFE0]/50 border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/50 transition"
              />
            </div>
          </div>

          {/* PRODUCT LIST */}
          <div>
            {loading && (
              <div className="py-12 text-center text-xs text-[#2a2a2a]">
                {t.loadingStock}
              </div>
            )}

            {!loading && filteredProducts.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-12 text-center"
              >
                <div className="w-12 h-12 mx-auto rounded-xl bg-[#D8B4B4]/40 flex items-center justify-center mb-3">
                  <Search size={20} className="text-[#5A121D]" />
                </div>

                <p className="text-sm font-semibold text-[#5A121D]">
                  {t.noProductsFound}
                </p>

                <p className="text-[11px] text-[#2a2a2a] mt-1">
                  {t.tryDifferentSearch}
                </p>
              </motion.div>
            )}

            {!loading && filteredProducts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProducts.map((product, index) => {
                  const stockStatus = getStockStatus(product.stock);

                  return (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: Math.min(index * 0.03, 0.3),
                      }}
                      className={`bg-[#F5EFE0]/60 border rounded-2xl overflow-hidden shadow-sm ${
                        product.is_active
                          ? "border-[#E8E2D5]"
                          : "border-[#E8E2D5]/50 opacity-75"
                      }`}
                    >
                      {/* IMAGE */}
                      <div className="relative h-44 bg-[#EAE1D0]/60 overflow-hidden">
                        {product.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageOff
                              size={24}
                              className="text-[#2a2a2a]/50"
                            />
                          </div>
                        )}

                        <span
                          className={`absolute top-3 right-3 inline-block px-3 py-1 rounded-full text-[9px] tracking-wider font-medium ${
                            product.is_active
                              ? "bg-[#B4D8C2]/80 text-[#1F5434]"
                              : "bg-[#C9C0B7]/80 text-[#2a2a2a]"
                          }`}
                        >
                          {product.is_active
                            ? t.activeBadge
                            : t.inactiveBadge}
                        </span>
                      </div>

                      {/* BODY */}
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[10px] text-[#8C8176]">
                              {t.productIdLabel(
                                String(product.product_number || 0).padStart(
                                  2,
                                  "0"
                                )
                              )}
                            </p>

                            <h4 className="text-sm font-semibold text-[#5A121D] truncate">
                              {product.name}
                            </h4>
                          </div>

                          {product.category_name ? (
                            <span className="flex-shrink-0 text-[9px] px-2.5 py-1 rounded-full bg-[#D8B4B4]/30 text-[#5A121D] font-medium">
                              {product.category_name}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center justify-between mt-3">
                          <p className="text-sm font-semibold text-[#5A121D]">
                            {formatIDR(product.price)}
                          </p>

                          <span
                            className={`inline-block px-3 py-1 rounded-full text-[9px] tracking-wider font-medium ${stockStatus.className}`}
                          >
                            {stockStatus.label}
                          </span>
                        </div>

                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#E8E2D5]">
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a]">
                              {t.currentStock}
                            </p>

                            <p className="font-poppins text-lg font-semibold text-[#5A121D] leading-none mt-1">
                              {product.stock}
                            </p>
                          </div>

                          <span className="text-[10px] text-[#2a2a2a]">
                            {t.unit}
                          </span>
                        </div>

                        {/* STOK PER SIZE */}
                        <div className="mt-4">
                          <p className="text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-2">
                            {t.amountLabel}
                          </p>

                          {product.sizes.length === 0 ? (
                            <p className="text-[10px] text-[#2a2a2a]/60 italic">
                              {t.sizeOut}
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {product.sizes.map((size) => {
                                const isAdjusting =
                                  adjustingSizeId === size.id;

                                return (
                                  <div
                                    key={size.id}
                                    className="bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <div className="min-w-0">
                                        <p className="text-xs font-medium text-[#5A121D] truncate">
                                          {size.name}
                                        </p>
                                        <p className="text-[9px] text-[#2a2a2a]">
                                          {formatIDR(size.price)} ·{" "}
                                          {size.quantity}{" "}
                                          {t.unit.toLowerCase()}
                                        </p>
                                      </div>

                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAdjustSizeStock(
                                              size.id,
                                              product.id,
                                              -1
                                            )
                                          }
                                          disabled={
                                            isAdjusting || size.stock <= 0
                                          }
                                          className="w-7 h-7 rounded-lg border border-[#D88484] text-[#7A1D1D] text-sm font-semibold flex items-center justify-center hover:bg-[#F0C4C4]/30 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                          aria-label="Kurangi stok"
                                        >
                                          −
                                        </button>

                                        <span
                                          className={`inline-block min-w-10 text-center px-2 py-1 rounded-lg text-[10px] font-medium ${
                                            size.stock === 0
                                              ? "bg-[#F0C4C4]/60 text-[#7A1D1D]"
                                              : size.stock <= 5
                                                ? "bg-[#E4C89A]/60 text-[#694713]"
                                                : "bg-[#B4D8C2]/60 text-[#1F5434]"
                                          }`}
                                        >
                                          {size.stock}
                                        </span>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAdjustSizeStock(
                                              size.id,
                                              product.id,
                                              1
                                            )
                                          }
                                          disabled={isAdjusting}
                                          className="w-7 h-7 rounded-lg bg-[#5A121D] text-[#FFFBEF] text-sm font-semibold flex items-center justify-center hover:bg-[#3d0b13] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                          aria-label="Tambah stok"
                                        >
                                          +
                                        </button>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 mt-2">
                                      <input
                                        type="number"
                                        min={1}
                                        value={
                                          amountInputs[size.id] ?? ""
                                        }
                                        onChange={(e) =>
                                          setAmountInputs((prev) => ({
                                            ...prev,
                                            [size.id]: e.target.value,
                                          }))
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            handleAddTypedStock(
                                              size.id,
                                              product.id,
                                              amountInputs[size.id] ?? ""
                                            );
                                          }
                                        }}
                                        placeholder={t.addAmountPlaceholder}
                                        className="w-full min-w-0 flex-1 px-2.5 py-1.5 text-[11px] bg-white border border-[#E8E2D5] rounded-lg focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/40"
                                      />

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleAddTypedStock(
                                            size.id,
                                            product.id,
                                            amountInputs[size.id] ?? ""
                                          )
                                        }
                                        disabled={
                                          isAdjusting
                                        }
                                        className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-[#5A121D] text-[#FFFBEF] text-[11px] font-medium hover:bg-[#3d0b13] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                      >
                                        {isAdjusting
                                          ? t.saving
                                          : t.addStock}
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* TOGGLE STATUS */}
                        <button
                          type="button"
                          onClick={() => handleToggle(product)}
                          disabled={togglingId === product.id}
                          className={`mt-3 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-[11px] font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            product.is_active
                              ? "border-[#5A121D]/30 text-[#5A121D] hover:bg-[#D8B4B4]/30"
                              : "border-[#B4D8C2] bg-[#B4D8C2]/30 text-[#1F5434] hover:bg-[#B4D8C2]/50"
                          }`}
                        >
                          {togglingId === product.id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Power size={14} />
                          )}
                          {product.is_active ? t.deactivate : t.activate}
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.main>
      </div>
    </div>
  );
}