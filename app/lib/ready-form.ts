export type ReadyFlowerColor = {
  id: string;
  name: string;
  stock: number;
};

export type ReadyFlower = {
  id: string;
  name: string;
  colors: ReadyFlowerColor[];
};

export type ReadyFormConfig = {
  minQuantity: number;
  maxQuantity: number;
  cardPrice: number;
  flowers: ReadyFlower[];
  wrappingNote: string;
};

// Dipakai sebagai fallback kalau fetch ke API gagal
// (misal koneksi internet putus), supaya UI tidak crash.
export const DEFAULT_READY_FORM: ReadyFormConfig = {
  minQuantity: 1,
  maxQuantity: 20,
  cardPrice: 10000,
  wrappingNote: "Sudah include wrapping yang sama persis dengan di foto.",
  flowers: [],
};

/**
 * Ambil konfigurasi Ready Form dari MySQL lewat /api/ready-form:
 * - ready_form_settings (min/max qty, harga card, wrapping note)
 * - flowers + flower_colors (daftar bunga, warna, stok)
 *
 * Dipanggil dari halaman customer (product-detail) & admin (form-ready).
 */
export async function getReadyFormConfig(): Promise<ReadyFormConfig> {
  try {
    const res = await fetch("/api/ready-form", { cache: "no-store" });
    const json = await res.json();

    if (!res.ok) {
      console.error("Gagal ambil ready form config:", json.error);
      return DEFAULT_READY_FORM;
    }

    const data = json.data ?? {};

    // Paksa jadi number walau API sempat mengirim string (misal dari
    // kolom DECIMAL di MySQL), supaya perhitungan harga di halaman
    // produk (priceValue * qty + cardPrice) tidak berubah jadi
    // penggabungan string.
    return {
      ...DEFAULT_READY_FORM,
      ...data,
      minQuantity: Number(data.minQuantity ?? DEFAULT_READY_FORM.minQuantity),
      maxQuantity: Number(data.maxQuantity ?? DEFAULT_READY_FORM.maxQuantity),
      cardPrice: Number(data.cardPrice ?? DEFAULT_READY_FORM.cardPrice),
    };
  } catch (err) {
    console.error("Gagal ambil ready form config:", err);
    return DEFAULT_READY_FORM;
  }
}

/**
 * Simpan pengaturan Ready Form yang memang dikelola admin.
 * Saat ini admin hanya mengubah harga Card.
 * Pilihan Card (Gunakan Card / Tanpa Card) tetap tersedia untuk customer,
 * sedangkan Notes selalu menjadi textarea yang diisi langsung oleh customer.
 */
export async function saveReadyFormConfig(
  config: Pick<ReadyFormConfig, "cardPrice">
): Promise<{ error: string | null }> {
  try {
    const res = await fetch("/api/ready-form", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardPrice: config.cardPrice }),
    });
    const json = await res.json();

    if (!res.ok) {
      return { error: json.error ?? "Gagal menyimpan perubahan." };
    }

    return { error: null };
  } catch (err: any) {
    return { error: err?.message ?? "Gagal menyimpan perubahan." };
  }
}
