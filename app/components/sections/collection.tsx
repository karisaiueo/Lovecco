"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Flower2 } from "lucide-react";

import FadeIn from "../layout/FadeIn";
import { useLang } from "../../lib/lang";

type SortOption =
  | "newest"
  | "oldest"
  | "nameAsc"
  | "nameDesc"
  | "priceAsc"
  | "priceDesc"
  | "ratingDesc"
  | "ratingAsc"
  | "stockAvailable";

interface Product {
  id: string;
  product_number: number;
  name: string;
  price: string;
  priceValue: number;
  rating: string;
  ratingValue: number;
  rating_count: number;
  short_description: string;
  description: string;
  image: string;

  category_id?: string | null;
  categories?: {
    name: string;
  } | null;

  stock?: number;
  is_active?: boolean;
  created_at?: string;
}

const PRODUCTS_PER_PAGE = 20;

const dict = {
  id: {
    heroTitle1: "Ubah Visi Anda",
    heroTitle2: "Menjadi",
    heroTitle3: "Buket yang Indah",
    heroDesc:
      "Kami tidak hanya membuat buket, tetapi mahakarya floral sejati. Setiap bunga dipilih dengan cermat.",
    heroAlt: "Bunga Lovecco",
    sortBy: "Urutkan",
    sortNewest: "Terbaru",
    sortOldest: "Terlama",
    sortNameAsc: "Nama: A–Z",
    sortNameDesc: "Nama: Z–A",
    sortPriceAsc: "Harga: Termurah ke Termahal",
    sortPriceDesc: "Harga: Termahal ke Termurah",
    sortRatingDesc: "Rating: Tertinggi ke Terendah",
    sortRatingAsc: "Rating: Terendah ke Tertinggi",
    sortStockAvailable: "Stok Tersedia Dahulu",
    loading: "Memuat produk...",
    empty: "Belum ada produk.",
    buyNow: "Beli Sekarang →",
    addCart: "Tambah Keranjang +",
    buyLabel: "Beli Sekarang",
    addCartLabel: "Tambah Keranjang",
    outOfStock: "Stok habis",
    noRating: "— / 5",
    ratingOf: (n: number) => `${n} ulasan`,
    defaultDescription: "Aransemen bunga yang indah",
    showing: (from: number, to: number, total: number) =>
      `Menampilkan ${from} sampai ${to} dari ${total} produk`,
    fetchError: "Gagal mengambil data produk.",
  },
  en: {
    heroTitle1: "Let Us Turn Your",
    heroTitle2: "Vision Into",
    heroTitle3: "Beautiful Blooms",
    heroDesc:
      "We create not just bouquets, but true floral masterpieces. Each flower is carefully selected.",
    heroAlt: "Lovecco Flowers",
    sortBy: "Sort By",
    sortNewest: "Newest",
    sortOldest: "Oldest",
    sortNameAsc: "Name: A–Z",
    sortNameDesc: "Name: Z–A",
    sortPriceAsc: "Price: Low to High",
    sortPriceDesc: "Price: High to Low",
    sortRatingDesc: "Rating: High to Low",
    sortRatingAsc: "Rating: Low to High",
    sortStockAvailable: "In Stock First",
    loading: "Loading products...",
    empty: "No products yet.",
    buyNow: "Buy Now →",
    addCart: "Add Cart +",
    buyLabel: "Buy Now",
    addCartLabel: "Add to Cart",
    outOfStock: "Out of stock",
    noRating: "— / 5",
    ratingOf: (n: number) => `${n} reviews`,
    defaultDescription: "Beautiful floral arrangement",
    showing: (from: number, to: number, total: number) =>
      `Showing ${from} to ${to} of ${total} products`,
    fetchError: "Failed to load product data.",
  },
};

