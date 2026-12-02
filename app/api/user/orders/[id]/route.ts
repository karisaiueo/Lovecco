import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";
import { ORDER_STATUS_LABELS_ID } from "../../../../lib/order-status";

const STATUS_LABELS = ORDER_STATUS_LABELS_ID;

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
      `SELECT o.id, o.order_code, o.full_name, o.phone, o.address, o.city, o.postal_code,
              o.latitude, o.longitude,
              o.subtotal, o.card_total, o.wrapping_total, o.shipping_cost, o.admin_fee,
              o.tax, o.discount, o.total, o.notes, o.status, o.tracking_number,
              o.shipping_method, o.shipping_service_label, o.shipping_distance_meters,
              o.shipping_duration_seconds, o.shipping_eta_label, o.shipping_eta_date,
              o.shipping_zone_label, o.shipping_province, o.shipping_weight_grams,
              o.confirmed_at, o.confirmed_by, o.cancellation_reason, o.cancelled_at,
              o.created_at, o.updated_at, cu.name AS confirmed_by_name,
              u.name AS customer_name, u.email AS customer_email
       FROM orders o
       LEFT JOIN users cu ON cu.id = o.confirmed_by
        LEFT JOIN users u ON u.id = o.user_id
       WHERE o.user_id = ? AND (o.id = ? OR o.order_code = ?)
       LIMIT 1`,
      [sessionUser.id, id, id]
    );

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- MySQL rows are untyped.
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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- MySQL rows are untyped.
    const payment = (paymentRows as any[])[0] ?? null;

    const [itemRows] = await pool.execute(
      `SELECT oi.id, oi.product_id, oi.product_name, oi.quantity, oi.unit_price,
              oi.subtotal, p.image_url,
              (SELECT COUNT(*) FROM reviews r WHERE r.order_item_id = oi.id) AS reviewed
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ? ORDER BY oi.created_at ASC`,
      [order.id]
    );

    const items = await Promise.all(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- MySQL rows are untyped.
      (itemRows as any[]).map(async (item) => {
        const [custRows] = await pool.execute(
          `SELECT size_name, size_quantity, flower_name, color_name,
                  card_enabled, card_message, card_price, wrapping, notes
           FROM order_item_customizations WHERE order_item_id = ? LIMIT 1`,
          [item.id]
        );

        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- MySQL rows are untyped.
        const cust = (custRows as any[])[0] ?? null;

        return {
          id: item.id,
          product_id: item.product_id ?? null,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
          subtotal: Number(item.subtotal),
          image_url: item.image_url ?? "",
          reviewed: Number(item.reviewed) > 0,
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
        tracking_number: order.tracking_number ?? null,
        confirmed_at: order.confirmed_at ?? null,
        confirmed_by_name: order.confirmed_by_name ?? null,
        can_confirm: order.status === "arrived",
        cancellation_reason: order.cancellation_reason,
        cancelled_at: order.cancelled_at,
        created_at: order.created_at,
        subtotal: Number(order.subtotal),
        card_total: Number(order.card_total),
        wrapping_total: Number(order.wrapping_total),
        shipping_cost: Number(order.shipping_cost),
        admin_fee: Number(order.admin_fee),
        tax: Number(order.tax),
        discount: Number(order.discount),
        total: Number(order.total),
        notes: order.notes,
        full_name: order.full_name,
        customer_name: order.customer_name,
        customer_email: order.customer_email,
        phone: order.phone,
        address: order.address,
        city: order.city,
        postal_code: order.postal_code,
        latitude: order.latitude == null ? null : Number(order.latitude),
        longitude: order.longitude == null ? null : Number(order.longitude),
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- MySQL errors are untyped.
  } catch (error: any) {
    console.error("GET /api/user/orders/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil detail pesanan." },
      { status: 500 }
    );
  }
}