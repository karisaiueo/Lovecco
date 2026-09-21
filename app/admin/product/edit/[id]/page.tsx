"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Star,
  Upload,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";

import Sidebar from "../../../components/sidebar";
import Navbar from "../../../components/navbar";
import { useLang } from "../../../../lib/lang";
import {
  DEFAULT_READY_FORM,
  getReadyFormConfig,
} from "../../../../lib/ready-form";

type SizeRow = {
  id: string;
  name: string;
  quantity: string;
  price: string;
  stock: string;
};

type Product = {
  id: string;
  name: string;
  short_description: string | null;
  description: string | null;
  price: number;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  sizes?: Array<{
    id: string;
    name: string;
    quantity: number;
    stock: number;
    price: number;
    sort_order: number;
  }>;
};

const createId = () => Math.random().toString(36).slice(2, 10);

const formatRupiah = (value: string | number) => {
  const number = Number(value) || 0;
  return `Rp ${number.toLocaleString("id-ID")}`;
};

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const { lang } = useLang();

  const dict = {
    id: {
      navbarTitle: "Edit Produk",
      backToInventory: "Kembali ke Inventory",
      cancel: "Batal",
      saving: "Menyimpan...",
      saveChanges: "Simpan Perubahan",
      loadingProduct: "Memuat produk...",
      imagePreviewAlt: "Pratinjau produk",
      imagePreviewLabel: "Pratinjau gambar produk",
      imageUrlLabel: "URL Gambar Produk *",
      uploading: "Mengunggah...",
      uploadFile: "Upload File",
      imageUrlHint:
        "Boleh tempel URL atau upload file gambar (maks 5 MB). Hasil upload otomatis terisi ke URL di atas.",
      ratingFromReviews: "Rating dari ulasan pelanggan",
      shortDescriptionLabel: "Deskripsi Singkat *",
      shortDescriptionPlaceholder:
        "Kalimat singkat untuk kartu produk (mis. Buket mawar segar untuk momen spesial).",
      shortDescriptionRequired: "Deskripsi singkat wajib diisi.",
      detailedDescriptionLabel: "Deskripsi Detail *",
      descriptionPlaceholder:
        "Deskripsikan buket, bunga, dan presentasi keseluruhan...",
      descriptionRequired: "Deskripsi detail wajib diisi.",
      statusActive: "Aktif",
      statusInactive: "Nonaktif",
      sizeLabel: "Ukuran",
      sizeNameHeader: "Nama ukuran",
      stemsHeader: "Tangkan",
      priceHeader: "Harga",
      stockHeader: "Stok",
      stockRequired:
        "Stok setiap size wajib berupa bilangan bulat tidak negatif.",
      cardFollowsReadyForm: "Mengikuti Ready Form",
      cardUseLabel: "Gunakan Card",
      cardHint: "Pilihan card tersedia di Product Detail.",
      reviewsTitle: "Ulasan",
      reviewsSubtitle:
        "Rating dan ulasan berasal dari pelanggan setelah produk menerima pesanan.",
      noReviewsYet: "Belum ada ulasan",
      basedOnReviews: "Berdasarkan 0 ulasan pelanggan",
      youMayAlsoAdore: "Anda Mungkin Juga Menyukai",
      productDetailHint:
        "Produk serupa akan ditampilkan otomatis pada halaman detail produk.",
      recommendationNote:
        "Rekomendasi tidak perlu dipilih secara manual. Sistem akan menampilkan produk lain yang memiliki kategori atau jenis bunga yang serupa dengan produk ini.",
      invalidFileType: "Tipe file harus berupa gambar (jpg, png, webp, gif).",
      maxFileSize: "Ukuran gambar maksimal 5 MB.",
      errorUploadPrefix: "Gagal mengunggah gambar: ",
      genericError: "Terjadi kesalahan.",
      imageUploadSuccess: "Gambar berhasil diunggah.",
      errorUploading: "Terjadi kesalahan saat mengunggah gambar.",
      nameRequired: "Nama produk wajib diisi.",
      imageRequired: "Gambar produk wajib diisi.",
      sizesRequired:
        "Standard, Deluxe, dan Premium wajib diisi dengan jumlah tangkai dan harga.",
      apiNotJson: "Response API product bukan JSON.",
      errorLoadProduct: "Gagal mengambil data produk.",
      serverNotJson: "Response server bukan JSON.",
      errorUpdateProduct: "Gagal memperbarui produk.",
      updateSuccess: "Produk berhasil diperbarui.",
      errorUpdating: "Terjadi kesalahan saat memperbarui produk.",
    },
    en: {
      navbarTitle: "Edit Product",
      backToInventory: "Back to Inventory",
      cancel: "Cancel",
      saving: "Saving...",
      saveChanges: "Save Changes",
      loadingProduct: "Loading product...",
      imagePreviewAlt: "Product preview",
      imagePreviewLabel: "Product image preview",
      imageUrlLabel: "Product Image URL *",
      uploading: "Uploading...",
      uploadFile: "Upload File",
      imageUrlHint:
        "You may paste a URL or upload an image file (max 5 MB). The upload result is automatically filled into the URL above.",
      ratingFromReviews: "Rating from customer reviews",
      shortDescriptionLabel: "Short Description *",
      shortDescriptionPlaceholder:
        "A short phrase for the product card (e.g. A fresh rose bouquet for a special moment).",
      shortDescriptionRequired: "Short description is required.",
      detailedDescriptionLabel: "Detailed Description *",
      descriptionPlaceholder:
        "Describe the bouquet, flowers, and overall presentation...",
      descriptionRequired: "Detailed description is required.",
      statusActive: "Active",
      statusInactive: "Inactive",
      sizeLabel: "Size",
      sizeNameHeader: "Size name",
      stemsHeader: "Stems",
      priceHeader: "Price",
      stockHeader: "Stock",
      stockRequired:
        "Stock for each size must be a non-negative whole number.",
      cardFollowsReadyForm: "Follows Ready Form",
      cardUseLabel: "Use Card",
      cardHint: "Card options are available in Product Detail.",
      reviewsTitle: "Reviews",
      reviewsSubtitle:
        "Ratings and reviews will come from customers after the product receives orders.",
      noReviewsYet: "No reviews yet",
      basedOnReviews: "Based on 0 customer reviews",
      youMayAlsoAdore: "You May Also Adore",
      productDetailHint:
        "Similar products will be displayed automatically on the product detail page.",
      recommendationNote:
        "Recommendations do not need to be selected manually. The system will display other products that have a similar category or flower type to this product.",
      invalidFileType: "The file must be an image (jpg, png, webp, gif).",
      maxFileSize: "Image size must not exceed 5 MB.",
      errorUploadPrefix: "Failed to upload image: ",
      genericError: "An error occurred.",
      imageUploadSuccess: "Image uploaded successfully.",
      errorUploading: "An error occurred while uploading the image.",
      nameRequired: "Product name is required.",
      imageRequired: "Product image is required.",
      sizesRequired:
        "Standard, Deluxe, and Premium must all be filled with a stem count and price.",
      apiNotJson: "Product API response is not JSON.",
      errorLoadProduct: "Failed to load product data.",
      serverNotJson: "Server response is not JSON.",
      errorUpdateProduct: "Failed to update product.",
      updateSuccess: "Product updated successfully.",
      errorUpdating: "An error occurred while updating the product.",
    },
  };

  const t = dict[lang];

  const productId = String(params.id);

  const [activeMenu, setActiveMenu] = useState("inventory");
  const [saving, setSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const [imageUrl, setImageUrl] = useState("");
  const [name, setName] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [cardPrice, setCardPrice] = useState(DEFAULT_READY_FORM.cardPrice);

  const [sizes, setSizes] = useState<SizeRow[]>([
    {
      id: createId(),
      name: "Standard",
      quantity: "3",
      price: "120000",
      stock: "0",
    },
    {
      id: createId(),
      name: "Deluxe",
      quantity: "6",
      price: "200000",
      stock: "0",
    },
    {
      id: createId(),
      name: "Premium",
      quantity: "12",
      price: "360000",
      stock: "0",
    },
  ]);

  useEffect(() => {
    async function loadProduct() {
      setLoadingData(true);

      try {
        const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
          cache: "no-store",
        });

        const text = await res.text();
        let json: any = {};

        try {
          json = text ? JSON.parse(text) : {};
        } catch {
          throw new Error(t.apiNotJson);
        }

        if (!res.ok) {
          throw new Error(json.error || t.errorLoadProduct);
        }

        const product: Product = json.data;

        setName(product.name ?? "");
        setShortDescription(product.short_description ?? "");
        setDescription(product.description ?? "");
        setImageUrl(product.image_url ?? "");
        setIsActive(Boolean(product.is_active));

        if (Array.isArray(product.sizes) && product.sizes.length > 0) {
          setSizes(
            product.sizes.map((size) => ({
              id: createId(),
              name: size.name,
              quantity: String(size.quantity),
              price: String(size.price),
              stock: String(size.stock ?? 0),
            }))
          );
        }
      } catch (error: any) {
        console.error("Gagal load product:", error);
        alert(error.message || t.errorLoadProduct);
        router.push("/admin");
      }
    }

    async function loadReadyForm() {
      try {
        const ready = await getReadyFormConfig();
        setCardPrice(ready.cardPrice);
      } catch (error) {
        console.error("Failed to load ready form:", error);
      }
    }

    if (productId) {
      Promise.all([loadProduct(), loadReadyForm()]).finally(() => {
        setLoadingData(false);
      });
    }
  }, [productId, router]);

  const lowestPrice = useMemo(() => {
    const valid = sizes
      .map((size) => Number(size.price))
      .filter((value) => value > 0);

    return valid.length ? Math.min(...valid) : 0;
  }, [sizes]);

  const updateSize = (id: string, field: keyof SizeRow, value: string) => {
    setSizes((current) =>
      current.map((size) =>
        size.id === id ? { ...size, [field]: value } : size
      )
    );
  };

  const handleUploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      alert(t.invalidFileType);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert(t.maxFileSize);
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        alert(t.errorUploadPrefix + (json.message || json.error || t.genericError));
        return;
      }

      setImageUrl(json.data?.url || "");
      alert(t.imageUploadSuccess);
    } catch (error) {
      console.error("Gagal upload image:", error);
      alert(t.errorUploading);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      alert(t.nameRequired);
      return;
    }

    if (!shortDescription.trim()) {
      alert(t.shortDescriptionRequired);
      return;
    }

    if (!description.trim()) {
      alert(t.descriptionRequired);
      return;
    }

    if (!imageUrl.trim()) {
      alert(t.imageRequired);
      return;
    }

    if (
      sizes.length !== 3 ||
      sizes.some(
        (size) =>
          !size.name.trim() ||
          Number(size.quantity) <= 0 ||
          Number(size.price) <= 0
      )
    ) {
      alert(t.sizesRequired);
      return;
    }

    if (
      sizes.some(
        (size) =>
          !Number.isInteger(Number(size.stock)) ||
          Number(size.stock) < 0
      )
    ) {
      alert(t.stockRequired);
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: name.trim(),
        short_description: shortDescription.trim(),
        description: description.trim() || null,
        price: lowestPrice,
        image_url: imageUrl.trim(),
        is_active: isActive,
        sizes: sizes.map((size, index) => ({
          name: size.name.trim(),
          quantity: Number(size.quantity),
          price: Number(size.price),
          stock: Number(size.stock),
          sort_order: index,
        })),
        cardEnabled: true,
        cardPrice,
      };

      const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let json: any = {};

      try {
        json = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(t.serverNotJson);
      }

      if (!res.ok) {
        throw new Error(json.error || t.errorUpdateProduct);
      }

      alert(t.updateSuccess);
      router.push("/admin");
    } catch (error: any) {
      console.error("Gagal update product:", error);
      alert(error.message || t.errorUpdating);
    } finally {
      setSaving(false);
    }
  };

  if (loadingData) {
    return (
      <div className="min-h-screen bg-[#FFFBEF] flex items-center justify-center text-[#5A121D] font-poppins">
        <div className="text-sm">{t.loadingProduct}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFBEF] text-[#2a2a2a] font-poppins flex flex-col md:flex-row overflow-hidden">
      <Sidebar activeMenu={activeMenu} setActiveMenu={setActiveMenu} />

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <div className="bg-[#FFFBEF]/90 backdrop-blur-md px-6 md:px-8 pt-4 md:pt-5 z-25 sticky top-0">
          <Navbar title={t.navbarTitle} />
        </div>

        <motion.main
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex-1 overflow-y-auto"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-16">
            <div className="flex items-center justify-between mb-7">
              <button
                type="button"
                onClick={() => router.push("/admin")}
                className="inline-flex items-center gap-2 font-poppins text-xs text-[#5A121D] hover:opacity-70 transition cursor-pointer"
              >
                <ArrowLeft size={14} />
                {t.backToInventory}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => router.push("/admin")}
                  className="px-4 py-2 rounded-xl border border-[#E8E2D5] text-xs text-[#5A121D] hover:bg-[#F5EFE0]/60 transition cursor-pointer"
                >
                  {t.cancel}
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#5A121D] text-white text-xs font-medium hover:bg-[#400c14] disabled:opacity-50 transition cursor-pointer"
                >
                  {saving ? t.saving : t.saveChanges}
                </button>
              </div>
            </div>

            <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">
              <div className="lg:col-span-5">
                <div className="w-full max-w-[520px] mx-auto aspect-[4/5] rounded-xl overflow-hidden bg-[#F0EBDC] border border-[#E8E2D5]">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={t.imagePreviewAlt}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-[#5A121D]/35">
                      <ImagePlus size={42} strokeWidth={1.2} />
                      <span className="font-poppins text-[10px] mt-3">
                        {t.imagePreviewLabel}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-3">
                  <label className="font-poppins text-[10px] font-semibold text-[#5A121D]">
                    {t.imageUrlLabel}
                  </label>

                  <input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full mt-1 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/45 outline-none focus:border-[#5A121D]/50"
                  />

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleUploadImage}
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#5A121D]/30 text-[#5A121D] text-[11px] font-medium hover:bg-[#F5EFE0]/60 disabled:opacity-50 transition cursor-pointer"
                  >
                    <Upload size={13} />
                    {uploading ? t.uploading : t.uploadFile}
                  </button>

                  <p className="mt-1.5 font-poppins text-[9px] text-[#8C8176]">
                    {t.imageUrlHint}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Red Roses"
                  className="font-cormorant-garamond text-4xl sm:text-5xl text-[#5A121D] leading-tight bg-transparent border-b border-transparent focus:border-[#E8E2D5] outline-none mt-3 pb-1"
                />

                <div className="flex items-center gap-4 mt-3">
                  <span className="font-poppins text-lg font-semibold text-[#5A121D]">
                    {formatRupiah(lowestPrice)}
                  </span>

                  <span className="inline-flex items-center gap-1 font-poppins text-xs text-[#8C8176]">
                    <Star size={13} />
                    {t.ratingFromReviews}
                  </span>
                </div>

                {/* SHORT DESCRIPTION */}

                <label className="block mt-5 max-w-xl">
                  <span className="font-poppins text-[10px] font-semibold text-[#5A121D]">
                    {t.shortDescriptionLabel}
                  </span>
                  <input
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder={t.shortDescriptionPlaceholder}
                    className="w-full mt-1 bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 font-poppins text-xs text-[#2a2a2a] placeholder:text-[#2a2a2a]/45 outline-none focus:border-[#5A121D]/50"
                  />
                </label>

                {/* DETAILED DESCRIPTION */}

                <label className="block mt-4 max-w-xl">
                  <span className="font-poppins text-[10px] font-semibold text-[#5A121D]">
                    {t.detailedDescriptionLabel}
                  </span>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    placeholder={t.descriptionPlaceholder}
                    className="w-full mt-1 font-poppins text-xs text-[#2a2a2a] leading-relaxed bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl px-3 py-2.5 outline-none resize-none focus:border-[#5A121D]/50"
                  />
                </label>

                <div className="flex items-center gap-3 mt-5 max-w-xl">
                  <button
                    type="button"
                    onClick={() => setIsActive((current) => !current)}
                    title={isActive ? t.statusActive : t.statusInactive}
                    className={`px-4 py-2 rounded-xl border text-[11px] font-medium transition cursor-pointer ${
                      isActive
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-rose-50 border-rose-200 text-rose-700"
                    }`}
                  >
                    {isActive ? t.statusActive : t.statusInactive}
                  </button>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between mb-2">
                    <label className="font-poppins text-xs font-semibold text-[#5A121D]">
                      {t.sizeLabel}
                    </label>

                    <span className="font-poppins text-[9px] text-[#8C8176]">
                      Standard, Deluxe, Premium
                    </span>
                  </div>

                  <div className="space-y-2">
                    {sizes.map((size) => (
                      <div
                        key={size.id}
                        className="grid grid-cols-[1fr_90px_120px_80px] gap-2 items-center rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] p-2"
                      >
                        <input
                          value={size.name}
                          onChange={(e) =>
                            updateSize(size.id, "name", e.target.value)
                          }
                          className="min-w-0 px-2 py-1.5 font-poppins text-[10px] font-medium text-[#5A121D] bg-transparent outline-none"
                        />

                        <input
                          value={size.quantity}
                          onChange={(e) =>
                            updateSize(size.id, "quantity", e.target.value)
                          }
                          type="number"
                          min="1"
                          className="bg-[#F5EFE0]/50 rounded-lg px-2 py-1.5 font-poppins text-[10px] text-[#5A121D] outline-none"
                        />

                        <input
                          value={size.price}
                          onChange={(e) =>
                            updateSize(size.id, "price", e.target.value)
                          }
                          type="number"
                          min="0"
                          className="bg-[#F5EFE0]/50 rounded-lg px-2 py-1.5 font-poppins text-[10px] text-[#5A121D] outline-none"
                        />

                        <input
                          value={size.stock}
                          onChange={(e) =>
                            updateSize(size.id, "stock", e.target.value)
                          }
                          type="number"
                          min="0"
                          className="bg-[#F5EFE0]/50 rounded-lg px-2 py-1.5 font-poppins text-[10px] text-[#5A121D] outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-[1fr_90px_120px_80px] gap-2 px-2 mt-1 font-poppins text-[8px] text-[#8C8176]">
                    <span>{t.sizeNameHeader}</span>
                    <span>{t.stemsHeader}</span>
                    <span>{t.priceHeader}</span>
                    <span>{t.stockHeader}</span>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between mb-2">
                    <label className="font-poppins text-xs font-semibold text-[#5A121D]">
                      Card
                    </label>

                    <span className="font-poppins text-[9px] text-[#8C8176]">
                      {t.cardFollowsReadyForm}
                    </span>
                  </div>

                  <div className="w-full rounded-xl border border-[#E8E2D5] bg-[#F5EFE0]/50 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-poppins text-[11px] font-medium text-[#5A121D]">
                          {t.cardUseLabel}
                        </p>

                        <p className="font-poppins text-[9px] text-[#8C8176] mt-0.5">
                          {t.cardHint}
                        </p>
                      </div>

                      <span className="font-poppins text-[11px] font-semibold text-[#5A121D] whitespace-nowrap">
                        + {formatRupiah(cardPrice)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-6 max-w-xl">
                  <button
                    type="button"
                    onClick={() => router.push("/admin")}
                    className="rounded-full border border-[#5A121D] px-5 py-2.5 font-poppins text-xs text-[#5A121D] hover:bg-[#F5EFE0]/60 transition cursor-pointer"
                  >
                    {t.cancel}
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="rounded-full bg-[#5A121D] text-white px-5 py-2.5 font-poppins text-xs hover:bg-[#400c14] disabled:opacity-50 transition cursor-pointer"
                  >
                    {saving ? t.saving : t.saveChanges}
                    <ArrowRight size={14} className="inline-block ml-2" />
                  </button>
                </div>
              </div>
            </section>

            <section className="mt-16">
              <div className="mb-6">
                <h2 className="font-cormorant-garamond text-3xl sm:text-4xl font-semibold text-[#2A1A15]">
                  {t.reviewsTitle}
                </h2>

                <p className="font-poppins text-[10px] text-[#8C8176] mt-1">
                  {t.reviewsSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-8 bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl p-6 md:p-8">
                <div className="flex flex-col items-center justify-center text-center">
                  <span className="font-poppins text-4xl font-semibold text-[#5A121D]">
                    —
                  </span>

                  <div className="flex items-center gap-1 mt-2">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={index} size={14} />
                    ))}
                  </div>

                  <p className="font-poppins text-[10px] text-[#2a2a2a] mt-2">
                    {t.noReviewsYet}
                  </p>
                </div>

                <div className="space-y-2.5 max-w-xl">
                  {[5, 4, 3, 2, 1].map((star) => (
                    <div
                      key={star}
                      className="grid grid-cols-[28px_1fr_42px] items-center gap-2"
                    >
                      <span className="font-poppins text-[10px] text-[#2a2a2a]">
                        {star}★
                      </span>

                      <div className="h-2 rounded-full bg-[#E8E2D5] overflow-hidden">
                        <div className="h-full w-0 rounded-full" />
                      </div>

                      <span className="font-poppins text-[9px] text-right text-[#8C8176]">
                        0%
                      </span>
                    </div>
                  ))}

                  <p className="font-poppins text-[10px] text-[#2a2a2a] pt-2">
                    {t.basedOnReviews}
                  </p>
                </div>
              </div>
            </section>

            <section className="mt-16">
              <div className="mb-6">
                <h2 className="font-cormorant-garamond text-3xl sm:text-4xl font-semibold text-[#2A1A15]">
                  {t.youMayAlsoAdore}
                </h2>

                <p className="font-poppins text-[10px] text-[#8C8176] mt-1">
                  {t.productDetailHint}
                </p>
              </div>

              <div className="bg-[#F5EFE0]/40 border border-[#E8E2D5] rounded-2xl p-6 md:p-8">
                <p className="font-poppins text-xs text-[#2a2a2a] leading-relaxed">
                  {t.recommendationNote}
                </p>
              </div>
            </section>
          </div>
        </motion.main>
      </div>
    </div>
  );
}