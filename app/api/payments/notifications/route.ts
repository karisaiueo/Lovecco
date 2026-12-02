import { NextResponse } from "next/server";
import { createHash, randomUUID, timingSafeEqual } from "crypto";
import type { PoolConnection } from "mysql2/promise";
import { pool } from "../../../lib/db";
import { midtransServerKey } from "../../../lib/midtrans";
import { createAdminNotifications } from "../../../lib/admin-notifications";

// POST /api/payments/notification
// Webhook dari Midtrans. Isi URL ini di dashboard:
//   Settings -> Payment -> Notification URL
//   https://<domain-atau-ngrok>/api/payments/notification
export async function POST(request: Request) {
  let connection: PoolConnection | undefined;

  try {
    const n = await request.json();

    // 1. Verifikasi signature = sha512(order_id + status_code + gross_amount + ServerKey)
    const expected = createHash("sha512")
      .update(`${n.order_id}${n.status_code}${n.gross_amount}${midtransServerKey}`)
      .digest("hex");

    const given = String(n.signature_key ?? "");
    const valid =
      given.length === expected.length &&
      timingSafeEqual(Buffer.from(given), Buffer.from(expected));

    if (!valid) {
      return NextResponse.json({ message: "Signature tidak valid." }, { status: 403 });
    }

    // 2. Tentukan hasil pembayaran
    const ts: string = n.transaction_status;
    let outcome: "paid" | "failed" | "ignore" = "ignore";

    if (ts === "settlement" || (ts === "capture" && n.fraud_status === "accept")) {
      outcome = "paid";
    } else if (["deny", "cancel", "expire", "failure"].includes(ts)) {
      outcome = "failed";
    }

    if (outcome === "ignore") {
      return NextResponse.json({ ok: true }); // pending dll: tidak ada yang diubah
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // 3. Kunci baris order supaya notifikasi ganda tidak diproses dua kali
    const [rows] = await connection.execute(
      `SELECT id, order_code, status, total, user_id FROM orders WHERE order_code = ? FOR UPDATE`,
      [n.order_id]
    );
    const order = (rows as any[])[0];

    if (!order) {
      await connection.rollback();
      return NextResponse.json({ message: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    // 4. Cocokkan nominal
    if (Math.round(Number(n.gross_amount)) !== Math.round(Number(order.total))) {
      await connection.rollback();
      return NextResponse.json({ message: "Nominal tidak cocok." }, { status: 400 });
    }

    // 5. Hanya pesanan pending yang boleh berubah (idempotent)
    if (order.status !== "pending") {
      await connection.rollback();
      return NextResponse.json({ ok: true });
    }

    if (outcome === "paid") {
      await connection.execute(
        `UPDATE orders SET status = 'paid', updated_at = NOW() WHERE id = ?`,
        [order.id]
      );
      await connection.execute(
        `UPDATE payments
         SET payment_status = 'paid', transaction_id = ?, paid_at = COALESCE(paid_at, NOW()), updated_at = NOW()
         WHERE order_id = ?`,
        [n.transaction_id ?? null, order.id]
      );
      await connection.execute(
        `INSERT INTO order_status_history (id, order_id, status, description, created_at)
         VALUES (?, ?, 'paid', ?, NOW())`,
        [randomUUID(), order.id, `Pembayaran diterima via Midtrans (${n.payment_type ?? "-"}).`]
      );
    } else {
      const reason =
        ts === "expire"
          ? "Pembayaran kedaluwarsa."
          : "Pembayaran dibatalkan atau ditolak.";

      await connection.execute(
        `UPDATE orders
         SET status = 'cancelled', cancellation_reason = ?, cancelled_at = NOW(), updated_at = NOW()
         WHERE id = ?`,
        [reason, order.id]
      );
      await connection.execute(
        `UPDATE payments SET payment_status = 'failed', transaction_id = ?, updated_at = NOW() WHERE order_id = ?`,
        [n.transaction_id ?? null, order.id]
      );
      await connection.execute(
        `INSERT INTO order_status_history (id, order_id, status, description, created_at)
         VALUES (?, ?, 'cancelled', ?, NOW())`,
        [randomUUID(), order.id, reason]
      );

      // Stok sudah dikurangi saat pesanan dibuat, jadi kembalikan di sini.
      const [items] = await connection.execute(
        `SELECT oi.product_id, oi.quantity, c.size_name
         FROM order_items oi
         LEFT JOIN order_item_customizations c ON c.order_item_id = oi.id
         WHERE oi.order_id = ?`,
        [order.id]
      );
      for (const item of items as any[]) {
        await connection.execute(
          `UPDATE products SET stock = stock + ? WHERE id = ?`,
          [item.quantity, item.product_id]
        );
        if (item.size_name) {
          await connection.execute(
            `UPDATE product_sizes SET stock = stock + ?, updated_at = NOW()
             WHERE product_id = ? AND name = ?`,
            [item.quantity, item.product_id, item.size_name]
          );
        }
      }
    }

    await connection.commit();

    // Notifikasi (di luar transaksi, kegagalan tidak boleh membatalkan update status)
    if (outcome === "paid") {
      await createAdminNotifications(
        "order",
        "Pembayaran Diterima",
        `Pesanan ${order.order_code} sudah dibayar.`,
        order.id,
        "Payment Received",
        `Order ${order.order_code} has been paid.`
      );

      if (order.user_id) {
        try {
          await pool.execute(
            `INSERT INTO notifications (id, user_id, type, title, title_en, message, message_en, order_id, is_read, created_at)
             VALUES (?, ?, 'order', ?, ?, ?, ?, ?, 0, NOW())`,
            [
              randomUUID(),
              order.user_id,
              "Pembayaran Berhasil",
              "Payment Successful",
              `Pembayaran pesanan ${order.order_code} berhasil diterima.`,
              `Payment for order ${order.order_code} was received.`,
              order.id,
            ]
          );
        } catch {
          // notifikasi opsional
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // abaikan
      }
    }
    console.error("POST /api/payments/notification error:", error);
    return NextResponse.json({ message: "Server error." }, { status: 500 });
  } finally {
    connection?.release();
  }
}