import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { pool } from "../../../../../lib/db";
import { getSessionUser } from "../../../../../lib/session";
import { createAdminNotifications } from "../../../../../lib/admin-notifications";

// POST /api/user/orders/[id]/confirm
// Konfirmasi penerimaan pesanan oleh pembeli.
//
// Syarat:
// - user login dengan role customer
// - pesanan benar-benar milik user tersebut
// - status pesanan harus `arrived`
//   (Sampai Tujuan / Menunggu Konfirmasi Penerimaan)
//
// Setelah dikonfirmasi, status berubah menjadi `delivered` (Selesai) dan
// tanggal, waktu, serta identitas user yang mengonfirmasi disimpan.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let connection;

  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "customer") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { id } = await params;

    const [orderRows] = await pool.execute(
      `SELECT o.id, o.order_code, o.status, o.user_id
       FROM orders o
       WHERE o.user_id = ? AND (o.id = ? OR o.order_code = ?)
       LIMIT 1`,
      [sessionUser.id, id, id]
    );

    const order = (orderRows as any[])[0];

    if (!order) {
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (order.status === "delivered") {
      return NextResponse.json(
        { message: "Pesanan sudah dikonfirmasi diterima sebelumnya." },
        { status: 400 }
      );
    }

    if (order.status !== "arrived") {
      return NextResponse.json(
        {
          message:
            "Pesanan belum sampai. Konfirmasi hanya dapat dilakukan saat status Sampai Tujuan / Menunggu Konfirmasi Penerimaan.",
        },
        { status: 400 }
      );
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.execute(
      `UPDATE orders
       SET status = 'delivered',
           confirmed_at = NOW(),
           confirmed_by = ?,
           updated_at = NOW()
       WHERE id = ? AND status = 'arrived'`,
      [sessionUser.id, order.id]
    );

    await connection.execute(
      `INSERT INTO order_status_history (id, order_id, status, description, created_at)
       VALUES (?, ?, 'delivered', ?, NOW())`,
      [
        randomUUID(),
        order.id,
        "Pesanan diterima dan dikonfirmasi oleh pembeli.",
      ]
    );

    // COD dianggap lunas saat pembeli mengonfirmasi pesanan diterima.
    await connection.execute(
      `UPDATE payments
       SET payment_status = 'paid', paid_at = COALESCE(paid_at, NOW()), updated_at = NOW()
       WHERE order_id = ?`,
      [order.id]
    );

    await connection.commit();

    // Notifikasi untuk admin.
    await createAdminNotifications(
      "order",
      "Pesanan Diterima Pembeli",
      `Pesanan ${order.order_code} telah dikonfirmasi diterima oleh pembeli dan berstatus Selesai.`,
      order.id,
      "Order Received by Customer",
      `Order ${order.order_code} was confirmed received by the customer and is now Completed.`
    );

    // Notifikasi untuk pembeli.
    try {
      await pool.execute(
        `INSERT INTO notifications (id, user_id, type, title, title_en, message, message_en, order_id, is_read, created_at)
         VALUES (?, ?, 'order', ?, ?, ?, ?, ?, 0, NOW())`,
        [
          randomUUID(),
          order.user_id,
          "Pesanan Selesai",
          "Order Completed",
          `Pesanan ${order.order_code} telah selesai. Terima kasih sudah berbelanja!`,
          `Your order ${order.order_code} is completed. Thank you for shopping with us!`,
          order.id,
        ]
      );
    } catch {
      // Notifikasi opsional; jangan menggagalkan konfirmasi.
    }

    return NextResponse.json({
      message: "Pesanan berhasil dikonfirmasi diterima.",
      data: {
        id: order.id,
        status: "delivered",
        status_label: "Selesai",
        confirmed_at: new Date().toISOString(),
        confirmed_by_name: sessionUser.name ?? null,
      },
    });
  } catch (error: any) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // abaikan
      }
    }

    console.error("POST /api/user/orders/[id]/confirm error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengonfirmasi pesanan." },
      { status: 500 }
    );
  } finally {
    if (connection) {
      try {
        connection.release();
      } catch {
        // abaikan
      }
    }
  }
}
