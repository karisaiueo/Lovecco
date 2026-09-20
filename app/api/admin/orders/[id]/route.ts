import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";

const STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu Proses",
  processing: "Dikemas",
  shipped: "Dikirim",
  delivered: "Selesai",
  cancelled: "Dibatalkan",
};

async function requireAdmin() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return { sessionUser, error: NextResponse.json({ message: "Unauthorized." }, { status: 401 }) };
  }

  if (sessionUser.role !== "admin") {
    return { sessionUser, error: NextResponse.json({ message: "Forbidden." }, { status: 403 }) };
  }

  return { sessionUser, error: null };
}

// GET /api/admin/orders/[id]
// Detail lengkap pesanan: info, items + customizations, payment, riwayat status.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
      `SELECT
         o.id, o.order_code, o.user_id, o.full_name, o.phone, o.address,
         o.city, o.postal_code, o.subtotal, o.card_total, o.shipping_cost,
         o.discount, o.total, o.notes, o.status, o.created_at, o.updated_at,
         o.cancellation_reason, o.cancelled_by, o.cancelled_at,
         u.name AS user_name, u.email AS user_email
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       WHERE o.id = ?
       LIMIT 1`,
      [id]
    );

    const order = (orderRows as any[])[0];

    if (!order) {
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const [paymentRows] = await pool.execute(
      `SELECT id, payment_method, payment_status, amount, transaction_id, paid_at, created_at
       FROM payments WHERE order_id = ? LIMIT 1`,
      [id]
    );

    const payment = (paymentRows as any[])[0] ?? null;

    const [itemRows] = await pool.execute(
      `SELECT id, product_id, product_name, quantity, unit_price, subtotal
       FROM order_items WHERE order_id = ? ORDER BY created_at ASC`,
      [id]
    );

    const [historyRows] = await pool.execute(
      `SELECT id, status, description, created_at
       FROM order_status_history WHERE order_id = ? ORDER BY created_at ASC`,
      [id]
    );

    const items = await Promise.all(
      (itemRows as any[]).map(async (item) => {
        const [custRows] = await pool.execute(
          `SELECT size_name, size_quantity, size_price, flower_name, color_name,
                  flower_price, card_enabled, card_message, card_price,
                  wrapping, notes
           FROM order_item_customizations WHERE order_item_id = ? LIMIT 1`,
          [item.id]
        );

        const cust = (custRows as any[])[0] ?? null;

        return {
          id: item.id,
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
          subtotal: Number(item.subtotal),
          customization: cust
            ? {
                size_name: cust.size_name,
                size_quantity: cust.size_quantity,
                size_price: Number(cust.size_price),
                flower_name: cust.flower_name,
                color_name: cust.color_name,
                flower_price: Number(cust.flower_price),
                card_enabled: Boolean(cust.card_enabled),
                card_message: cust.card_message,
                card_price: Number(cust.card_price),
                wrapping: Boolean(cust.wrapping),
                notes: cust.notes,
              }
            : null,
        };
      })
    );

    return NextResponse.json({
      data: {
        id: order.id,
        order_code: order.order_code,
        status: order.status,
        status_label: STATUS_LABELS[order.status] ?? order.status,
        full_name: order.full_name,
        phone: order.phone,
        address: order.address,
        city: order.city,
        postal_code: order.postal_code,
        subtotal: Number(order.subtotal),
        card_total: Number(order.card_total),
        shipping_cost: Number(order.shipping_cost),
        discount: Number(order.discount),
        total: Number(order.total),
        notes: order.notes,
        created_at: order.created_at,
        updated_at: order.updated_at,
        cancellation_reason: order.cancellation_reason,
        cancelled_by: order.cancelled_by,
        cancelled_at: order.cancelled_at,
        user: order.user_id
          ? { id: order.user_id, name: order.user_name, email: order.user_email }
          : null,
        payment: payment
          ? {
              payment_method: payment.payment_method,
              payment_status: payment.payment_status,
              amount: Number(payment.amount),
              transaction_id: payment.transaction_id,
              paid_at: payment.paid_at,
            }
          : null,
        items,
        status_history: (historyRows as any[]).map((h) => ({
          id: h.id,
          status: h.status,
          status_label: STATUS_LABELS[h.status] ?? h.status,
          description: h.description,
          created_at: h.created_at,
        })),
      },
    });
  } catch (error: any) {
    console.error("GET /api/admin/orders/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil detail pesanan." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/orders/[id]
// Menghapus pesanan. Items, customizations, payments & history ikut
// terhapus otomatis lewat ON DELETE CASCADE di database.
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let connection;

  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { id } = await params;
    const body = await request.json().catch(() => null);

    const confirmed = body?.confirmed === true;

    if (!confirmed) {
      return NextResponse.json(
        { message: "Hapus dibatalkan. Kirim ulang dengan confirmed: true." },
        { status: 400 }
      );
    }

    const [orderRows] = await pool.execute(
      `SELECT id FROM orders WHERE id = ? LIMIT 1`,
      [id]
    );

    if ((orderRows as unknown[]).length === 0) {
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.execute(`DELETE FROM orders WHERE id = ?`, [id]);

    await connection.commit();

    return NextResponse.json({
      message: "Pesanan berhasil dihapus.",
      data: { id },
    });
  } catch (error: any) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // abaikan
      }
    }

    console.error("DELETE /api/admin/orders/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal menghapus pesanan." },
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