function ProductImage({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-cover transition duration-700 group-hover:scale-[1.03]"
      />
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center text-[#5A121D]/15">
      <Flower2 size={46} strokeWidth={1} />
    </div>
  );
}

export default function CollectionPage() {
  const router = useRouter();
  const { lang } = useLang();
  const t = dict[lang];

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);

  // =========================================================
  // FETCH PRODUCTS DARI DATABASE
  // =========================================================

  useEffect(() => {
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
          throw new Error(
            "Response API products bukan JSON."
          );
        }

        if (!res.ok) {
          throw new Error(
            json.error || dict.id.fetchError
          );
        }

        const apiProducts = Array.isArray(json.data)
          ? json.data
          : [];

        const mappedProducts: Product[] =
          apiProducts
            .filter(
              (item: any) =>
                item.is_active !== false
            )
            .map((item: any) => {
              const priceValue = Number(
                item.price ?? 0
              );

              const ratingValue = Number(
                item.rating ?? 0
              );

              return {
                id: String(item.id),

                product_number: Number(
                  item.product_number ?? 0
                ),

                name: item.name ?? "Unnamed Product",

                price:
                  "Rp " +
                  priceValue.toLocaleString("id-ID"),

                priceValue,

                rating: ratingValue > 0 ? `${ratingValue.toFixed(1)} / 5` : dict.id.noRating,

                ratingValue,

                rating_count: Number(
                  item.rating_count ?? 0
                ),

                short_description:
                  item.short_description ?? "",

                description:
                  item.description ?? "",

                image: item.image_url ?? "",

                category_id:
                  item.category_id ?? null,

                categories:
                  item.categories ?? null,

                stock: Number(item.stock ?? 0),

                is_active:
                  item.is_active !== false,

                created_at:
                  item.created_at ?? "",
              };
            });

        setProducts(mappedProducts);
      } catch (error: any) {
        console.error(
          "Gagal mengambil produk:",
          error
        );

        setProducts([]);

        alert(
          error?.message || dict.id.fetchError
        );
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // =========================================================
  // SORT (tanpa filter kategori)
  // =========================================================

  const sortOptions: {
    value: SortOption;
    label: string;
  }[] = [
    { value: "newest", label: t.sortNewest },
    { value: "oldest", label: t.sortOldest },
    { value: "nameAsc", label: t.sortNameAsc },
    { value: "nameDesc", label: t.sortNameDesc },
    { value: "priceAsc", label: t.sortPriceAsc },
    { value: "priceDesc", label: t.sortPriceDesc },
    { value: "ratingDesc", label: t.sortRatingDesc },
    { value: "ratingAsc", label: t.sortRatingAsc },
    { value: "stockAvailable", label: t.sortStockAvailable },
  ];

  const filteredProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
      const inStockA = Number(a.stock ?? 0) > 0 ? 1 : 0;
      const inStockB = Number(b.stock ?? 0) > 0 ? 1 : 0;

      switch (sortBy) {
        case "newest":
          return dateB - dateA;
        case "oldest":
          return dateA - dateB;
        case "nameAsc":
          return a.name.localeCompare(b.name, "id", { sensitivity: "base" });
        case "nameDesc":
          return b.name.localeCompare(a.name, "id", { sensitivity: "base" });
        case "priceAsc":
          return a.priceValue - b.priceValue;
        case "priceDesc":
          return b.priceValue - a.priceValue;
        case "ratingAsc":
          return a.ratingValue - b.ratingValue;
        case "ratingDesc":
          return b.ratingValue - a.ratingValue;
        case "stockAvailable":
          if (inStockB !== inStockA) return inStockB - inStockA;
          return dateB - dateA;
        default:
          return dateB - dateA;
      }
    });
  }, [products, sortBy]);

  // =========================================================
  // PAGINATION
  // =========================================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredProducts.length / PRODUCTS_PER_PAGE
    )
  );

  const paginatedProducts = filteredProducts.slice(
    (page - 1) * PRODUCTS_PER_PAGE,
    page * PRODUCTS_PER_PAGE
  );

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  function changeSort(newSort: SortOption) {
    setSortBy(newSort);
    setPage(1);
  }

  // =========================================================
  // PRODUCT ACTION
  // =========================================================

  const handleOpenDetail = (product: Product) => {
    router.push(
      `/?tab=detail&product=${encodeURIComponent(product.id)}`
    );
  };

  const handleAddCart = (product: Product) => {
    if (Number(product.stock ?? 0) <= 0) {
      return;
    }

    const cartItem = {
      cartId: `${product.id}-${Date.now()}`,
      id: product.id,
      name: product.name,
      category: product.short_description ?? "",
      price: product.priceValue,
      quantity: 1,
      image: product.image,
      readyForm: {
        size: "Standard",
        quantity: "1",
        flower: product.name,
        card: "Tanpa Card",
        wrapping: "Included",
      },
      cardMessage: "",
      notes: "",
      addOnPrice: 0,
    };

    const saved = localStorage.getItem("lovecco-cart");
    let cartItems: unknown[] = [];

    try {
      const parsed = saved ? JSON.parse(saved) : [];
      cartItems = Array.isArray(parsed) ? parsed : [];
    } catch {
      cartItems = [];
    }

    localStorage.setItem(
      "lovecco-cart",
      JSON.stringify([...cartItems, cartItem])
    );

    router.push("/?tab=cart");
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="w-full bg-[#FFFBEF] text-[#2a2a2a]">
      {/* ================= COLLECTION HERO ================= */}

      <FadeIn>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
          <div
            className="
              w-full
              border
              border-[#5A121D]
              rounded-[12px]
              bg-[#FFFBEF]
              flex
              flex-col
              md:flex-row
              items-center
              justify-between
              overflow-hidden
              px-8
              sm:px-10
              md:px-12
              py-6
              md:py-6
            "
          >
            {/* TEKS KIRI */}

            <div className="max-w-xl text-center md:text-left py-2 md:py-0 md:translate-x-6">
              <div
                className="
                  font-cormorant-garamond
                  text-[24px]
                  sm:text-[28px]
                  lg:text-[32px]
                  font-semibold
                  text-[#5a121d]
                  tracking-widest
                  leading-snug
                  uppercase
                "
              >
                {t.heroTitle1}
                <br className="hidden sm:block" />
                {t.heroTitle2}
                <br className="hidden sm:block" />
                {t.heroTitle3}
              </div>

              <p
                className="
                  font-poppins
                  text-xs
                  md:text-[13px]
                  text-[#2a2a2a]
                  leading-relaxed
                  max-w-md
                  mt-3
                  mx-auto
                  md:mx-0
                "
              >
                {t.heroDesc}
              </p>
            </div>

            {/* GAMBAR KANAN */}

            <div className="w-56 sm:w-72 md:w-[400px] flex-shrink-0 -mt-2 md:mt-0 flex items-center justify-center md:-translate-x-8">
              <img
                src="/collection/hero.png"
                alt={t.heroAlt}
                className="w-full h-auto max-h-[270px] md:max-h-[300px] object-contain"
              />
            </div>
          </div>
        </section>
      </FadeIn>

      {/* ================= COLLECTION CONTENT ================= */}

      <FadeIn>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-20">
          {/* SORT BAR */}
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <p className="font-poppins text-[11px] uppercase tracking-widest text-[#5A121D] shrink-0">
              {t.sortBy}
            </p>
            <div className="flex flex-wrap gap-2">
              {sortOptions.map((opt) => {
                const active = sortBy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => changeSort(opt.value)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-poppins text-[11px] transition cursor-pointer ${
                      active
                        ? "bg-[#5A121D] text-[#FFFBEF]"
                        : "bg-[#F0EBDC] text-[#5A121D] hover:bg-[#E5DECB]"
                    }`}
                  >
                    {opt.label}
                    {active && <Check size={12} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* LOADING */}

          {loading && (
            <div className="py-20 text-center">
              <p className="font-poppins text-sm text-[#5A121D]">
                {t.loading}
              </p>
            </div>
          )}

          {/* EMPTY */}

          {!loading && filteredProducts.length === 0 && (
            <div className="py-20 text-center">
              <Flower2
                size={40}
                strokeWidth={1}
                className="mx-auto mb-4 text-[#5A121D]/30"
              />

              <p className="font-poppins text-sm text-[#5A121D]">
                {t.empty}
              </p>
            </div>
          )}

          {/* PRODUCT GRID */}

          {!loading && paginatedProducts.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {paginatedProducts.map((p) => {
                  const soldOut = Number(p.stock ?? 0) <= 0;

                  return (
                  <div
                    key={p.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenDetail(p)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleOpenDetail(p);
                      }
                    }}
                    className="
                      group
                      bg-[#F0EBDC]
                      rounded-[8px]
                      overflow-hidden
                      flex
                      flex-col
                      border
                      border-[#E8E2D5]
                      cursor-pointer
                      transition
                      duration-300
                      hover:border-[#5A121D]/30
                      hover:shadow-md
                    "
                  >
                    {/* GAMBAR PRODUK */}

                    <div className="relative w-full h-[280px] sm:h-[300px] lg:h-[280px] overflow-hidden bg-[#EAE1D0]">
                      <ProductImage src={p.image} alt={p.name} />

                      {soldOut && (
                        <span className="absolute left-3 top-3 rounded-full bg-[#991B1B] px-2.5 py-1 font-poppins text-[9px] font-semibold uppercase tracking-wider text-white shadow">
                          {t.outOfStock}
                        </span>
                      )}

                      {/* AKSI (muncul saat hover card, slide dari bawah) */}

                      <div className="absolute inset-x-0 bottom-0 translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                        <div className="flex items-center justify-center gap-2 px-4 pt-10 pb-4 bg-gradient-to-t from-black/55 to-transparent">
                          <button
                            type="button"
                            disabled={soldOut}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleOpenDetail(p);
                            }}
                            className={`px-4 py-2 rounded-full font-poppins text-[11px] font-medium shadow-md transition whitespace-nowrap ${
                              soldOut
                                ? "bg-[#E8E2D5] text-[#2a2a2a]/50 cursor-not-allowed"
                                : "bg-[#FFFBEF] text-[#5A121D] hover:bg-[#5A121D] hover:text-[#FFFBEF] cursor-pointer"
                            }`}
                          >
                            {soldOut ? t.outOfStock : t.buyLabel}
                          </button>

                          <button
                            type="button"
                            disabled={soldOut}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleAddCart(p);
                            }}
                            className={`px-4 py-2 rounded-full font-poppins text-[11px] font-medium shadow-md transition whitespace-nowrap ${
                              soldOut
                                ? "bg-[#E8E2D5] text-[#2a2a2a]/50 cursor-not-allowed"
                                : "bg-[#5A121D] text-[#FFFBEF] hover:bg-[#3d0b13] cursor-pointer"
                            }`}
                          >
                            {soldOut ? t.outOfStock : t.addCartLabel}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* CONTENT */}

                    <div className="p-4 flex flex-col flex-1">
                      {/* HARGA & RATING */}

                      <div className="flex items-center justify-between gap-3 mb-2">
                        <span className="font-numeric text-[12px] font-medium text-[#5A121D]">
                          {p.price}
                        </span>

                        <span
                          className="font-numeric text-[11px] text-[#2a2a2a]"
                          title={p.rating_count > 0 ? t.ratingOf(p.rating_count) : ""}
                        >
                          {p.rating}
                        </span>
                      </div>

                      {/* NAMA PRODUK */}

                      <div className="font-poppins text-[14px] leading-snug text-[#5A121D]">
                        {p.name}
                      </div>

                      {/* SHORT DESCRIPTION (card) */}

                      <p className="font-poppins text-[11px] text-[#2a2a2a] leading-relaxed mt-1 mb-2 line-clamp-2 break-words">
                        {p.short_description ||
                          t.defaultDescription}
                      </p>
                    </div>
                  </div>
                  );
                })}
              </div>

              {/* ================= PAGINATION ================= */}

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="
                      w-9
                      h-9
                      flex
                      items-center
                      justify-center
                      rounded-lg
                      border
                      border-[#E8E2D5]
                      bg-[#F0EBDC]
                      text-[#5A121D]
                      hover:bg-[#E5DECB]
                      transition
                      disabled:opacity-40
                      disabled:cursor-not-allowed
                      cursor-pointer
                    "
                  >
                    <span>←</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from(
                      { length: totalPages },
                      (_, index) => index + 1
                    ).map((pageNumber) => (
                      <button
                        key={pageNumber}
                        onClick={() => setPage(pageNumber)}
                        className={`
                          w-9
                          h-9
                          rounded-lg
                          text-xs
                          font-poppins
                          transition
                          cursor-pointer
                          ${
                            page === pageNumber
                              ? "bg-[#5A121D] text-white"
                              : "bg-[#F0EBDC] text-[#5A121D] hover:bg-[#E5DECB]"
                          }
                        `}
                      >
                        {pageNumber}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() =>
                      setPage((p) => Math.min(totalPages, p + 1))
                    }
                    disabled={page === totalPages}
                    className="
                      w-9
                      h-9
                      flex
                      items-center
                      justify-center
                      rounded-lg
                      border
                      border-[#E8E2D5]
                      bg-[#F0EBDC]
                      text-[#5A121D]
                      hover:bg-[#E5DECB]
                      transition
                      disabled:opacity-40
                      disabled:cursor-not-allowed
                      cursor-pointer
                    "
                  >
                    <span>→</span>
                  </button>
                </div>
              )}

              {/* INFO JUMLAH PRODUK */}

              <div className="text-center mt-4">
                <p className="font-poppins text-[11px] text-[#2a2a2a]/60">
                  {t.showing(
                    (page - 1) * PRODUCTS_PER_PAGE + 1,
                    Math.min(page * PRODUCTS_PER_PAGE, filteredProducts.length),
                    filteredProducts.length
                  )}
                </p>
              </div>
            </>
          )}
        </section>
      </FadeIn>
    </div>
  );
}