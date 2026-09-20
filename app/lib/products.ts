"use client";

export type ProductSize = {
  name: string;
  stems: number;
  price: number;
};

export type Product = {
  id: number;
  name: string;
  price: string;
  priceValue: number;
  rating: string;
  ratingValue: number;
  description: string;
  longDescription: string;
  image: string;
  category: "bouquets" | "card";
  hasCard: boolean;
  highlights: string[];
  flowerType: string;
  sizes: ProductSize[];
  recommended?: boolean;
};

export const PRODUCT_IMAGES = [
  "https://i.pinimg.com/736x/4b/ae/27/4bae27ceae3d189d6dc78b00647d99c3.jpg",
  "https://i.pinimg.com/736x/59/33/96/593396a0a36e7370d6b4b74f3001ef76.jpg",
  "https://i.pinimg.com/736x/b2/61/94/b26140bb5ca2b005a49f3fe2c150e0f1.jpg",
  "https://i.pinimg.com/736x/c7/26/40/c72640b4c7fc07895b392c98755a1164.jpg",
];

export const PRODUCTS: Product[] = [
  {
    id: 1,
    name: "Red Roses",
    price: "Rp 120.000",
    priceValue: 120000,
    rating: "4.8 / 5",
    ratingValue: 4.8,
    description: "Fresh red roses arranged in an elegant paper wrap.",
    longDescription:
      "Rangkaian mawar merah pilihan yang disusun sederhana dan elegan. Cocok untuk hadiah, perayaan, maupun tanda perhatian.",
    image: PRODUCT_IMAGES[0],
    category: "bouquets",
    hasCard: false,
    flowerType: "Rose",
    sizes: [
      { name: "Small", stems: 3, price: 120000 },
      { name: "Medium", stems: 6, price: 200000 },
      { name: "Large", stems: 12, price: 360000 },
    ],
    highlights: ["Mawar segar pilihan", "Wrapping sudah termasuk", "Siap diberikan sebagai hadiah"],
    recommended: true,
  },
  {
    id: 2,
    name: "Pink Lily",
    price: "Rp 135.000",
    priceValue: 135000,
    rating: "4.7 / 5",
    ratingValue: 4.7,
    description: "Soft pink lily bouquet with a graceful finish.",
    longDescription:
      "Rangkaian lily pink lembut dengan tampilan elegan dan ringan. Pilihan untuk ucapan selamat maupun tanda perhatian.",
    image: PRODUCT_IMAGES[1],
    category: "bouquets",
    hasCard: false,
    flowerType: "Lily",
    sizes: [
      { name: "Small", stems: 3, price: 135000 },
      { name: "Medium", stems: 6, price: 225000 },
      { name: "Large", stems: 12, price: 400000 },
    ],
    highlights: ["Lily premium", "Tampilan lembut", "Wrapping sudah termasuk"],
    recommended: true,
  },
  {
    id: 3,
    name: "Soft Romance",
    price: "Rp 150.000",
    priceValue: 150000,
    rating: "4.9 / 5",
    ratingValue: 4.9,
    description: "Blush peonies with fresh greenery.",
    longDescription:
      "Perpaduan peony blush dan greenery yang memberikan nuansa romantis dan natural untuk berbagai momen.",
    image: PRODUCT_IMAGES[2],
    category: "bouquets",
    hasCard: false,
    flowerType: "Peony",
    sizes: [
      { name: "Small", stems: 3, price: 150000 },
      { name: "Medium", stems: 6, price: 250000 },
      { name: "Large", stems: 12, price: 450000 },
    ],
    highlights: ["Peony pilihan", "Greenery segar", "Wrapping sudah termasuk"],
    recommended: true,
  },
  {
    id: 4,
    name: "Blushing Bloom",
    price: "Rp 125.000",
    priceValue: 125000,
    rating: "4.6 / 5",
    ratingValue: 4.6,
    description: "Pastel roses combined with fresh greenery.",
    longDescription:
      "Mawar pastel lembut dipadukan dengan greenery segar untuk menghadirkan kesan hangat dan menenangkan.",
    image: PRODUCT_IMAGES[3],
    category: "bouquets",
    hasCard: false,
    flowerType: "Rose",
    sizes: [
      { name: "Small", stems: 3, price: 125000 },
      { name: "Medium", stems: 6, price: 210000 },
      { name: "Large", stems: 12, price: 380000 },
    ],
    highlights: ["Mawar pastel", "Greenery segar", "Wrapping sudah termasuk"],
    recommended: true,
  },
  {
    id: 5,
    name: "Garden Love",
    price: "Rp 115.000",
    priceValue: 115000,
    rating: "4.5 / 5",
    ratingValue: 4.5,
    description: "A cheerful mix inspired by a natural flower garden.",
    longDescription:
      "Campuran bunga dengan nuansa natural dan ceria, terinspirasi dari taman bunga yang segar.",
    image: PRODUCT_IMAGES[0],
    category: "bouquets",
    hasCard: false,
    flowerType: "Garden Mix",
    sizes: [
      { name: "Small", stems: 3, price: 115000 },
      { name: "Medium", stems: 6, price: 195000 },
      { name: "Large", stems: 12, price: 350000 },
    ],
    highlights: ["Mix bunga segar", "Nuansa natural", "Wrapping sudah termasuk"],
  },
  {
    id: 6,
    name: "Sweet Peony",
    price: "Rp 180.000",
    priceValue: 180000,
    rating: "4.9 / 5",
    ratingValue: 4.9,
    description: "Premium peony arrangement with an optional card.",
    longDescription:
      "Peony pilihan dengan tampilan elegan. Card dapat ditambahkan untuk membuat hadiah terasa lebih personal.",
    image: PRODUCT_IMAGES[1],
    category: "card",
    hasCard: true,
    flowerType: "Peony",
    sizes: [
      { name: "Small", stems: 3, price: 180000 },
      { name: "Medium", stems: 6, price: 300000 },
      { name: "Large", stems: 12, price: 540000 },
    ],
    highlights: ["Peony premium", "Card opsional", "Wrapping sudah termasuk"],
  },
  {
    id: 7,
    name: "Morning Bloom",
    price: "Rp 110.000",
    priceValue: 110000,
    rating: "4.4 / 5",
    ratingValue: 4.4,
    description: "Fresh daisies with a bright, cheerful presentation.",
    longDescription:
      "Rangkaian daisy segar dengan tampilan ceria untuk kejutan kecil maupun hadiah sehari-hari.",
    image: PRODUCT_IMAGES[2],
    category: "card",
    hasCard: true,
    flowerType: "Daisy",
    sizes: [
      { name: "Small", stems: 3, price: 110000 },
      { name: "Medium", stems: 6, price: 185000 },
      { name: "Large", stems: 12, price: 330000 },
    ],
    highlights: ["Daisy segar", "Card opsional", "Wrapping sudah termasuk"],
  },
];

export const RECOMMENDED_PRODUCT_IDS = [2, 3, 4];
