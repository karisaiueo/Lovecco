import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { snap } from "../../../lib/midtrans";
import { getSessionUser } from "../../../lib/session";

// POST /api/payments/snap   body: { orderId }
// Membuat (atau memakai ulang) Snap token untuk pesanan yang masih pending.
// Nominal diambil dari database (orders.total), bukan dari frontend.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const orderId = String(body?.orderId ?? "").trim();

    if (!orderId) {
      return NextResponse.json({ message: "orderId wajib diisi." }, { status: 400 });
    }

    const [rows] = await pool.execute(
      `SELECT o.id, o.order_code, o.status, o.total, o.user_id, o.full_name, o.phone,
              p.payment_method, p.payment_status, p.snap_token
       FROM orders o
       LEFT JOIN payments p ON p.order_id = o.id
       WHERE o.id = ?
       LIMIT 1`,
      [orderId]
    );
    const order = (rows as any[])[0];

    if (!order) {
      return NextResponse.json({ message: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    // Pesanan milik user login hanya boleh dibayar oleh pemiliknya.
    const sessionUser = await getSessionUser();
    if (order.user_id && order.user_id !== sessionUser?.id) {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    if (order.payment_method !== "qris") {
      return NextResponse.json({ message: "Pesanan ini bukan pembayaran online." }, { status: 400 });
    }

    if (order.status !== "pending" || order.payment_status !== "pending") {
      return NextResponse.json({ message: "Pesanan ini tidak menunggu pembayaran." }, { status: 400 });
    }

    // Token sudah pernah dibuat: pakai lagi (order_id di Midtrans tidak boleh dipakai dua kali).
    if (order.snap_token) {
      return NextResponse.json({ token: order.snap_token });
    }

    const grossAmount = Math.round(Number(order.total));

    const transaction = await snap.createTransaction({
      transaction_details: {
        order_id: order.order_code,
        gross_amount: grossAmount,
      },
      // Satu baris item = total pesanan, supaya jumlah item_details
      // selalu sama dengan gross_amount (ongkir, pajak, diskon sudah termasuk).
      item_details: [
        {
          id: order.order_code,
          name: `Pesanan ${order.order_code}`,
          price: grossAmount,
          quantity: 1,
        },
      ],
      customer_details: {
        first_name: order.full_name,
        phone: order.phone,
        ...(sessionUser?.email ? { email: sessionUser.email } : {}),
      },
      expiry: { unit: "hours", duration: 24 },
    });

    await pool.execute(
      `UPDATE payments SET snap_token = ?, updated_at = NOW() WHERE order_id = ?`,
      [transaction.token, order.id]
    );

    return NextResponse.json({ token: transaction.token });
  } catch (error: any) {
    console.error("POST /api/payments/snap error:", error);
    return NextResponse.json({ message: "Gagal membuat transaksi pembayaran." }, { status: 500 });
  }
}