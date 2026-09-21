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
} from "lucide-react";

import Sidebar from "./components/sidebar";
import Navbar from "./components/navbar";
import { useRouter } from "next/navigation";
import { useLang } from "../lib/lang";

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
    },
  };

  const t = dict[lang];

  const [activeMenu, setActiveMenu] = useState("inventory");

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("created_at:desc");
  const [page, setPage] = useState(1);

  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const [deleting, setDeleting] = useState(false);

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
    (product) => product.stock > 0 && product.stock < 10,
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

    if (stock < 10) {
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
    <div className="min-h-screen bg-[#FFFBEF] text-[#5A121D] font-poppins flex flex-col md:flex-row overflow-hidden">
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

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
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

          {/* TABLE */}

          <div className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl overflow-hidden shadow-sm mb-12">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E2D5] text-[10px] tracking-widest uppercase text-[#2a2a2a] font-semibold bg-[#F5EFE0]/60">
                    <th className="py-3 px-6">{t.thProduct}</th>

                    <th className="py-3 px-6">{t.thPrice}</th>

                    <th className="py-3 px-6">{t.thStockLevel}</th>

                    <th className="py-3 px-6 text-right">{t.thActions}</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E8E2D5]/60 text-xs">
                  {loading && (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 px-6 text-center text-[#2a2a2a]"
                      >
                        {t.loadingProducts}
                      </td>
                    </tr>
                  )}

                  {!loading && pagedProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 px-6 text-center text-[#2a2a2a]"
                      >
                        {t.emptyProducts}
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    pagedProducts.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[#F5EFE0]/80 transition-colors"
                      >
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
                              <p className="text-[10px] text-[#8C8176]">
                                {t.productIdLabel(
                                  String(item.product_number || 0).padStart(
                                    2,
                                    "0"
                                  )
                                )}
                              </p>

                              <h4 className="font-cormorant-garamond text-base font-semibold text-[#5A121D]">
                                {item.name}
                              </h4>
                            </div>
                          </div>
                        </td>

                        {/* PRICE */}

                        <td className="py-4 px-6 font-semibold text-[#5A121D]">
                          {formatRupiah(item.price)}
                        </td>

                        {/* STOCK */}

                        <td className="py-4 px-6">{stockBadge(item.stock)}</td>

                        {/* ACTION */}

                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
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
                    ))}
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