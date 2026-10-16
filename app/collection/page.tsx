"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  ShoppingBag,
  Eye,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useLang } from "../lib/lang";

const dict = {
  id: {
    navHome: "Beranda",
    navCollection: "Koleksi",
    navAbout: "Tentang Kami",
    navContact: "Kontak",
    iconSearch: "Cari",
    iconProfile: "Profil",
    iconNotif: "Notifikasi",
    iconCart: "Keranjang",
    ourFlowers: "Bunga Kami",
    title: "Koleksi Bunga",
    subtitle:
      "Temukan koleksi buket kami yang dirancang penuh perhatian, diciptakan untuk membuat setiap momen terasa istimewa.",
    all: "Semua",
    searchPlaceholder: "Cari bunga...",
    loadingProducts: "Memuat produk...",
    products: "produk",
    pageLabel: "Halaman",
    of: "dari",
    noProducts: "Tidak ada produk ditemukan",
    emptyHint: "Coba pencarian atau kategori lain.",
    outOfStock: "Stok habis",
    collectionFallback: "Koleksi",
    noRating: "— / 5",
    viewProduct: "Lihat Produk",
    prevPage: "Halaman sebelumnya",
    nextPage: "Halaman berikutnya",
    showing: "Menampilkan",
  },
  en: {
    navHome: "Home",
    navCollection: "Collection",
    navAbout: "About Us",
    navContact: "Contact",
    iconSearch: "Search",
    iconProfile: "Profile",
    iconNotif: "Notifications",
    iconCart: "Cart",
    ourFlowers: "Our Flowers",
    title: "Floral Collection",
    subtitle:
      "Discover our collection of thoughtfully designed bouquets, created to make every moment feel special.",
    all: "All",
    searchPlaceholder: "Search flowers...",
    loadingProducts: "Loading products...",
    products: "products",
    pageLabel: "Page",
    of: "of",
    noProducts: "No products found",
    emptyHint: "Try another search or category.",
    outOfStock: "Out of stock",
    collectionFallback: "Collection",
    noRating: "— / 5",
    viewProduct: "View Product",
    prevPage: "Previous page",
    nextPage: "Next page",
    showing: "Showing",
  },
};

interface Category {
  id: string;
  name: string;
}

interface Product {
  id: string;
  product_number: number;
  name: string;
  short_description: string | null;
  description: string | null;
  price: number;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  rating: number;
  rating_count: number;
  category_id: string | null;
  categories: {
    name: string;
  } | null;
}

const PAGE_SIZE = 20;

