"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useLang } from "../../lib/lang";

export default function BuyNow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLang();
  const dict = {
    id: {},
    en: {},
  };
  const t = dict[lang];
  const productId = searchParams.get("product");

  useEffect(() => {
    if (productId) {
      router.replace(`/?tab=detail&product=${productId}`);
    } else {
      router.replace("/?tab=collection");
    }
  }, [productId, router]);

  return null;
}
