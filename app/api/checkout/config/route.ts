import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getStoreSettings } from "../../../lib/checkout";
import { getShippingConfig } from "../../../lib/shipping";

// GET /api/checkout/config
// Konfigurasi publik untuk halaman checkout: biaya admin, pajak,
// harga wrapping, harga kartu ucapan, dan titik asal untuk peta alamat.
// Ongkir dihitung RajaOngkir di server; tidak ada tarif manual yang
// dikirim ke browser. Tidak ada data sensitif yang dikirim ke browser.
export async function GET() {
  try {
    const settings = await getStoreSettings();

    let cardPrice = 0;

    try {
      const [rows] = await pool.query(
        `SELECT card_price FROM ready_form_settings WHERE id = 1 LIMIT 1`
      );
      cardPrice = Number((rows as any[])[0]?.card_price ?? 0);
    } catch {
      cardPrice = 0;
    }

    const shipping = getShippingConfig();

    return NextResponse.json({
      data: {
        settings,
        cardPrice,
        // Hanya label + koordinat asal untuk modal peta alamat.
        shipping: { origin: shipping.origin },
      },
    });
  } catch (error: any) {
    console.error("GET /api/checkout/config error:", error);
    return NextResponse.json(
      { message: "Gagal memuat konfigurasi checkout." },
      { status: 500 }
    );
  }
}
