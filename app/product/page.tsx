"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLang } from "../lib/lang";

const dict = {
  id: { loadingProduct: "Memuat produk..." },
  en: { loadingProduct: "Loading product..." },
};

function ProductPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLang();
  const t = dict[lang];

  const productId = searchParams.get("product");

  useEffect(() => {
    if (!productId) {
      router.replace("/");
      return;
    }

    // Arahkan ke halaman detail produk yang benar
    router.replace(`/product/${encodeURIComponent(productId)}`);
  }, [productId, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FFFBEF]">
      <p className="text-sm text-[#5A121D]">
        {t.loadingProduct}
      </p>
    </div>
  );
}

export default function ProductPage() {
  const { lang } = useLang();
  const t = dict[lang];

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FFFBEF]">
          <p className="text-sm text-[#5A121D]">{t.loadingProduct}</p>
        </div>
      }
    >
      <ProductPageContent />
    </Suspense>
  );
}