export default function CollectionPage() {
  const router = useRouter();
  const { lang } = useLang();
  const t = dict[lang];

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [page, setPage] = useState(1);

  // =========================================================
  // FETCH PRODUCTS
  // =========================================================

  async function fetchProducts() {
    try {
      setLoading(true);

      const res = await fetch("/api/products", {
        cache: "no-store",
      });

      const text = await res.text();

      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        throw new Error("Response API products bukan JSON.");
      }

      if (!res.ok) {
        throw new Error(
          json.error || "Gagal mengambil data produk."
        );
      }

      const data = Array.isArray(json.data) ? json.data : [];

      // Hanya tampilkan produk aktif
      const activeProducts = data.filter(
        (product: Product) => product.is_active !== false
      );

      setProducts(activeProducts);
    } catch (error: any) {
      console.error("Gagal mengambil products:", error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  // =========================================================
  // FETCH CATEGORIES
  // =========================================================

  async function fetchCategories() {
    try {
      const res = await fetch("/api/categories", {
        cache: "no-store",
      });

      const text = await res.text();

      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        return;
      }

      if (res.ok && Array.isArray(json.data)) {
        setCategories(json.data);
      }
    } catch (error) {
      console.error("Gagal mengambil categories:", error);
    }
  }

  // =========================================================
  // INITIAL LOAD
  // =========================================================

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  // =========================================================
  // FILTER PRODUCT
  // =========================================================

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        (product.short_description ?? "")
          .toLowerCase()
          .includes(keyword) ||
        (product.description ?? "")
          .toLowerCase()
          .includes(keyword) ||
        (product.categories?.name ?? "")
          .toLowerCase()
          .includes(keyword);

      const matchesCategory =
        selectedCategory === "all" ||
        String(product.category_id) === String(selectedCategory);

      return matchesSearch && matchesCategory;
    });
  }, [products, search, selectedCategory]);

  // =========================================================
  // PAGINATION
  // =========================================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PAGE_SIZE)
  );

  const paginatedProducts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    const end = start + PAGE_SIZE;

    return filteredProducts.slice(start, end);
  }, [filteredProducts, page]);

  // =========================================================
  // RESET PAGE WHEN FILTER CHANGES
  // =========================================================

  useEffect(() => {
    setPage(1);
  }, [search, selectedCategory]);

  // =========================================================
  // FORMAT RUPIAH
  // =========================================================

  function formatRupiah(value: number) {
    return (
      "Rp" +
      Number(value || 0).toLocaleString("id-ID")
    );
  }

  // =========================================================
  // OPEN PRODUCT DETAIL
  // =========================================================

  function handleViewProduct(product: Product) {
    router.push(
      `/?tab=detail&product=${encodeURIComponent(product.id)}`
    );
  }

  // =========================================================
  // PAGE CHANGE
  // =========================================================

  function goToPage(newPage: number) {
    if (newPage < 1 || newPage > totalPages) {
      return;
    }

    setPage(newPage);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <main className="collection-page min-h-screen bg-[#FFFBEF] text-[#5A121D]">

      {/* =====================================================
          NAVBAR
      ===================================================== */}

      <header className="sticky top-0 z-40 bg-[#FFFBEF]/95 backdrop-blur-md border-b border-[#E8E2D5]">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10">
          <div className="h-[72px] flex items-center justify-between">

            {/* LOGO */}
            <button
              onClick={() => router.push("/")}
              className="font-cormorant-garamond text-2xl font-semibold tracking-wide text-[#5A121D] cursor-pointer"
            >
              LOVECOO
            </button>

            {/* NAVIGATION */}
            <nav className="hidden md:flex items-center gap-10 text-sm text-[#2a2a2a]">
              <button
                onClick={() => router.push("/")}
                className="hover:text-[#5A121D] transition cursor-pointer"
              >
                {t.navHome}
              </button>

              <button
                className="text-[#5A121D] font-medium cursor-pointer"
              >
                {t.navCollection}
              </button>

              <button
                onClick={() => router.push("/about")}
                className="hover:text-[#5A121D] transition cursor-pointer"
              >
                {t.navAbout}
              </button>

              <button
                onClick={() => router.push("/contact")}
                className="hover:text-[#5A121D] transition cursor-pointer"
              >
                {t.navContact}
              </button>
            </nav>

            {/* ICONS */}
            <div className="flex items-center gap-5 text-[#2a2a2a]">
              <button
                className="hover:text-[#5A121D] transition cursor-pointer"
                title={t.iconSearch}
              >
                <Search size={20} />
              </button>

              <button
                onClick={() => router.push("/profile")}
                className="hover:text-[#5A121D] transition cursor-pointer"
                title={t.iconProfile}
              >
                <span className="text-lg">♙</span>
              </button>

              <button
                className="hover:text-[#5A121D] transition cursor-pointer"
                title={t.iconNotif}
              >
                <span className="text-lg">♧</span>
              </button>

              <button
                className="hover:text-[#5A121D] transition cursor-pointer"
                title={t.iconCart}
              >
                <ShoppingBag size={20} />
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* =====================================================
          MAIN CONTENT
      ===================================================== */}

      <section className="max-w-[1400px] mx-auto px-6 md:px-10 py-12">

        {/* HEADER */}
        <div className="text-center mb-10">
          <p className="font-poppins text-[10px] uppercase tracking-[0.3em] text-[#8C8176] mb-3">
            {t.ourFlowers}
          </p>

          <h1 className="font-cormorant-garamond text-5xl md:text-6xl text-[#5A121D]">
            {t.title}
          </h1>

          <p className="font-poppins text-sm text-[#8C8176] mt-3 max-w-xl mx-auto">
            {t.subtitle}
          </p>
        </div>

        {/* ===================================================
            FILTER
        =================================================== */}

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-8">

          {/* CATEGORY */}
          <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">

            <button
              onClick={() => setSelectedCategory("all")}
              className={`
                px-4 py-2 rounded-full text-xs whitespace-nowrap
                border transition cursor-pointer
                ${
                  selectedCategory === "all"
                    ? "bg-[#5A121D] text-white border-[#5A121D]"
                    : "bg-transparent text-[#5A121D] border-[#D8B4B4] hover:bg-[#D8B4B4]/20"
                }
              `}
            >
              {t.all}
            </button>

            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() =>
                  setSelectedCategory(category.id)
                }
                className={`
                  px-4 py-2 rounded-full text-xs whitespace-nowrap
                  border transition cursor-pointer
                  ${
                    String(selectedCategory) ===
                    String(category.id)
                      ? "bg-[#5A121D] text-white border-[#5A121D]"
                      : "bg-transparent text-[#5A121D] border-[#D8B4B4] hover:bg-[#D8B4B4]/20"
                  }
                `}
              >
                {category.name}
              </button>
            ))}
          </div>

          {/* SEARCH */}
          <div className="relative w-full md:w-64 flex-shrink-0">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C8176]"
            />

            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              className="
                w-full
                pl-9 pr-4 py-2.5
                rounded-full
                border border-[#E8E2D5]
                bg-[#F5EFE0]/40
                text-xs
                text-[#5A121D]
                placeholder:text-[#8C8176]
                outline-none
                focus:border-[#5A121D]
              "
            />
          </div>

        </div>

        {/* ===================================================
            PRODUCT COUNT
        =================================================== */}

        <div className="flex items-center justify-between mb-5">
          <p className="font-poppins text-xs text-[#8C8176]">
            {loading
              ? t.loadingProducts
              : `${filteredProducts.length} ${t.products}`}
          </p>

          {!loading && filteredProducts.length > 0 && (
            <p className="font-poppins text-xs text-[#8C8176]">
              {t.pageLabel} {page} {t.of} {totalPages}
            </p>
          )}
        </div>

        {/* ===================================================
            PRODUCT GRID
        =================================================== */}

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="rounded-2xl overflow-hidden bg-[#F5EFE0]/50 border border-[#E8E2D5] animate-pulse"
              >
                <div className="aspect-[4/5] bg-[#E8E2D5]" />

                <div className="p-4 space-y-2">
                  <div className="h-4 bg-[#E8E2D5] rounded" />
                  <div className="h-3 w-2/3 bg-[#E8E2D5] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : paginatedProducts.length === 0 ? (

          /* EMPTY */
          <div className="rounded-2xl border border-[#E8E2D5] bg-[#F5EFE0]/40 py-20 text-center">
            <div className="flex justify-center mb-4 text-[#8C8176]">
              <ShoppingBag size={32} />
            </div>

            <h3 className="font-cormorant-garamond text-2xl text-[#5A121D]">
              {t.noProducts}
            </h3>

            <p className="font-poppins text-xs text-[#8C8176] mt-2">
              {t.emptyHint}
            </p>
          </div>

        ) : (

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-8">

            {paginatedProducts.map((product, index) => (

              <motion.article
                key={product.id}
                initial={{
                  opacity: 0,
                  y: 15,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  duration: 0.3,
                  delay: Math.min(index * 0.03, 0.3),
                }}
                className="group"
              >

                {/* IMAGE */}
                <div
                  className="
                    relative
                    aspect-[4/5]
                    overflow-hidden
                    rounded-2xl
                    bg-[#F5EFE0]
                    border border-[#E8E2D5]
                    cursor-pointer
                  "
                  onClick={() =>
                    handleViewProduct(product)
                  }
                >

                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="
                        w-full h-full
                        object-cover
                        transition-transform
                        duration-500
                        group-hover:scale-105
                      "
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8C8176]">
                      <ShoppingBag size={35} />
                    </div>
                  )}

                  {/* OVERLAY */}
                  <div
                    className="
                      absolute inset-0
                      bg-black/0
                      group-hover:bg-black/10
                      transition
                    "
                  />

                  {/* VIEW BUTTON */}
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      handleViewProduct(product);
                    }}
                    className="
                      absolute
                      bottom-4
                      right-4
                      w-9 h-9
                      rounded-full
                      bg-[#FFFBEF]
                      text-[#5A121D]
                      flex
                      items-center
                      justify-center
                      opacity-0
                      translate-y-2
                      group-hover:opacity-100
                      group-hover:translate-y-0
                      transition-all
                      shadow-md
                      cursor-pointer
                    "
                    title={t.viewProduct}
                  >
                    <Eye size={15} />
                  </button>

                </div>

                {/* PRODUCT INFO */}
                <div className="pt-4 px-1">

                  <div className="flex items-start justify-between gap-2">

                    <div className="min-w-0">

                      <p className="font-poppins text-[9px] uppercase tracking-wider text-[#8C8176] mb-1">
                        {product.rating_count > 0
                          ? `★ ${product.rating.toFixed(1)}`
                          : t.noRating}{" "}
                        ·{" "}
                        {product.categories?.name ??
                          t.collectionFallback}
                      </p>

                      <h3
                        className="
                          collection-card-name
                          text-[#5A121D]
                          truncate
                        "
                      >
                        {product.name}
                      </h3>

                      {product.short_description ? (
                        <p className="font-poppins text-[10px] text-[#8C8176] mt-1.5 leading-relaxed">
                          {product.short_description}
                        </p>
                      ) : null}

                    </div>

                  </div>

                  <p className="font-poppins text-xs font-semibold text-[#5A121D] mt-1">
                    {formatRupiah(product.price)}
                  </p>

                  {product.stock === 0 && (
                    <p className="font-poppins text-[9px] text-[#991B1B] mt-1">
                      {t.outOfStock}
                    </p>
                  )}

                </div>

              </motion.article>

            ))}

          </div>
        )}

        {/* ===================================================
            PAGINATION
        =================================================== */}

        {!loading && filteredProducts.length > 0 && (
          <div className="flex items-center justify-center gap-2 mt-14">

            {/* PREVIOUS */}
            <button
              onClick={() => goToPage(page - 1)}
              disabled={page === 1}
              className="
                w-10 h-10
                rounded-full
                border border-[#E8E2D5]
                flex items-center justify-center
                text-[#5A121D]
                hover:bg-[#D8B4B4]/20
                transition
                disabled:opacity-30
                disabled:cursor-not-allowed
                cursor-pointer
              "
              title={t.prevPage}
            >
              <ChevronLeft size={17} />
            </button>

            {/* PAGE NUMBERS */}

            <div className="flex items-center gap-1">

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              )
                .filter((pageNumber) => {
                  if (totalPages <= 7) return true;

                  if (pageNumber === 1) return true;

                  if (pageNumber === totalPages) return true;

                  if (
                    pageNumber >= page - 1 &&
                    pageNumber <= page + 1
                  ) {
                    return true;
                  }

                  return false;
                })
                .map((pageNumber, index, visiblePages) => {

                  const previousPageNumber =
                    visiblePages[index - 1];

                  const showDots =
                    previousPageNumber &&
                    pageNumber - previousPageNumber > 1;

                  return (
                    <React.Fragment key={pageNumber}>

                      {showDots && (
                        <span className="w-8 text-center text-xs text-[#8C8176]">
                          ...
                        </span>
                      )}

                      <button
                        onClick={() =>
                          goToPage(pageNumber)
                        }
                        className={`
                          w-10 h-10
                          rounded-full
                          text-xs
                          font-poppins
                          transition
                          cursor-pointer
                          ${
                            page === pageNumber
                              ? "bg-[#5A121D] text-white"
                              : "text-[#5A121D] hover:bg-[#D8B4B4]/20"
                          }
                        `}
                      >
                        {pageNumber}
                      </button>

                    </React.Fragment>
                  );
                })}

            </div>

            {/* NEXT */}
            <button
              onClick={() => goToPage(page + 1)}
              disabled={page === totalPages}
              className="
                w-10 h-10
                rounded-full
                border border-[#E8E2D5]
                flex items-center justify-center
                text-[#5A121D]
                hover:bg-[#D8B4B4]/20
                transition
                disabled:opacity-30
                disabled:cursor-not-allowed
                cursor-pointer
              "
              title={t.nextPage}
            >
              <ChevronRight size={17} />
            </button>

          </div>
        )}

        {/* ===================================================
            PAGINATION INFO
        =================================================== */}

        {!loading && filteredProducts.length > 0 && (
          <p className="text-center font-poppins text-[10px] text-[#8C8176] mt-4">
            {t.showing}{" "}
            {(page - 1) * PAGE_SIZE + 1}
            {" - "}
            {Math.min(
              page * PAGE_SIZE,
              filteredProducts.length
            )}
            {" "}{t.of}{" "}
            {filteredProducts.length}
            {" "}{t.products}
          </p>
        )}

      </section>

    </main>
  );
}