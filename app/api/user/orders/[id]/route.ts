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

// GET /api/user/orders/[id]
// Detail pesanan milik user yang sedang login, dicari via id atau order_code.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
      `SELECT id, order_code, full_name, phone, address, city, postal_code,
              subtotal, card_total, shipping_cost, discount, total, notes,
              status, cancellation_reason, cancelled_at, created_at, updated_at
       FROM orders
       WHERE user_id = ? AND (id = ? OR order_code = ?)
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

    const [paymentRows] = await pool.execute(
      `SELECT payment_method, payment_status, amount FROM payments
       WHERE order_id = ? LIMIT 1`,
      [order.id]
    );

    const payment = (paymentRows as any[])[0] ?? null;

    const [itemRows] = await pool.execute(
      `SELECT oi.id, oi.product_name, oi.quantity, oi.unit_price, oi.subtotal, p.image_url
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ? ORDER BY oi.created_at ASC`,
      [order.id]
    );

    const items = await Promise.all(
      (itemRows as any[]).map(async (item) => {
        const [custRows] = await pool.execute(
          `SELECT size_name, size_quantity, flower_name, color_name,
                  card_enabled, card_message, card_price, wrapping, notes
           FROM order_item_customizations WHERE order_item_id = ? LIMIT 1`,
          [item.id]
        );

        const cust = (custRows as any[])[0] ?? null;

        return {
          id: item.id,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
          subtotal: Number(item.subtotal),
          image_url: item.image_url ?? "",
          customization: cust
            ? {
                size_name: cust.size_name,
                size_quantity: cust.size_quantity,
                flower_name: cust.flower_name,
                color_name: cust.color_name,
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
        cancellation_reason: order.cancellation_reason,
        cancelled_at: order.cancelled_at,
        created_at: order.created_at,
        subtotal: Number(order.subtotal),
        card_total: Number(order.card_total),
        shipping_cost: Number(order.shipping_cost),
        discount: Number(order.discount),
        total: Number(order.total),
        notes: order.notes,
        full_name: order.full_name,
        phone: order.phone,
        address: order.address,
        city: order.city,
        postal_code: order.postal_code,
        payment: payment
          ? {
              payment_method: payment.payment_method,
              payment_status: payment.payment_status,
              amount: Number(payment.amount),
            }
          : null,
        items,
      },
    });
  } catch (error: any) {
    console.error("GET /api/user/orders/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil detail pesanan." },
      { status: 500 }
    );
  }
}