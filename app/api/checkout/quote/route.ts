import { NextResponse } from "next/server";
import { CheckoutError, quoteCheckout } from "../../../lib/checkout";

// POST /api/checkout/quote
// Hitung rincian biaya terbaru berdasarkan item, metode pengiriman,
// dan kode voucher. Voucher yang tidak valid tetap menghasilkan
// response 200 dengan keterangan di field `voucher`, supaya UI bisa
// menampilkan pesannya tanpa menganggap seluruh checkout gagal.
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const quote = await quoteCheckout({
      items: Array.isArray(body.items) ? body.items : [],
      shippingMethod: body.shippingMethod,
      voucherCode: body.voucherCode,
      destination: body.destination,
    });

    return NextResponse.json({ data: quote });
  } catch (error: any) {
    if (error instanceof CheckoutError) {
      return NextResponse.json(
        { message: error.message },
        { status: error.status }
      );
    }

    console.error("POST /api/checkout/quote error:", error);
    return NextResponse.json(
      { message: "Gagal menghitung rincian pembayaran." },
      { status: 500 }
    );
  }
}
