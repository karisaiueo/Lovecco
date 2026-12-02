"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, CheckCircle2, Flower2, Loader2 } from "lucide-react";

import FadeIn from "./components/layout/FadeIn";
import Navbar from "./components/layout/navbar";
import Footer from "./components/layout/footer";
import { useLang } from "./lib/lang";

import Login from "./components/sections/login";
import Cart from "./components/sections/cart";
import Checkout from "./components/sections/checkout";
import AboutUsPage from "./components/sections/about";
import Contact from "./components/sections/contact";
import Collection from "./components/sections/collection";
import BuyNow from "./components/sections/buynow";
import ProductDetail from "./components/sections/product-detail";
import Reviews from "./components/sections/reviews";
import Notifications from "./components/user/notifications";

import Button from "./components/ui/Button";

type NavTabType =
  | "home"
  | "collection"
  | "about"
  | "login"
  | "cart"
  | "checkout"
  | "notifications"
  | "contact"
  | "buynow"
  | "detail";

type TabType = NavTabType | "reviews";

const dict = {
  id: {
    heroLeft: ["LET US TURN YOUR", "VISION INTO", "BEAUTIFUL BLOOMS"],
    heroRight: ["SPECIAL MOMENT", "BEAUTY TO EVERY", "BRING A LITTLE"],
    heroMobile: "EVERY BLOOM HAS A STORY",
    heroAlt: "Pink Lilies Hero",
    discoverStory: "Temukan Cerita Kami",
    orderFlowers: "Pesan Bunga",
    findYourFlowers: "Temukan Bunga Anda",
    fycLines: ["Sesuatu untuk", "setiap suasana."],
    findDesc:
      "Mulai dari momen yang ingin Anda rayakan, lalu temukan buket yang terasa tepat untuk momen tersebut.",
    exploreAll: "Jelajahi semua bunga",
    loadingFlowers: "Memuat bunga...",
    ourFavorites: "Favorit Kami",
    bestSeller: ["Koleksi", "Terlaris"],
    bestSellerDesc:
      "Temukan aransemen bunga yang paling dicintai, dipilih dengan cermat untuk membuat setiap momen istimewa terasa semakin indah.",
    loadingProducts: "Memuat produk...",
    floralFallback: "Aransemen bunga yang indah",
    addToCart: "+ Tambah ke Keranjang",
    outOfStock: "Stok habis",
    theLoveccoWay: "Cara Lovecco",
    thoughtful: ["Penuh perhatian", "dari awal hingga akhir."],
    loveccoDesc:
      "Kami menjaga pengalaman tetap sederhana, sementara setiap detail kecil diperhatikan — dari memilih bunga hingga cara bunga disiapkan untuk Anda.",
    expCurated: "Kurasi",
    curatedDesc: "Aransemen dipilih untuk berbagai suasana dan momen.",
    expFresh: "Segar",
    freshDesc: "Bunga disiapkan dengan perhatian pada kualitas dan detail.",
    expFlexible: "Fleksibel",
    flexibleDesc: "Pilih aransemen siap pakai atau rangkai milik Anda sendiri.",
    expEasy: "Mudah",
    easyDesc: "Cara yang jelas dan sederhana untuk memesan bunga secara online.",
    featuredFlower: "Bunga Unggulan",
    flowerInspiration: "Inspirasi Bunga",
    bloom: ["Sedikit Inspirasi", "Dari Bunga"],
    bloomDesc:
      "Tidak yakin harus mulai dari mana? Jelajahi beberapa pilihan bunga yang dipilih karena karakter, keindahan, dan perasaan yang dibawanya.",
    stayInTouch: "Tetap Terhubung",
    tellUs: ["Sampaikan", "pendapat Anda."],
    contactDesc:
      "Punya pertanyaan, saran, atau hal yang ingin Anda sampaikan kepada tim Lovecco? Tinggalkan pesan untuk kami.",
    contactNote: "Pesan Anda langsung diterima oleh tim Lovecco.",
    contactSuccess: "Pesan Anda telah terkirim. Terima kasih!",
    fieldName: "Nama",
    fieldEmail: "Email",
    fieldSubject: "Subjek",
    fieldMessage: "Pesan",
    phName: "Nama Anda",
    phEmail: "anda@contoh.com",
    phSubject: "Apa yang ingin Anda sampaikan?",
    phMessage: "Tulis pesan Anda di sini...",
    sending: "Mengirim...",
    sendMessage: "Kirim Pesan",
    errContactRequired: "Silakan isi nama, email, dan pesan Anda.",
    errContactEmail: "Silakan masukkan alamat email yang valid.",
    errSendFail: "Gagal mengirim pesan.",
    errServer: "Gagal terhubung ke server.",
  },
  en: {
    heroLeft: ["LET US TURN YOUR", "VISION INTO", "BEAUTIFUL BLOOMS"],
    heroRight: ["SPECIAL MOMENT", "BEAUTY TO EVERY", "BRING A LITTLE"],
    heroMobile: "EVERY BLOOM HAS A STORY",
    heroAlt: "Pink Lilies Hero",
    discoverStory: "Discover Our Story",
    orderFlowers: "Order Flowers",
    findYourFlowers: "Find Your Flowers",
    fycLines: ["Something for", "every feeling."],
    findDesc:
      "Start with the moment you want to celebrate, then discover a bouquet that feels right for it.",
    exploreAll: "Explore all flowers",
    loadingFlowers: "Loading flowers...",
    ourFavorites: "Our Favorites",
    bestSeller: ["Best Sellers"],
    bestSellerDesc:
      "Discover our most loved floral arrangements, carefully chosen to make every special moment feel even more beautiful.",
    loadingProducts: "Loading products...",
    floralFallback: "Beautiful floral arrangement",
    addToCart: "+ Add To Cart",
    outOfStock: "Out of stock",
    theLoveccoWay: "The Lovecco Way",
    thoughtful: ["Thoughtful from", "start to finish."],
    loveccoDesc:
      "We keep the experience simple, while every small detail is considered — from choosing your flowers to the way they are prepared for you.",
    expCurated: "Curated",
    curatedDesc: "Arrangements selected for different moods and moments.",
    expFresh: "Fresh",
    freshDesc: "Flowers prepared with attention to quality and detail.",
    expFlexible: "Flexible",
    flexibleDesc:
      "Choose a ready arrangement or build something of your own.",
    expEasy: "Easy",
    easyDesc: "A clear, simple way to order flowers online.",
    featuredFlower: "Featured Flower",
    flowerInspiration: "Flower Inspiration",
    bloom: ["A Little Bloom", "Inspiration"],
    bloomDesc:
      "Not sure where to start? Explore a few flowers chosen for their character, beauty, and the feeling they bring.",
    stayInTouch: "Stay in Touch",
    tellUs: ["Tell us what", "you think."],
    contactDesc:
      "Have a question, suggestion, or something you would like the Lovecco team to know? Leave us a message.",
    contactNote: "Your message goes directly to the Lovecco team.",
    contactSuccess: "Your message has been sent. Thank you!",
    fieldName: "Name",
    fieldEmail: "Email",
    fieldSubject: "Subject",
    fieldMessage: "Message",
    phName: "Your name",
    phEmail: "you@example.com",
    phSubject: "What would you like to tell us?",
    phMessage: "Write your message here...",
    sending: "Sending...",
    sendMessage: "Send Message",
    errContactRequired: "Please fill in your name, email, and message.",
    errContactEmail: "Please enter a valid email address.",
    errSendFail: "Failed to send message.",
    errServer: "Failed to connect to the server.",
  },
};

