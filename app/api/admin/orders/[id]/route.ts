import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";
import { ORDER_STATUS_LABELS_ID } from "../../../../lib/order-status";

const STATUS_LABELS = ORDER_STATUS_LABELS_ID;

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
         o.city, o.postal_code, o.latitude, o.longitude,
         o.subtotal, o.card_total, o.wrapping_total, o.shipping_cost,
         o.admin_fee, o.tax, o.discount, o.total, o.notes, o.status, o.tracking_number,
         o.shipping_method, o.shipping_service_label, o.shipping_distance_meters,
         o.shipping_duration_seconds, o.shipping_eta_label, o.shipping_eta_date,
         o.shipping_zone_label, o.shipping_province, o.shipping_weight_grams,
         o.confirmed_at, o.confirmed_by, o.created_at, o.updated_at,
         o.cancellation_reason, o.cancelled_by, o.cancelled_at,
         u.name AS user_name, u.email AS user_email,
         cu.name AS confirmed_by_name
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       LEFT JOIN users cu ON cu.id = o.confirmed_by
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
       FROM order_status_history WHERE order_id = ?
       ORDER BY created_at ASC,
         FIELD(status, 'pending','paid','processing','packing','shipped','arrived','delivered','cancelled')`,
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
        tracking_number: order.tracking_number ?? null,
        confirmed_at: order.confirmed_at ?? null,
        confirmed_by_name: order.confirmed_by_name ?? null,
        can_confirm: order.status === "arrived",
        full_name: order.full_name,
        phone: order.phone,
        address: order.address,
        city: order.city,
        postal_code: order.postal_code,
        latitude: order.latitude == null ? null : Number(order.latitude),
        longitude: order.longitude == null ? null : Number(order.longitude),
        subtotal: Number(order.subtotal),
        card_total: Number(order.card_total),
        wrapping_total: Number(order.wrapping_total),
        shipping_cost: Number(order.shipping_cost),
        admin_fee: Number(order.admin_fee),
        tax: Number(order.tax),
        discount: Number(order.discount),
        total: Number(order.total),
        notes: order.notes,
        shipping_method: order.shipping_method ?? null,
        shipping_service_label:
          order.shipping_service_label ?? order.shipping_method ?? null,
        shipping_distance_meters:
          order.shipping_distance_meters == null
            ? null
            : Number(order.shipping_distance_meters),
        shipping_duration_seconds:
          order.shipping_duration_seconds == null
            ? null
            : Number(order.shipping_duration_seconds),
        shipping_eta_label: order.shipping_eta_label ?? null,
        shipping_eta_date: order.shipping_eta_date ?? null,
        shipping_zone_label: order.shipping_zone_label ?? null,
        shipping_province: order.shipping_province ?? null,
        shipping_weight_grams:
          order.shipping_weight_grams == null
            ? null
            : Number(order.shipping_weight_grams),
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

// PATCH /api/admin/orders/[id]
// Menyimpan / memperbarui nomor resi pesanan.
// Body: { tracking_number: string }
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { id } = await params;
    const body = await request.json().catch(() => null);
    const trackingNumber = String(body?.tracking_number ?? "").trim();

    if (trackingNumber.length > 150) {
      return NextResponse.json(
        { message: "Nomor resi maksimal 150 karakter." },
        { status: 400 }
      );
    }

    const [orderRows] = await pool.execute(
      `SELECT id, order_code, status FROM orders WHERE id = ? LIMIT 1`,
      [id]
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
        { message: "Pesanan yang dibatalkan tidak dapat diubah." },
        { status: 400 }
      );
    }

    await pool.execute(
      `UPDATE orders SET tracking_number = ?, updated_at = NOW() WHERE id = ?`,
      [trackingNumber || null, id]
    );

    return NextResponse.json({
      message: trackingNumber
        ? "Nomor resi berhasil disimpan."
        : "Nomor resi berhasil dihapus.",
      data: { id, tracking_number: trackingNumber || null },
    });
  } catch (error: any) {
    console.error("PATCH /api/admin/orders/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal menyimpan nomor resi." },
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