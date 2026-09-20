import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { pool } from "../../../../../lib/db";
import { getSessionUser } from "../../../../../lib/session";

const VALID_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled"];

const TRANSITIONS: Record<string, string[]> = {
  pending: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

const STATUS_DESCRIPTIONS: Record<string, string> = {
  pending: "Pesanan diterima, menunggu diproses.",
  processing: "Pesanan sedang dikemas.",
  shipped: "Pesanan sedang dikirim.",
  delivered: "Pesanan telah selesai dikirim.",
  cancelled: "Pesanan dibatalkan.",
};

// Notifikasi untuk pembeli (bilingual) saat status pesanan berubah.
const NOTIFICATION_MESSAGES: Record<
  string,
  { id: string; en: string }
> = {
  pending: {
    id: "Pesanan diterima, menunggu diproses.",
    en: "Your order has been received and is awaiting processing.",
  },
  processing: {
    id: "Pesanan Anda sekarang sedang dikemas.",
    en: "Your order is now being packed.",
  },
  shipped: {
    id: "Pesanan Anda sekarang sedang dikirim.",
    en: "Your order is now being shipped.",
  },
  delivered: {
    id: "Pesanan Anda telah selesai dikirim.",
    en: "Your order has been delivered.",
  },
  cancelled: {
    id: "Pesanan Anda telah dibatalkan.",
    en: "Your order has been cancelled.",
  },
};

// PUT /api/admin/orders/[id]/status
// Ubah status pesanan dengan transisi yang diperbolehkan.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let connection;

  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { id } = await params;

    const [orderRows] = await pool.execute(
      `SELECT id, order_code, status, user_id FROM orders WHERE id = ? LIMIT 1`,
      [id]
    );

    const order = (orderRows as any[])[0];

    if (!order) {
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = await request.json();
    const newStatus = String(body.status ?? "").toLowerCase();

    if (!VALID_STATUSES.includes(newStatus)) {
      return NextResponse.json(
        { message: "Status tidak valid." },
        { status: 400 }
      );
    }

    if (newStatus === order.status) {
      return NextResponse.json({
        message: "Status pesanan sudah dalam kondisi tersebut.",
        data: { id, status: order.status },
      });
    }

    const allowed = TRANSITIONS[order.status] ?? [];

    if (!allowed.includes(newStatus)) {
      return NextResponse.json(
        {
          message: `Tidak dapat mengubah status dari "${order.status}" menjadi "${newStatus}".`,
        },
        { status: 400 }
      );
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.execute(
      `UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?`,
      [newStatus, id]
    );

    await connection.execute(
      `INSERT INTO order_status_history (id, order_id, status, description, created_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [
        randomUUID(),
        id,
        newStatus,
        body.description || STATUS_DESCRIPTIONS[newStatus] || "Status diperbarui.",
      ]
    );

    if (newStatus === "cancelled") {
      await connection.execute(
        `UPDATE payments SET payment_status = 'failed', updated_at = NOW() WHERE order_id = ?`,
        [id]
      );
    }

    if (newStatus === "delivered") {
      await connection.execute(
        `UPDATE payments SET payment_status = 'paid', paid_at = COALESCE(paid_at, NOW()), updated_at = NOW() WHERE order_id = ?`,
        [id]
      );
    }

    await connection.commit();

    // Notifikasi untuk pembeli bila status pesanan berubah (dan pembeli login).
    if (order.user_id) {
      try {
        const note = NOTIFICATION_MESSAGES[newStatus] ?? {
          id: "Status pesanan Anda diperbarui.",
          en: "Your order status has been updated.",
        };

        await pool.execute(
          `INSERT INTO notifications (id, user_id, type, title, title_en, message, message_en, order_id, is_read, created_at)
           VALUES (?, ?, 'order', ?, ?, ?, ?, ?, 0, NOW())`,
          [
            randomUUID(),
            order.user_id,
            "Status Pesanan Diperbarui",
            "Order Status Updated",
            `Pesanan ${order.order_code} sekarang berstatus: ${note.id}`,
            `Order ${order.order_code} status is now: ${note.en}`,
            id,
          ]
        );
      } catch {
        // Notifikasi opsional; jangan menggagalkan update status.
      }
    }

    // Catat aktivitas admin ke log.
    try {
      await pool.execute(
        `INSERT INTO admin_activity_logs (id, admin_id, action, target_type, target_id, description, created_at)
         VALUES (?, ?, 'update_order_status', 'order', ?, ?, NOW())`,
        [
          randomUUID(),
          sessionUser.id,
          id,
          `Status ${order.order_code} diubah menjadi ${newStatus}.`,
        ]
      );
    } catch {
      // Log aktivitas opsional.
    }

    return NextResponse.json({
      message: `Status pesanan berhasil diubah menjadi ${newStatus}.`,
      data: { id, status: newStatus },
    });
  } catch (error: any) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // abaikan
      }
    }

    console.error("PUT /api/admin/orders/[id]/status error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal memperbarui status pesanan." },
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