function TabPanel({
  tabKey,
  children,
}: {
  tabKey: string;
  children: React.ReactNode;
}) {
  return (
    <motion.main
      key={tabKey}
      initial={{
        opacity: 0,
        y: 15,
      }}
      animate={{
        opacity: 1,
        y: 0,
      }}
      exit={{
        opacity: 0,
        y: -15,
      }}
      transition={{
        duration: 0.3,
        ease: "easeInOut",
      }}
      className="pt-[60px] flex-1"
    >
      {children}
    </motion.main>
  );
}

function MainContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLang();
  const t = dict[lang];

  const activeTab =
    (searchParams.get("tab") as TabType) || "home";

  const productId = searchParams.get("product");

  const recommendationRef = useRef<HTMLDivElement>(null);

  interface ProductRow {
    id: string;
    product_number: number;
    name: string;
    short_description: string | null;
    description: string | null;
    price: number | string;
    image_url: string | null;
    stock: number | string;
    is_active: boolean;
    rating: number;
    rating_count: number;
    category_id: string | null;
    categories: { name: string } | null;
    created_at: string;
  }

  const [products, setProducts] = useState<ProductRow[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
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

        if (!cancelled) setProducts(data);
      } catch (error) {
        console.error("Gagal mengambil produk:", error);

        if (!cancelled) setProducts([]);
      } finally {
        if (!cancelled) setProductsLoading(false);
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const activeProducts = useMemo(
    () =>
      products.filter((product) => product.is_active !== false),
    [products]
  );

  const findFlowerProducts = useMemo(
    () => activeProducts.slice(0, 3),
    [activeProducts]
  );

  const bestSellerProducts = useMemo(
    () => activeProducts.slice(0, 4),
    [activeProducts]
  );

  const recommendationProducts = useMemo(
    () =>
      activeProducts.length >= 6
        ? activeProducts.slice(3, 6)
        : activeProducts.slice(0, 3),
    [activeProducts]
  );

  const formatPrice = (value: number | string) =>
    "Rp " + Number(value ?? 0).toLocaleString("id-ID");

  const openProduct = (id: string) => {
    if (!id) return;

    router.push(`/?tab=detail&product=${encodeURIComponent(id)}`);
  };

  const scrollRecommendations = (
    direction: "left" | "right"
  ) => {
    if (!recommendationRef.current) return;

    recommendationRef.current.scrollBy({
      left: direction === "right" ? 340 : -340,
      behavior: "smooth",
    });
  };

  const bestsellerRef = useRef<HTMLDivElement>(null);

  const scrollBestSeller = (
    direction: "left" | "right"
  ) => {
    if (!bestsellerRef.current) return;

    bestsellerRef.current.scrollBy({
      left: direction === "right" ? 340 : -340,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab, productId]);

  /*
   * ==========================================================
   * HANDLE TAB CHANGE
   * ==========================================================
   *
   * Kalau pindah ke detail, product ID harus ikut.
   *
   * Contoh:
   * /?tab=detail&product=abc123
   *
   * Kalau pindah ke tab lain:
   * /?tab=collection
   *
   */
  const handleTabChange = (tab: TabType) => {
    if (tab === "detail" && productId) {
      router.push(
        `/?tab=detail&product=${encodeURIComponent(productId)}`
      );
      return;
    }

    router.push(`/?tab=${tab}`);
  };

  /*
   * Navbar dan Footer tidak mempunyai tab Reviews.
   * Jadi Reviews tetap menggunakan layout detail.
   */
  const layoutActiveTab: NavTabType =
    activeTab === "reviews" ? "detail" : activeTab;

  const handleAddCart = (product: ProductRow) => {
    if (Number(product.stock ?? 0) <= 0) {
      return;
    }

    const cartItem = {
      cartId: `${product.id}-${Date.now()}`,
      id: product.id,
      name: product.name,
      category: product.short_description ?? product.description ?? "",
      price: Number(product.price ?? 0),
      quantity: 1,
      image: product.image_url ?? "",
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

    handleTabChange("cart");
  };

  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactSubject, setContactSubject] = useState("");
  const [contactMessage, setContactMessage] = useState("");
  const [contactSending, setContactSending] = useState(false);
  const [contactError, setContactError] = useState("");
  const [contactSuccess, setContactSuccess] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError("");
    setContactSuccess(false);

    const name = contactName.trim();
    const email = contactEmail.trim().toLowerCase();
    const messageBody = contactMessage.trim();
    const fullMessage = contactSubject.trim()
      ? `${contactSubject.trim()}\n\n${messageBody}`
      : messageBody;

    if (!name || !email || !messageBody) {
      setContactError(t.errContactRequired);
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setContactError(t.errContactEmail);
      return;
    }

    setContactSending(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name,
          email,
          message: fullMessage,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setContactError(data.message || t.errSendFail);
        return;
      }

      setContactName("");
      setContactEmail("");
      setContactSubject("");
      setContactMessage("");
      setContactSuccess(true);
    } catch {
      setContactError(t.errServer);
    } finally {
      setContactSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFCF2] text-[#2a2a2a] font-poppins overflow-x-hidden flex flex-col justify-between">

      {/* ======================================================
          NAVBAR
      ====================================================== */}

      <Navbar
        activeTab={layoutActiveTab}
        onTabChange={handleTabChange}
      />

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <AnimatePresence mode="wait">

        {/* ====================================================
            HOME
        ==================================================== */}

        {activeTab === "home" && (
          <TabPanel tabKey="home">

            {/* HERO */}

            <FadeIn>
              <section className="relative w-full max-w-[1280px] min-h-[500px] md:h-[720px] mx-auto px-4 sm:px-6 py-8 md:py-10 flex flex-col justify-between items-center text-center overflow-hidden">

                <h1 className="font-cormorant-garamond text-6xl md:text-6xl font-normal text-[#5A121D]">
                  LOVECCO
                </h1>

                <div className="relative w-full flex-1 flex items-center justify-center my-4">

                  {/* LEFT TEXT */}

                  <div className="hidden md:block absolute left-4 lg:left-12 top-1/2 -translate-y-1/2 text-left max-w-[220px] z-10">
                    <h2 className="font-cormorant-garamond text-xl lg:text-2xl font-light leading-snug tracking-widest text-[#5A121D]">
                      {t.heroLeft.map((line, i) => (
                        <React.Fragment key={i}>
                          {line}
                          {i < t.heroLeft.length - 1 && <br />}
                        </React.Fragment>
                      ))}
                    </h2>
                  </div>

                  <div className="w-full max-w-sm sm:max-w-lg md:max-w-xl lg:max-w-2xl flex justify-center items-center">
                    <img
                      src="landing/herolanding.png"
                      alt={t.heroAlt}
                      className="w-full max-h-[400px] sm:max-h-[480px] md:max-h-[570px] object-contain mx-auto drop-shadow-sm"
                    />
                  </div>

                  {/* RIGHT TEXT */}

                  <div className="hidden md:block absolute right-4 lg:right-12 top-1/2 -translate-y-1/2 text-right max-w-[240px] z-10">
                    <h2 className="font-cormorant-garamond text-xl lg:text-2xl font-light leading-snug tracking-widest text-[#5A121D]">
                      {t.heroRight.map((line, i) => (
                        <React.Fragment key={i}>
                          {line}
                          {i < t.heroRight.length - 1 && <br />}
                        </React.Fragment>
                      ))}
                    </h2>
                  </div>

                  {/* MOBILE TEXT */}

                  <div className="block md:hidden text-center mt-2">
                    <p className="font-cormorant-garamond text-xs tracking-widest text-[#5A121D] font-light">
                      {t.heroMobile}
                    </p>
                  </div>

                </div>

                {/* BUTTON */}

                <div className="z-10 mb-2 flex flex-col sm:flex-row justify-center items-center gap-4 w-full mx-auto">

                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => handleTabChange("about")}
                    className="w-full max-w-[340px]"
                  >
                    {t.discoverStory}
                  </Button>

                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => handleTabChange("collection")}
                    className="w-full max-w-[340px]"
                  >
                    {t.orderFlowers}
                  </Button>

                </div>

              </section>
            </FadeIn>

            {/* ==================================================
                FIND YOUR FLOWERS
            ================================================== */}

            <section className="w-full bg-[#F5EFE0]/70">

              <FadeIn>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-14">

                  <div className="grid grid-cols-1 lg:grid-cols-[0.75fr_1.25fr] gap-7 lg:gap-10 items-center">

                    {/* TEXT */}

                    <div>

                      <span className="font-poppins text-[12px] uppercase tracking-[0.22em] text-[#2a2a2a]">
                        {t.findYourFlowers}
                      </span>

                      <h2 className="font-cormorant-garamond text-4xl md:text-[42px] text-[#5A121D] font-normal leading-tight mt-2">
                        {t.fycLines[0]}
                        <br />
                        {t.fycLines[1]}
                      </h2>

                      <p className="font-poppins text-xs md:text-sm text-[#2a2a2a] leading-relaxed mt-4 max-w-sm">
                        {t.findDesc}
                      </p>

                      <button
                        type="button"
                        onClick={() => handleTabChange("collection")}
                        className="mt-5 inline-flex items-center gap-2 font-poppins text-[10px] uppercase tracking-[0.16em] text-[#5A121D] border-b border-[#5A121D]/40 pb-1 hover:border-[#5A121D] transition cursor-pointer"
                      >
                        {t.exploreAll}
                        <ArrowRight size={12} />
                      </button>

                    </div>

                    {/* FLOWER CARDS */}

                    <div className="grid grid-cols-2 gap-4 items-center">

                      {productsLoading || findFlowerProducts.length === 0 ? (
                        <div className="col-span-2 flex items-center justify-center h-[250px] md:h-[330px] rounded-[7px] bg-[#EAE1D0]/50">
                          <span className="font-poppins text-xs text-[#5A121D]">
                            {t.loadingFlowers}
                          </span>
                        </div>
                      ) : (
                        <>
                          {/* FEATURED PRODUCT */}

                          <button
                            type="button"
                            onClick={() =>
                              openProduct(findFlowerProducts[0].id)
                            }
                            className="group relative h-[250px] md:h-[330px] rounded-[7px] overflow-hidden text-left cursor-pointer"
                          >
                            {findFlowerProducts[0].image_url ? (
                              <img
                                src={findFlowerProducts[0].image_url}
                                alt={findFlowerProducts[0].name}
                                className="w-full h-full object-cover transition duration-700 group-hover:scale-105"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-[#EAE1D0] text-[#5A121D]/15">
                                <Flower2 size={46} strokeWidth={1} />
                              </div>
                            )}

                            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

                            <div className="absolute left-5 right-5 bottom-5 text-white">
                              <span className="font-poppins text-[9px] uppercase tracking-[0.18em] text-white/75">
                                {formatPrice(findFlowerProducts[0].price)}
                              </span>

                              <h3 className="font-cormorant-garamond text-2xl md:text-[28px] mt-1">
                                {findFlowerProducts[0].name}
                              </h3>

                              <p className="font-poppins text-[10px] text-white/85 mt-1 line-clamp-1 break-words">
                                {findFlowerProducts[0].short_description ||
                                  t.floralFallback}
                              </p>
                            </div>
                          </button>

                          {/* RIGHT */}

                          <div className="grid grid-rows-2 gap-4">

                            {findFlowerProducts.slice(1).map((product) => (
                              <button
                                key={product.id}
                                type="button"
                                onClick={() => openProduct(product.id)}
                                className="group relative h-[205px] md:h-[255px] rounded-[7px] overflow-hidden text-left cursor-pointer"
                              >
                                {product.image_url ? (
                                  <img
                                    src={product.image_url}
                                    alt={product.name}
                                    className="w-full h-full object-cover transition duration-700 group-hover:scale-105"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center bg-[#EAE1D0] text-[#5A121D]/15">
                                    <Flower2 size={46} strokeWidth={1} />
                                  </div>
                                )}

                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

                                <div className="absolute left-4 bottom-4 text-white">
                                  <span className="font-poppins text-[9px] uppercase tracking-[0.16em] text-white/75">
                                    {formatPrice(product.price)}
                                  </span>

                                  <h3 className="font-cormorant-garamond text-2xl mt-1">
                                    {product.name}
                                  </h3>

                                  <p className="font-poppins text-[10px] text-white/85 mt-1 line-clamp-1 break-words">
                                    {product.short_description ||
                                      t.floralFallback}
                                  </p>
                                </div>
                              </button>
                            ))}

                          </div>
                        </>
                      )}

                    </div>

                  </div>

                </div>

              </FadeIn>

            </section>

            {/* ==================================================
                BEST SELLER
            ================================================== */}

            <FadeIn>

              <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-20">

                <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4 lg:gap-5 items-center">

                  {/* LEFT */}

                  <div className="lg:pr-2">

                    <span className="font-poppins text-[11px] uppercase tracking-[0.22em] text-[#2a2a2a]">
                      {t.ourFavorites}
                    </span>

                    <h2 className="font-cormorant-garamond text-6xl md:text-7xl text-[#5A121D] font-normal leading-[0.92] mt-3">
                      {t.bestSeller.map((line, i) => (
                        <React.Fragment key={i}>
                          {line}
                          {i < t.bestSeller.length - 1 && <br />}
                        </React.Fragment>
                      ))}
                    </h2>

                    <p className="font-poppins text-sm text-[#2a2a2a] leading-relaxed mt-6 max-w-[300px]">
                      {t.bestSellerDesc}
                    </p>

                    <div className="flex items-center gap-3 mt-9">

                      <button
                        type="button"
                        onClick={() => scrollBestSeller("left")}
                        className="w-11 h-11 rounded-full border border-[#E8E2D5] text-[#5A121D] flex items-center justify-center hover:bg-[#EAE1D0] transition cursor-pointer"
                      >
                        ←
                      </button>

                      <button
                        type="button"
                        onClick={() => scrollBestSeller("right")}
                        className="w-11 h-11 rounded-full border border-[#E8E2D5] text-[#5A121D] flex items-center justify-center hover:bg-[#EAE1D0] transition cursor-pointer"
                      >
                        →
                      </button>

                    </div>

                  </div>

                  {/* RIGHT */}

                  <div
                    ref={bestsellerRef}
                    className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-hide"
                    style={{
                      scrollbarWidth: "none",
                      msOverflowStyle: "none",
                    }}
                  >

                    {productsLoading || bestSellerProducts.length === 0 ? (

                      <div className="min-w-[280px] sm:min-w-[300px] md:min-w-[320px] snap-start flex items-center justify-center h-[420px] rounded-[7px] bg-[#F0EBDC]/50">
                        <span className="font-poppins text-xs text-[#5A121D]">
                          {t.loadingProducts}
                        </span>
                      </div>

                    ) : bestSellerProducts.map((product) => (

                      <div
                        key={product.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openProduct(product.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openProduct(product.id);
                          }
                        }}
                        className="min-w-[280px] sm:min-w-[300px] md:min-w-[320px] snap-start flex flex-col cursor-pointer group"
                      >

                        <div className="relative w-full aspect-[0.9/1] bg-white overflow-hidden mb-4 border border-[#E8E2D5] shadow-sm rounded-[7px]">

                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="w-full h-full object-cover transition duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-[#EAE1D0] text-[#5A121D]/15">
                              <Flower2 size={46} strokeWidth={1} />
                            </div>
                          )}

                          {Number(product.stock ?? 0) <= 0 && (
                            <span className="absolute left-3 top-3 rounded-full bg-[#991B1B] px-2.5 py-1 font-poppins text-[9px] font-semibold uppercase tracking-wider text-white shadow">
                              {t.outOfStock}
                            </span>
                          )}

                        </div>

                        <div className="w-full flex justify-between items-start gap-4 px-1">

                          <div>

                            {product.rating_count > 0 ? (
                              <p className="font-poppins text-[10px] text-[#8C8176]">
                                ★ {Number(product.rating).toFixed(1)} (
                                {product.rating_count})
                              </p>
                            ) : (
                              <p className="font-poppins text-[10px] text-[#8C8176]">
                                ★ — / 5
                              </p>
                            )}

                            <h3 className="font-poppins text-xl md:text-2xl text-[#5A121D] mt-0.5">
                              {product.name}
                            </h3>

                            <p className="font-poppins text-xs md:text-[13px] text-[#2a2a2a] mt-1.5 leading-relaxed max-w-[230px]">
                              {product.short_description ||
                                t.floralFallback}
                            </p>

                          </div>

                          <span className="font-poppins text-xs md:text-sm font-medium text-[#5A121D] whitespace-nowrap">
                            {formatPrice(product.price)}
                          </span>

                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          fullWidth
                          disabled={Number(product.stock ?? 0) <= 0}
                          className="mt-4"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleAddCart(product);
                          }}
                        >
                          {Number(product.stock ?? 0) <= 0
                            ? t.outOfStock
                            : t.addToCart}
                        </Button>

                      </div>

                    ))}

                  </div>

                </div>

              </section>

            </FadeIn>

            {/* ==================================================
                LOVECCO EXPERIENCE
            ================================================== */}

            <section className="w-full bg-[#EAE1D0]/55 border-y border-[#E8E2D5]">

              <FadeIn>

                <div className="w-full">

                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_0.9fr]">

                    {/* LEFT */}

                    <div className="px-4 sm:px-6 lg:px-12 xl:px-20 py-12 md:py-16">

                      <span className="font-poppins text-[10px] uppercase tracking-[0.22em] text-[#2a2a2a]">
                        {t.theLoveccoWay}
                      </span>

                      <h2 className="font-cormorant-garamond text-4xl md:text-5xl text-[#5A121D] font-normal leading-tight mt-2">
                        {t.thoughtful.map((line, i) => (
                          <React.Fragment key={i}>
                            {line}
                            {i < t.thoughtful.length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </h2>

                      <p className="font-poppins text-xs md:text-sm text-[#2a2a2a] leading-relaxed mt-5 max-w-xl">
                        {t.loveccoDesc}
                      </p>

                    </div>

                    {/* RIGHT */}

                    <div className="grid grid-cols-2 bg-[#FFFBEF]/70 border-t lg:border-t-0 lg:border-l border-[#E8E2D5]">

                      <div className="p-5 md:p-7 border-r border-b border-[#E8E2D5]">

                        <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
                          {t.expCurated}
                        </p>

                        <p className="font-poppins text-[10px] md:text-xs text-[#2a2a2a] mt-2 leading-relaxed">
                          {t.curatedDesc}
                        </p>

                      </div>

                      <div className="p-5 md:p-7 border-b border-[#E8E2D5]">

                        <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
                          {t.expFresh}
                        </p>

                        <p className="font-poppins text-[10px] md:text-xs text-[#2a2a2a] mt-2 leading-relaxed">
                          {t.freshDesc}
                        </p>

                      </div>

                      <div className="p-5 md:p-7 border-r border-[#E8E2D5]">

                        <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
                          {t.expFlexible}
                        </p>

                        <p className="font-poppins text-[10px] md:text-xs text-[#2a2a2a] mt-2 leading-relaxed">
                          {t.flexibleDesc}
                        </p>

                      </div>

                      <div className="p-5 md:p-7">

                        <p className="font-cormorant-garamond text-2xl text-[#5A121D]">
                          {t.expEasy}
                        </p>

                        <p className="font-poppins text-[10px] md:text-xs text-[#2a2a2a] mt-2 leading-relaxed">
                          {t.easyDesc}
                        </p>

                      </div>

                    </div>

                  </div>

                </div>

              </FadeIn>

            </section>

            {/* ==================================================
                FLOWER RECOMMENDATIONS
            ================================================== */}

            <FadeIn>

              <section className="w-full bg-[#FFFCF2]">

                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 md:py-16">

                  <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 lg:gap-14 items-center">

                    {/* FEATURED FLOWER */}

                    <div className="relative">

                      {recommendationProducts.length > 0 ? (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            openProduct(recommendationProducts[0].id)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openProduct(recommendationProducts[0].id);
                            }
                          }}
                          className="relative h-[420px] md:h-[500px] rounded-[7px] overflow-hidden cursor-pointer group"
                        >

                          {recommendationProducts[0].image_url ? (
                            <img
                              src={recommendationProducts[0].image_url}
                              alt={recommendationProducts[0].name}
                              className="w-full h-full object-cover transition duration-700 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-[#EAE1D0] text-[#5A121D]/15">
                              <Flower2 size={46} strokeWidth={1} />
                            </div>
                          )}

                          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

                          <div className="absolute left-6 bottom-6 text-white">

                            <span className="font-poppins text-[9px] uppercase tracking-[0.2em] text-white/75">
                              {t.featuredFlower}
                            </span>

                            <h3 className="font-cormorant-garamond text-4xl md:text-5xl mt-1">
                              {recommendationProducts[0].name}
                            </h3>

                            <p className="font-poppins text-[11px] text-white/85 mt-1 line-clamp-2 break-words">
                              {recommendationProducts[0].short_description ||
                                t.floralFallback}
                            </p>

                          </div>

                        </div>
                      ) : (
                        <div className="relative h-[420px] md:h-[500px] rounded-[7px] overflow-hidden bg-[#F0EBDC]/50 flex items-center justify-center">
                          <span className="font-poppins text-xs text-[#5A121D]">
                            {t.loadingFlowers}
                          </span>
                        </div>
                      )}

                    </div>

                    {/* CONTENT */}

                    <div>

                      <span className="font-poppins text-[10px] uppercase tracking-[0.22em] text-[#2a2a2a]">
                        {t.flowerInspiration}
                      </span>

                      <h2 className="font-cormorant-garamond text-4xl md:text-5xl text-[#5A121D] font-normal leading-tight mt-2">
                        {t.bloom.map((line, i) => (
                          <React.Fragment key={i}>
                            {line}
                            {i < t.bloom.length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </h2>

                      <p className="font-poppins text-xs md:text-sm text-[#2a2a2a] leading-relaxed mt-4 max-w-md">
                        {t.bloomDesc}
                      </p>

                      {/* FLOWER LIST */}

                      <div className="mt-8 border-t border-[#E8E2D5]">

                        {recommendationProducts.map((flower) => (

                            <button
                              key={flower.id}
                              type="button"
                              onClick={() => openProduct(flower.id)}
                              className="w-full text-left py-5 border-b border-[#E8E2D5] group cursor-pointer"
                            >

                              <div className="flex items-center gap-4">

                                <span className="font-poppins text-[9px] text-[#2a2a2a] w-5">
                                  {String(
                                    flower.product_number || 0
                                  ).padStart(2, "0")}
                                </span>

                                <div className="w-14 h-14 rounded-[5px] overflow-hidden shrink-0">

                                  {flower.image_url ? (
                                    <img
                                      src={flower.image_url}
                                      alt={flower.name}
                                      className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-[#EAE1D0] text-[#5A121D]/15">
                                      <Flower2 size={20} strokeWidth={1} />
                                    </div>
                                  )}

                                </div>

                                <div className="flex-1 min-w-0">

                                  <h3 className="font-cormorant-garamond text-2xl text-[#5A121D]">
                                    {flower.name}
                                  </h3>

                                  <p className="font-poppins text-[10px] text-[#2a2a2a] mt-0.5 line-clamp-1 break-words">
                                    {flower.short_description ||
                                      t.floralFallback}
                                  </p>

                                </div>

                                <ArrowRight
                                  size={15}
                                  className="text-[#5A121D] opacity-40 group-hover:opacity-100 group-hover:translate-x-1 transition"
                                />

                              </div>

                            </button>

                          )
                        )}

                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleTabChange("collection")
                        }
                        className="mt-6 inline-flex items-center gap-2 font-poppins text-[10px] uppercase tracking-[0.16em] text-[#5A121D] border-b border-[#5A121D]/40 pb-1 hover:border-[#5A121D] transition cursor-pointer"
                      >
                        {t.exploreAll}
                        <ArrowRight size={12} />
                      </button>

                    </div>

                  </div>

                </div>

              </section>

            </FadeIn>

            {/* ==================================================
                CONTACT
            ================================================== */}

            <section className="w-full bg-[#F5EFE0]/70">

              <FadeIn>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-20">

                  <div className="grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-8 lg:gap-16 items-stretch">

                    <div className="flex flex-col justify-between">

                      <div>

                        <span className="font-poppins text-[10px] uppercase tracking-[0.22em] text-[#2a2a2a]">
                          {t.stayInTouch}
                        </span>

                        <h2 className="font-cormorant-garamond text-4xl md:text-5xl text-[#5A121D] font-normal leading-tight mt-2">
                          {t.tellUs.map((line, i) => (
                            <React.Fragment key={i}>
                              {line}
                              {i < t.tellUs.length - 1 && <br />}
                            </React.Fragment>
                          ))}
                        </h2>

                        <p className="font-poppins text-xs md:text-sm text-[#2a2a2a] leading-relaxed mt-5 max-w-sm">
                          {t.contactDesc}
                        </p>

                      </div>

                      <div className="mt-8 md:mt-10 border-l-2 border-[#D8B4B4] pl-4 max-w-sm">

                        <p className="font-cormorant-garamond text-xl md:text-2xl text-[#5A121D]">
                          {t.contactNote}
                        </p>

                      </div>

                    </div>

                    <form
                      onSubmit={handleContactSubmit}
                      className="bg-[#FFFBEF] border border-[#E8E2D5] rounded-[7px] p-5 sm:p-7 md:p-8 shadow-sm"
                    >

                      {contactSuccess && (
                        <div className="flex items-center gap-2 rounded-[7px] border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-800 mb-4">
                          <CheckCircle2 size={15} />
                          {t.contactSuccess}
                        </div>
                      )}

                      {contactError && (
                        <div className="rounded-[7px] border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 mb-4">
                          {contactError}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                        <div>

                          <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-2">
                            {t.fieldName}
                          </label>

                          <input
                            type="text"
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder={t.phName}
                            className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-[7px] px-4 py-3 text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D] transition"
                            required
                          />

                        </div>

                        <div>

                          <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-2">
                            {t.fieldEmail}
                          </label>

                          <input
                            type="email"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            placeholder={t.phEmail}
                            className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-[7px] px-4 py-3 text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D] transition"
                            required
                          />

                        </div>

                        <div className="sm:col-span-2">

                          <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-2">
                            {t.fieldSubject}
                          </label>

                          <input
                            type="text"
                            value={contactSubject}
                            onChange={(e) => setContactSubject(e.target.value)}
                            placeholder={t.phSubject}
                            className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-[7px] px-4 py-3 text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D] transition"
                          />

                        </div>

                        <div className="sm:col-span-2">

                          <label className="block font-poppins text-[10px] uppercase tracking-wider text-[#2a2a2a] mb-2">
                            {t.fieldMessage}
                          </label>

                          <textarea
                            rows={6}
                            value={contactMessage}
                            onChange={(e) => setContactMessage(e.target.value)}
                            placeholder={t.phMessage}
                            className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-[7px] px-4 py-3 text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D] resize-none transition"
                            required
                          />

                        </div>

                      </div>

                      <div className="flex justify-end mt-5">

                        <Button
                          type="submit"
                          variant="primary"
                          size="md"
                          disabled={contactSending}
                        >
                          {contactSending ? (
                            <>
                              <Loader2 size={13} className="animate-spin" />
                              {t.sending}
                            </>
                          ) : (
                            <>
                              {t.sendMessage}
                              <ArrowRight size={13} />
                            </>
                          )}
                        </Button>

                      </div>

                    </form>

                  </div>

                </div>

              </FadeIn>

            </section>

          </TabPanel>
        )}

        {/* ====================================================
            COLLECTION
        ==================================================== */}

        {activeTab === "collection" && (
          <TabPanel tabKey="collection">
            <Collection />
          </TabPanel>
        )}

        {/* ====================================================
            PRODUCT DETAIL
        ==================================================== */}

        {activeTab === "detail" && (
          <TabPanel tabKey="detail">
            <ProductDetail />
          </TabPanel>
        )}

        {/* ====================================================
            REVIEWS
        ==================================================== */}

        {activeTab === "reviews" && (
          <TabPanel tabKey="reviews">
            <Reviews />
          </TabPanel>
        )}

        {/* ====================================================
            ABOUT
        ==================================================== */}

        {activeTab === "about" && (
          <TabPanel tabKey="about">
            <AboutUsPage />
          </TabPanel>
        )}

        {/* ====================================================
            LOGIN
        ==================================================== */}

        {activeTab === "login" && (
          <TabPanel tabKey="login">
            <Login />
          </TabPanel>
        )}

        {/* ====================================================
            CART
        ==================================================== */}

        {activeTab === "cart" && (
          <TabPanel tabKey="cart">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
              <Cart />
            </div>
          </TabPanel>
        )}

        {/* ====================================================
            CHECKOUT
        ==================================================== */}

        {activeTab === "checkout" && (
          <TabPanel tabKey="checkout">
            <Checkout />
          </TabPanel>
        )}

        {/* ====================================================
            BUY NOW
        ==================================================== */}

        {activeTab === "buynow" && (
          <TabPanel tabKey="buynow">
            <BuyNow />
          </TabPanel>
        )}

        {/* ====================================================
            NOTIFICATIONS
        ==================================================== */}

        {activeTab === "notifications" && (
          <TabPanel tabKey="notifications">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
              <Notifications />
            </div>
          </TabPanel>
        )}

        {/* ====================================================
            CONTACT
        ==================================================== */}

        {activeTab === "contact" && (
          <TabPanel tabKey="contact">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
              <Contact />
            </div>
          </TabPanel>
        )}

      </AnimatePresence>

      {/* ======================================================
          FOOTER
      ====================================================== */}

      {activeTab !== "login" && (
        <Footer
          activeTab={layoutActiveTab}
          onTabChange={handleTabChange}
        />
      )}

    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <MainContent />
    </Suspense>
  );
}