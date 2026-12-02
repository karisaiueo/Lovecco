import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";
import { ORDER_STATUS_LABELS_ID } from "../../../lib/order-status";

const STATUS_LABELS = ORDER_STATUS_LABELS_ID;

// GET /api/user/orders
// Daftar pesanan milik user yang sedang login, paling baru dulu.
export async function GET() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "customer") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const [rows] = await pool.execute(
      `SELECT o.id, o.order_code, o.full_name, o.phone, o.address, o.city, o.postal_code,
              o.latitude, o.longitude,
              o.subtotal, o.card_total, o.shipping_cost, o.discount, o.total, o.notes,
              o.shipping_method, o.shipping_service_label, o.shipping_distance_meters,
              o.shipping_duration_seconds, o.shipping_eta_label, o.shipping_eta_date,
              o.shipping_zone_label, o.shipping_province, o.shipping_weight_grams,
              o.status, o.tracking_number, o.confirmed_at, o.created_at, o.updated_at,
              p.payment_method
       FROM orders o
       LEFT JOIN payments p ON p.order_id = o.id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [sessionUser.id]
    );

    const orders = await Promise.all(
      (rows as any[]).map(async (row) => {
        const [itemRows] = await pool.execute(
          `SELECT oi.product_name, oi.product_id, oi.id AS order_item_id,
                  p.image_url,
                  (SELECT COUNT(*) FROM reviews r WHERE r.order_item_id = oi.id) AS reviewed
           FROM order_items oi
           LEFT JOIN products p ON p.id = oi.product_id
           WHERE oi.order_id = ? ORDER BY oi.created_at ASC LIMIT 5`,
          [row.id]
        );

        const items = (itemRows as any[]).map((it) => ({
          product_name: it.product_name,
          product_id: it.product_id,
          order_item_id: it.order_item_id,
          image_url: it.image_url ?? "",
          reviewed: Number(it.reviewed) > 0,
        }));

        return {
          id: row.id,
          order_code: row.order_code,
          full_name: row.full_name,
          phone: row.phone,
          address: row.address,
          city: row.city,
          postal_code: row.postal_code,
          subtotal: Number(row.subtotal),
          card_total: Number(row.card_total),
          shipping_cost: Number(row.shipping_cost),
          discount: Number(row.discount),
          total: Number(row.total),
          notes: row.notes,
          latitude: row.latitude == null ? null : Number(row.latitude),
          longitude: row.longitude == null ? null : Number(row.longitude),
          shipping_method: row.shipping_method ?? null,
          shipping_service_label:
            row.shipping_service_label ?? row.shipping_method ?? null,
          shipping_distance_meters:
            row.shipping_distance_meters == null
              ? null
              : Number(row.shipping_distance_meters),
          shipping_duration_seconds:
            row.shipping_duration_seconds == null
              ? null
              : Number(row.shipping_duration_seconds),
          shipping_eta_label: row.shipping_eta_label ?? null,
          shipping_eta_date: row.shipping_eta_date ?? null,
          shipping_zone_label: row.shipping_zone_label ?? null,
          shipping_province: row.shipping_province ?? null,
          shipping_weight_grams:
            row.shipping_weight_grams == null
              ? null
              : Number(row.shipping_weight_grams),
          status: row.status,
          status_label: STATUS_LABELS[row.status] ?? row.status,
          tracking_number: row.tracking_number ?? null,
          confirmed_at: row.confirmed_at ?? null,
          can_confirm: row.status === "arrived",
          payment_method: row.payment_method,
          created_at: row.created_at,
          items,
          item_count: items.length,
        };
      })
    );

    return NextResponse.json({ data: orders });
  } catch (error: any) {
    console.error("GET /api/user/orders error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil pesanan." },
      { status: 500 }
    );
  }
}