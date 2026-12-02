"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  AlertTriangle,
  AlertCircle,
  Package,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit3,
  Trash2,
  Search,
  ArrowUpDown,
  Loader2,
  Power,
} from "lucide-react";

import Sidebar from "./components/sidebar";
import Navbar from "./components/navbar";
import { useRouter } from "next/navigation";
import { useLang } from "../lib/lang";
import {
  getReadyFormConfig,
  saveReadyFormConfig,
} from "../lib/ready-form";

interface Product {
  id: string;
  product_number: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  category_id: string | null;
  categories: {
    name: string;
  } | null;
}

const PAGE_SIZE = 10;

const SORT_KEYS = [
  "created_at:desc",
  "name:asc",
  "name:desc",
  "price:asc",
  "price:desc",
  "stock:asc",
  "stock:desc",
];

export default function AdminDashboard() {
  const router = useRouter();

  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Inventori",
      pageTitle: "Manajemen Inventori",
      pageSubtitle:
        "Pantau dan kelola koleksi bunga serta tingkat stok Anda.",
      searchPlaceholder: "Cari produk...",
      addNewProduct: "Tambah Produk Baru",
      totalProducts: "Total Produk",
      lowStock: "Stok Menipis",
      outOfStock: "Stok Habis",
      totalStock: "Total Stok",
      thProduct: "Produk",
      thPrice: "Harga",
      thStockLevel: "Tingkat Stok",
      thActions: "Aksi",
      loadingProducts: "Memuat produk...",
      emptyProducts:
        'Belum ada produk. Klik "Add New Product" untuk menambah.',
      productIdLabel: (id: string) => `Product ID: ${id}`,
      sortLabels: {
        "created_at:desc": "Terbaru",
        "name:asc": "Nama (A-Z)",
        "name:desc": "Nama (Z-A)",
        "price:asc": "Harga Terendah",
        "price:desc": "Harga Tertinggi",
        "stock:asc": "Stok Sedikit",
        "stock:desc": "Stok Terbanyak",
      } as Record<string, string>,
      titleViewDetails: "Lihat Detail",
      titleEditProduct: "Edit Produk",
      titleDeleteProduct: "Hapus Produk",
      showing: (from: number, to: number, total: number) =>
        `Menampilkan ${from} sampai ${to} dari ${total} produk`,
      outOfStockBadge: "Stok Habis",
      lowStockBadge: (stock: number) => `${stock} stok (Menipis)`,
      inStockBadge: (stock: number) => `${stock} stok`,
      deleteTitle: (name: string) => `Hapus "${name}"?`,
      deleteBody:
        "Tindakan ini tidak bisa dibatalkan. Produk akan dihapus permanen dari database.",
      cancel: "Batal",
      deleting: "Menghapus...",
      delete: "Hapus",
      errorNotJsonProducts: "Response API products bukan JSON.",
      errorLoadProducts: "Gagal mengambil data produk.",
      errorNotJsonDelete: "Response delete bukan JSON.",
      errorDeleteProducts: "Gagal menghapus produk.",
      thId: "ID",
      thStock: "Jumlah Stok",
      amountLabel: "Stok Tangkai",
      saveStockLabel: "Simpan Stok",
      addAmountPlaceholder: "Jumlah tangkai",
      stemsUnit: "tangkai",
      decreaseStock: "Kurangi stok",
      increaseStock: "Tambah stok",
      outOfStockShort: "Habis",
      saving: "Menyimpan...",
      activateLabel: "Aktifkan",
      deactivateLabel: "Nonaktifkan",
      cardPriceLabel: "Harga Kartu",
      cardPriceSave: "Simpan",
      invalidCardPrice: "Masukkan harga kartu yang valid.",
      errorCardPrice: "Gagal menyimpan harga kartu.",
      stockNotLoaded: "Muat data stok untuk mengelola stok per ukuran.",
      expandStock: "Kelola stok per ukuran",
      collapseStock: "Tutup kelola stok",
      invalidStockAmount: "Masukkan jumlah stok yang valid.",
      apiNotJsonStock: "Response API stock bukan JSON.",
      errorLoadStock: "Gagal mengambil data stok.",
      errorAddStock: "Gagal menambah stok.",
      errorToggleProduct: "Gagal mengubah status produk.",
    },
    en: {
      navbarTitle: "Inventory",
      pageTitle: "Inventory Management",
      pageSubtitle:
        "Monitor and manage your floral collections and stock levels.",
      searchPlaceholder: "Search product...",
      addNewProduct: "Add New Product",
      totalProducts: "Total Products",
      lowStock: "Low Stock",
      outOfStock: "Out of Stock",
      totalStock: "Total Stock",
      thProduct: "Product",
      thPrice: "Price",
      thStockLevel: "Stock Level",
      thActions: "Actions",
      loadingProducts: "Loading products...",
      emptyProducts:
        'No products yet. Click "Add New Product" to add one.',
      productIdLabel: (id: string) => `Product ID: ${id}`,
      sortLabels: {
        "created_at:desc": "Newest",
        "name:asc": "Name (A-Z)",
        "name:desc": "Name (Z-A)",
        "price:asc": "Lowest Price",
        "price:desc": "Highest Price",
        "stock:asc": "Low Stock First",
        "stock:desc": "Most Stock",
      } as Record<string, string>,
      titleViewDetails: "View Details",
      titleEditProduct: "Edit Product",
      titleDeleteProduct: "Delete Product",
      showing: (from: number, to: number, total: number) =>
        `Showing ${from} to ${to} of ${total} products`,
      outOfStockBadge: "Out of stock",
      lowStockBadge: (stock: number) => `${stock} in stock (Low)`,
      inStockBadge: (stock: number) => `${stock} in stock`,
      deleteTitle: (name: string) => `Delete "${name}"?`,
      deleteBody:
        "This action cannot be undone. The product will be permanently removed from the database.",
      cancel: "Cancel",
      deleting: "Deleting...",
      delete: "Delete",
      errorNotJsonProducts: "Products API response is not JSON.",
      errorLoadProducts: "Failed to load products.",
      errorNotJsonDelete: "Delete response is not JSON.",
      errorDeleteProducts: "Failed to delete product.",
      thId: "ID",
      thStock: "Stock Count",
      amountLabel: "Stem Stock",
      saveStockLabel: "Save Stock",
      addAmountPlaceholder: "Number of stems",
      stemsUnit: "stems",
      decreaseStock: "Decrease stock",
      increaseStock: "Increase stock",
      outOfStockShort: "Out",
      saving: "Saving...",
      activateLabel: "Activate",
      deactivateLabel: "Deactivate",
      cardPriceLabel: "Card Price",
      cardPriceSave: "Save",
      invalidCardPrice: "Please enter a valid card price.",
      errorCardPrice: "Failed to save the card price.",
      stockNotLoaded: "Load stock data to manage stock per size.",
      expandStock: "Manage stock per size",
      collapseStock: "Close stock manager",
      invalidStockAmount: "Please enter a valid stock amount.",
      apiNotJsonStock: "Stock API response is not JSON.",
      errorLoadStock: "Failed to load stock data.",
      errorAddStock: "Failed to add stock.",
      errorToggleProduct: "Failed to update product status.",
    },
  };

  const t = dict[lang];

  const LOW_STOCK_THRESHOLD = 30;

  const [activeMenu, setActiveMenu] = useState("inventory");

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("created_at:desc");
  const [page, setPage] = useState(1);

  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const [deleting, setDeleting] = useState(false);

  // Stok per produk + per size (dari /api/stock), dipakai untuk
  // editor stok inline di dalam tabel inventori.
  const [stockInputs, setStockInputs] = useState<Record<string, string>>({});

  const [savingStockId, setSavingStockId] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Pengaturan harga kartu (Ready Form) yang dikelola dari halaman ini.
  const [cardPrice, setCardPrice] = useState("");

  const [cardSaving, setCardSaving] = useState(false);

  // =========================================================
  // FETCH PRODUCTS (server-side search & sort)
  // =========================================================

  async function fetchProducts() {
    setLoading(true);

    try {
      const params = new URLSearchParams();
      params.set("sort", sort);
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/products?${params.toString()}`, {
        cache: "no-store",
      });

      const text = await res.text();

      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t.errorNotJsonProducts);
      }

      if (!res.ok) {
        throw new Error(json.error || t.errorLoadProducts);
      }

      setProducts(Array.isArray(json.data) ? json.data : []);
    } catch (error: any) {
      console.error("Gagal ambil products:", error);

      alert(error.message || t.errorLoadProducts);
    } finally {
      setLoading(false);
    }
  }

  // =========================================================
  // INITIAL LOAD
  // =========================================================

  useEffect(() => {
    fetchProducts();
  }, [sort]);

  // =========================================================
  // SEARCH (server-side, debounced 300ms)
  // =========================================================

  useEffect(() => {
    if (loading) return;

    const timer = window.setTimeout(() => {
      setPage(1);
      fetchProducts();
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search]);

  // =========================================================
  // STATISTICS
  // =========================================================

  const totalProducts = products.length;

  const lowStockCount = products.filter(
    (product) => product.stock > 0 && product.stock < LOW_STOCK_THRESHOLD,
  ).length;

  const outOfStockCount = products.filter(
    (product) => product.stock === 0,
  ).length;

  const totalStockCount = products.reduce(
    (total, product) => total + Number(product.stock || 0),
    0,
  );

  // =========================================================
  // PAGINATION (server sudah memfilter & mengurutkan)
  // =========================================================

  const totalPages = Math.max(
    1,
    Math.ceil(products.length / PAGE_SIZE),
  );

  const pagedProducts = products.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  // =========================================================
  // ADD PRODUCT
  // =========================================================

  function handleOpenAdd() {
    router.push("/admin/product/create");
  }

  // =========================================================
  // EDIT PRODUCT
  // =========================================================

  function handleOpenEdit(product: Product) {
    /*
     * IMPORTANT:
     * Edit diarahkan ke halaman edit menggunakan ID produk.
     *
     * Halaman edit akan mengambil data produk dari:
     *
     * GET /api/products/[id]
     *
     * dan ketika disimpan:
     *
     * PUT /api/products/[id]
     */

    router.push(`/admin/product/edit/${encodeURIComponent(product.id)}`);
  }

  // =========================================================
  // DELETE PRODUCT
  // =========================================================

  async function handleConfirmDelete() {
    if (!deletingProduct) return;

    setDeleting(true);

    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(deletingProduct.id)}`,
        {
          method: "DELETE",
        },
      );

      const text = await res.text();

      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t.errorNotJsonDelete);
      }

      if (!res.ok) {
        throw new Error(json.error || t.errorDeleteProducts);
      }

      setDeletingProduct(null);

      await fetchProducts();

      // Kalau halaman terakhir menjadi kosong,
      // mundurkan halaman.
      setPage((currentPage) => {
        const newTotalPages = Math.max(
          1,
          Math.ceil(Math.max(0, products.length - 1) / PAGE_SIZE),
        );

        return Math.min(currentPage, newTotalPages);
      });
    } catch (error: any) {
      console.error("Gagal menghapus product:", error);

      alert(error.message || t.errorDeleteProducts);
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    let mounted = true;

    getReadyFormConfig()
      .then((cfg) => {
        if (mounted) {
          setCardPrice(
            String(Math.round(Number(cfg.cardPrice ?? 0)))
          );
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveStemStock = async (
    product: Product,
    value: string
  ) => {
    const stock = Number(value);

    if (!Number.isInteger(stock) || stock < 0) {
      alert(t.invalidStockAmount);
      return;
    }

    if (savingStockId) return;

    setSavingStockId(product.id);

    try {
      const res = await fetch(
        `/api/stock/${encodeURIComponent(product.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({ stock }),
        }
      );

      const text = await res.text();

      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t.apiNotJsonStock);
      }

      if (!res.ok) {
        throw new Error(json.error || json.message || t.errorAddStock);
      }

      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, stock } : p
        )
      );

      setStockInputs((prev) => {
        const next = { ...prev };
        delete next[product.id];
        return next;
      });
    } catch (error: any) {
      console.error("Gagal simpan stok tangkai:", error);

      alert(error.message || t.errorAddStock);
    } finally {
      setSavingStockId(null);
    }
  };

  const handleSaveCardPrice = async () => {
    if (cardSaving) return;

    const value = Number(cardPrice);

    if (!Number.isFinite(value) || value < 0) {
      alert(t.invalidCardPrice);
      return;
    }

    setCardSaving(true);

    try {
      const { error } = await saveReadyFormConfig({
        cardPrice: Math.round(value),
      });

      if (error) {
        alert(error);
      } else {
        setCardPrice(String(Math.round(value)));
      }
    } catch (error: any) {
      console.error("Gagal simpan harga kartu:", error);

      alert(error?.message || t.errorCardPrice);
    } finally {
      setCardSaving(false);
    }
  };

  const handleToggleStock = async (product: Product) => {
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
        throw new Error(t.apiNotJsonStock);
      }

      if (!res.ok) {
        throw new Error(json.error || t.errorToggleProduct);
      }
    } catch (error: any) {
      console.error("Gagal toggle produk:", error);

      alert(error.message || t.errorToggleProduct);
    } finally {
      setTogglingId(null);
    }
  };

  // =========================================================
  // STOCK BADGE
  // =========================================================

  function stockBadge(stock: number) {
    if (stock === 0) {
      return (
        <div className="flex items-center gap-2 text-[#991B1B]">
          <span className="w-2 h-2 rounded-full bg-rose-600" />

          <span className="font-semibold">{t.outOfStockBadge}</span>
        </div>
      );
    }

    if (stock < LOW_STOCK_THRESHOLD) {
      return (
        <div className="flex items-center gap-2 text-[#B45309]">
          <span className="w-2 h-2 rounded-full bg-amber-500" />

          <span className="font-medium">{t.lowStockBadge(stock)}</span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 text-[#5A121D]">
        <span className="w-2 h-2 rounded-full bg-emerald-600" />

        <span>{t.inStockBadge(stock)}</span>
      </div>
    );
  }

  // =========================================================
  // RUPIAH
  // =========================================================

  function formatRupiah(value: number) {
    return "Rp" + Number(value || 0).toLocaleString("id-ID");
  }

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="admin-products-page min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
      {/* SIDEBAR */}

      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        {/* NAVBAR */}

        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        {/* MAIN */}

        <motion.main
          initial={{
            opacity: 0,
            y: 15,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.4,
            ease: "easeOut",
          }}
          className="flex-1 px-6 md:px-8 pb-12 overflow-y-auto"
        >
          {/* STATISTICS */}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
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
            </div>

            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#B45309] flex-shrink-0">
                <AlertTriangle size={20} />
              </div>

              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.lowStock}
                </p>

                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : lowStockCount}
                </h3>
              </div>
            </div>

            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#991B1B] flex-shrink-0">
                <AlertCircle size={20} />
              </div>

              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.outOfStock}
                </p>

                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : outOfStockCount}
                </h3>
              </div>
            </div>

            <div className="bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-2xl p-5 shadow-sm flex items-center gap-4">
              <div className="p-3 bg-[#D8B4B4]/40 rounded-xl text-[#5A121D] flex-shrink-0">
                <Package size={20} />
              </div>

              <div>
                <p className="text-xs text-[#2a2a2a] font-medium mb-0.5">
                  {t.totalStock}
                </p>

                <h3 className="font-numeric text-2xl font-semibold text-[#5A121D] leading-none">
                  {loading ? "..." : totalStockCount}
                </h3>
              </div>
            </div>
          </div>

          {/* TOOLBAR: HARGA KARTU + SEARCH + SORT + ADD */}

          <div className="flex flex-wrap items-center gap-3 mb-5">
            {/* HARGA KARTU */}

            <div className="flex items-center gap-2 px-3 py-2 bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl">
              <span className="text-[10px] uppercase tracking-wide text-[#2a2a2a] font-semibold whitespace-nowrap">
                {t.cardPriceLabel}
              </span>

              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-[#2a2a2a]/60 text-[11px]">
                  Rp
                </span>

                <input
                  type="text"
                  inputMode="numeric"
                  value={cardPrice}
                  onChange={(e) => setCardPrice(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveCardPrice();
                  }}
                  placeholder="0"
                  className="w-24 pl-8 pr-2 py-1.5 text-xs bg-white border border-[#E8E2D5] rounded-lg focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/40"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveCardPrice}
                disabled={cardSaving}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5A121D] text-[#FFFBEF] text-[11px] font-medium hover:bg-[#3d0b13] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {cardSaving && (
                  <Loader2 size={12} className="animate-spin" />
                )}

                {t.cardPriceSave}
              </button>
            </div>

            <div className="w-px h-8 bg-[#E8E2D5] hidden lg:block" />

            <div className="flex flex-wrap items-center gap-3 ml-auto w-full md:w-auto">
              {/* SEARCH */}
              <div className="relative flex-1 md:flex-none md:w-56">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#2a2a2a]/60">
                  <Search size={13} />
                </span>

                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                  }}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/50 transition shadow-xs"
                />
              </div>

              {/* SORT */}
              <div className="relative flex-shrink-0">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#2a2a2a]/60">
                  <ArrowUpDown size={13} />
                </span>

                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                  }}
                  className="pl-9 pr-8 py-2 text-xs bg-[#F5EFE0]/60 border border-[#E8E2D5] rounded-xl focus:outline-none focus:border-[#5A121D] text-[#5A121D] transition shadow-xs cursor-pointer appearance-none"
                >
                  {SORT_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {t.sortLabels[key] ?? key}
                    </option>
                  ))}
                </select>
              </div>

              {/* ADD */}

              <motion.button
                whileHover={{
                  scale: 1.02,
                }}
                whileTap={{
                  scale: 0.98,
                }}
                onClick={handleOpenAdd}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#5A121D] text-white rounded-xl text-xs font-medium tracking-wide shadow-md hover:bg-[#400c14] transition cursor-pointer whitespace-nowrap"
              >
                <Plus size={16} />

                <span>{t.addNewProduct}</span>
              </motion.button>
            </div>
          </div>

          {/* TABLE */}

          <div className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl overflow-hidden shadow-sm mb-12">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E2D5] text-[10px] tracking-widest uppercase text-[#2a2a2a] font-semibold bg-[#F5EFE0]/60">
                    <th className="py-3 px-6">{t.thId}</th>

                    <th className="py-3 px-6">{t.thProduct}</th>

                    <th className="py-3 px-6">{t.thPrice}</th>

                    <th className="py-3 px-6">{t.thStock}</th>

                    <th className="py-3 px-6">{t.thStockLevel}</th>

                    <th className="py-3 px-6 text-right">{t.thActions}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E8E2D5]/60 text-xs">
                  {loading && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 px-6 text-center text-[#2a2a2a]"
                      >
                        {t.loadingProducts}
                      </td>
                    </tr>
                  )}

                  {!loading && pagedProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 px-6 text-center text-[#2a2a2a]"
                      >
                        {t.emptyProducts}
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    pagedProducts.map((item) => {
                      return (
                        <tr className="hover:bg-[#F5EFE0]/80 transition-colors">
                            {/* ID */}

                            <td className="py-4 px-6">
                              <span className="font-numeric text-xs font-semibold text-[#8C8176]">
                                {String(item.product_number || 0).padStart(
                                  2,
                                  "0"
                                )}
                              </span>
                            </td>

                            {/* PRODUCT */}

                            <td className="py-4 px-6">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#E8E2D5] flex-shrink-0 bg-[#F5EFE0]">
                                  {item.image_url ? (
                                    <img
                                      src={item.image_url}
                                      alt={item.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[#2a2a2a]/40">
                                      <Package size={18} />
                                    </div>
                                  )}
                                </div>

                                <div>
                                  <h4 className="admin-product-name font-semibold text-[#5A121D]">
                                    {item.name}
                                  </h4>
                                </div>
                              </div>
                            </td>

                        {/* PRICE */}

                        <td className="py-4 px-6 font-semibold text-[#5A121D]">
                          {formatRupiah(item.price)}
                        </td>

                        {/* JUMLAH STOK (stepper) */}

                        <td className="py-4 px-6">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleSaveStemStock(
                                  item,
                                  String(
                                    Math.max(
                                      0,
                                      (Number(
                                        stockInputs[item.id] ??
                                          item.stock
                                      ) || 0) - 1
                                    )
                                  )
                                )
                              }
                              disabled={
                                savingStockId === item.id ||
                                (Number(
                                  stockInputs[item.id] ?? item.stock
                                ) || 0) <= 0
                              }
                              title={t.decreaseStock}
                              className="w-7 h-7 rounded-lg border border-[#D88484] text-[#7A1D1D] text-base font-semibold leading-none flex items-center justify-center hover:bg-[#F0C4C4]/30 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              −
                            </button>

                            <div className="relative">
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={10}
                                value={
                                  stockInputs[item.id] ??
                                  String(item.stock)
                                }
                                onChange={(e) =>
                                  setStockInputs((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    const base = Number(
                                      stockInputs[item.id] ?? ""
                                    );

                                    if (
                                      Number.isInteger(base) &&
                                      base >= 0
                                    ) {
                                      handleSaveStemStock(
                                        item,
                                        String(base)
                                      );
                                    }
                                  }
                                }}
                                onBlur={() => {
                                  const base = Number(
                                    stockInputs[item.id] ?? ""
                                  );

                                  if (
                                    Number.isInteger(base) &&
                                    base >= 0 &&
                                    base !== Number(item.stock)
                                  ) {
                                    handleSaveStemStock(
                                      item,
                                      String(base)
                                    );
                                  }
                                }}
                                placeholder="0"
                                aria-label={`${t.amountLabel} ${item.name}`}
                                className="w-16 text-center px-1 py-1.5 text-xs bg-white border border-[#E8E2D5] rounded-lg focus:outline-none focus:border-[#5A121D] text-[#5A121D] placeholder:text-[#2a2a2a]/40 shadow-xs"
                              />

                              {savingStockId === item.id && (
                                <span className="absolute inset-0 flex items-center justify-center bg-white/70 rounded-lg">
                                  <Loader2
                                    size={13}
                                    className="animate-spin text-[#5A121D]"
                                  />
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleSaveStemStock(
                                  item,
                                  String(
                                    Math.max(
                                      0,
                                      (Number(
                                        stockInputs[item.id] ?? item.stock
                                      ) || 0) + 1
                                    )
                                  )
                                )
                              }
                              disabled={savingStockId === item.id}
                              title={t.increaseStock}
                              className="w-7 h-7 rounded-lg bg-[#5A121D] text-[#FFFBEF] text-base font-semibold leading-none flex items-center justify-center hover:bg-[#3d0b13] transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* TINGKAT STOK (status) */}

                        <td className="py-4 px-6">
                          {stockBadge(item.stock)}
                        </td>

                        {/* ACTION */}

                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* TOGGLE ACTIVE / INACTIVE */}

                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleToggleStock(item)}
                              disabled={togglingId === item.id}
                              title={
                                item.is_active
                                  ? t.deactivateLabel
                                  : t.activateLabel
                              }
                              className={`p-1.5 border rounded-lg transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                item.is_active
                                  ? "bg-[#B4D8C2]/40 border-[#B4D8C2] text-[#1F5434] hover:bg-[#B4D8C2]/60"
                                  : "bg-[#F5EFE0] border-[#E8E2D5] text-[#2a2a2a] hover:text-[#5A121D] hover:bg-[#D8B4B4]/30"
                              }`}
                            >
                              {togglingId === item.id ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Power size={14} />
                              )}
                            </motion.button>

                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              title={t.titleViewDetails}
                              onClick={() =>
                                router.push(
                                  `/product/${encodeURIComponent(item.id)}`,
                                )
                              }
                              className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-[#5A121D] hover:bg-[#D8B4B4]/30 cursor-pointer"
                            >
                              <Eye size={14} />
                            </motion.button>

                            {/* EDIT */}

                            <motion.button
                              whileHover={{
                                scale: 1.1,
                              }}
                              whileTap={{
                                scale: 0.9,
                              }}
                              title={t.titleEditProduct}
                              onClick={() => handleOpenEdit(item)}
                              className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-[#B45309] hover:bg-amber-100/50 cursor-pointer"
                            >
                              <Edit3 size={14} />
                            </motion.button>

                            {/* DELETE */}

                            <motion.button
                              whileHover={{
                                scale: 1.1,
                              }}
                              whileTap={{
                                scale: 0.9,
                              }}
                              title={t.titleDeleteProduct}
                              onClick={() => setDeletingProduct(item)}
                              className="p-1.5 bg-[#F5EFE0] border border-[#E8E2D5] rounded-lg text-[#2a2a2a] hover:text-rose-600 hover:bg-rose-100/50 cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </motion.button>
                          </div>
                        </td>
                          </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}

            <div className="flex items-center justify-between p-4 px-6 border-t border-[#E8E2D5] text-xs text-[#2a2a2a] bg-[#F5EFE0]/60">
              <span>
                {t.showing(
                  products.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1,
                  Math.min(page * PAGE_SIZE, products.length),
                  products.length,
                )}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#E8E2D5] hover:bg-[#D8B4B4]/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={14} />
                </button>

                <span className="px-2">
                  {page} / {totalPages}
                </span>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-[#E8E2D5] hover:bg-[#D8B4B4]/30 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </motion.main>
      </div>

      {/* DELETE MODAL */}

      <AnimatePresence>
        {deletingProduct && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setDeletingProduct(null)}
          >
            <motion.div
              initial={{
                scale: 0.95,
                opacity: 0,
              }}
              animate={{
                scale: 1,
                opacity: 1,
              }}
              exit={{
                scale: 0.95,
                opacity: 0,
              }}
              onClick={(event) => event.stopPropagation()}
              className="bg-[#FFFBEF] rounded-2xl p-6 w-full max-w-sm shadow-xl text-center"
            >
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4">
                <Trash2 size={20} />
              </div>

              <h3 className="font-cormorant-garamond text-xl font-semibold text-[#5A121D] mb-2">
                {t.deleteTitle(deletingProduct.name)}
              </h3>

              <p className="text-xs text-[#2a2a2a] mb-6">
                {t.deleteBody}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setDeletingProduct(null)}
                  className="flex-1 py-2.5 border border-[#E8E2D5] rounded-xl text-xs font-medium text-[#5A121D] hover:bg-[#F5EFE0] transition cursor-pointer"
                >
                  {t.cancel}
                </button>

                <button
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl text-xs font-medium hover:bg-rose-700 transition cursor-pointer disabled:opacity-60"
                >
                  {deleting ? t.deleting : t.delete}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}