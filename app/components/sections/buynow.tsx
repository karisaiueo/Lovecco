"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function BuyNow() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
