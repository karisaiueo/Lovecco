import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { pool } from "../../../../../lib/db";
import { getSessionUser } from "../../../../../lib/session";
import { createAdminNotifications } from "../../../../../lib/admin-notifications";

// POST /api/user/orders/[id]/cancel
// Membatalkan pesanan oleh pembeli (hanya COD / Cash on Delivery).
//
// Syarat:
// - user harus login (role customer)
// - pesanan milik user tersebut
// - metode bayar harus cod
// - status harus pending (pesanan dibuat) atau processing (dikemas)
// - alasan pembatalan wajib diisi
//
// Setelah dibatalkan, status pesanan menjadi cancelled dan tidak dapat
// dilanjutkan ke status berikutnya.
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let connection;

  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json(
        { message: "Unauthorized." },
        { status: 401 }
      );
    }

    if (sessionUser.role !== "customer") {
      return NextResponse.json(
        { message: "Forbidden." },
        { status: 403 }
      );
    }

    const { id } = await params;

    const [orderRows] = await pool.execute(
      `SELECT o.id, o.order_code, o.status, o.user_id, o.total,
              p.payment_method
       FROM orders o
       LEFT JOIN payments p ON p.order_id = o.id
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

    if (order.status === "cancelled") {
      return NextResponse.json(
        { message: "Pesanan sudah dibatalkan sebelumnya." },
        { status: 400 }
      );
    }

    if (order.status === "shipped" || order.status === "delivered") {
      return NextResponse.json(
        {
          message:
            "Pesanan sudah dikirim atau selesai, tidak dapat dibatalkan lagi.",
        },
        { status: 400 }
      );
    }

    if (order.payment_method !== "cod") {
      return NextResponse.json(
        {
          message: "Pembatalan hanya tersedia untuk pesanan COD.",
        },
        { status: 400 }
      );
    }

    const body = await request.json();
    const reason = String(body?.reason ?? "").trim();

    if (!reason) {
      return NextResponse.json(
        { message: "Alasan pembatalan wajib diisi." },
        { status: 400 }
      );
    }

    if (reason.length > 500) {
      return NextResponse.json(
        { message: "Alasan pembatalan terlalu panjang." },
        { status: 400 }
      );
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.execute(
      `UPDATE orders
       SET status = 'cancelled',
           cancellation_reason = ?,
           cancelled_by = ?,
           cancelled_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [reason, sessionUser.id, order.id]
    );

    await connection.execute(
      `INSERT INTO order_status_history (id, order_id, status, description, created_at)
       VALUES (?, ?, 'cancelled', ?, NOW())`,
      [
        randomUUID(),
        order.id,
        `Pesanan dibatalkan oleh pembeli. Alasan: ${reason}`,
      ]
    );

    await connection.execute(
      `UPDATE payments SET payment_status = 'failed', updated_at = NOW()
       WHERE order_id = ?`,
      [order.id]
    );

    await connection.commit();

    // Notifikasi untuk admin: ada pembatalan pesanan.
    await createAdminNotifications(
      "order",
      "Pesanan Dibatalkan",
      `Pesanan ${order.order_code} dibatalkan oleh pembeli. Alasan: ${reason}`,
      order.id,
      "Order Cancelled",
      `Order ${order.order_code} was cancelled by the customer. Reason: ${reason}`
    );

    // Notifikasi untuk pembeli: pesanan berhasil dibatalkan.
    try {
      await pool.execute(
        `INSERT INTO notifications (id, user_id, type, title, title_en, message, message_en, order_id, is_read, created_at)
         VALUES (?, ?, 'order', ?, ?, ?, ?, ?, 0, NOW())`,
        [
          randomUUID(),
          order.user_id,
          "Pesanan Dibatalkan",
          "Order Cancelled",
          `Pesanan ${order.order_code} telah dibatalkan. Alasan: ${reason}`,
          `Your order ${order.order_code} has been cancelled. Reason: ${reason}`,
          order.id,
        ]
      );
    } catch {
      // Notifikasi opsional; jangan menggagalkan pembatalan.
    }

    return NextResponse.json({
      message: "Pesanan berhasil dibatalkan.",
      data: { id: order.id, status: "cancelled" },
    });
  } catch (error: any) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // abaikan
      }
    }

    console.error("POST /api/user/orders/[id]/cancel error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal membatalkan pesanan." },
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