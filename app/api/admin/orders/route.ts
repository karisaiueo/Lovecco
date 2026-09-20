import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

const STATUS_LABELS: Record<string, string> = {
  pending: "Menunggu Proses",
  processing: "Dikemas",
  shipped: "Dikirim",
  delivered: "Selesai",
  cancelled: "Dibatalkan",
};

// GET /api/admin/orders
// Daftar semua pesanan (opsional filter status & pencarian kode).
export async function GET(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") ?? "").toLowerCase();
    const q = (searchParams.get("q") ?? "").trim();

    const where: string[] = [];
    const params: string[] = [];

    if (status && ["pending", "processing", "shipped", "delivered", "cancelled"].includes(status)) {
      where.push("o.status = ?");
      params.push(status);
    }

    if (q) {
      where.push("(o.order_code LIKE ? OR o.full_name LIKE ?)");
      params.push(`%${q}%`, `%${q}%`);
    }

    const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await pool.query(
      `SELECT
         o.id, o.order_code, o.full_name, o.phone, o.city, o.total,
         o.status, o.created_at, o.updated_at,
         u.email AS user_email, u.name AS user_name,
         p.payment_method, p.payment_status
       FROM orders o
       LEFT JOIN users u ON u.id = o.user_id
       LEFT JOIN payments p ON p.order_id = o.id
       ${whereClause}
       ORDER BY o.created_at DESC
       LIMIT 500`,
      params
    );

    const orders = (rows as any[]).map((row) => ({
      id: row.id,
      order_code: row.order_code,
      full_name: row.full_name,
      phone: row.phone,
      city: row.city,
      total: Number(row.total),
      status: row.status,
      status_label: STATUS_LABELS[row.status] ?? row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      user: row.user_id
        ? { id: row.user_id, name: row.user_name, email: row.user_email }
        : null,
      payment_method: row.payment_method,
      payment_status: row.payment_status,
    }));

    const [countRow] = await pool.query(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing,
         SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) AS shipped,
         SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
         SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
       FROM orders`
    );

    const c = (countRow as any[])[0];

    return NextResponse.json({
      data: orders,
      label: STATUS_LABELS,
      stats: {
        total: Number(c?.total ?? 0),
        pending: Number(c?.pending ?? 0),
        processing: Number(c?.processing ?? 0),
        shipped: Number(c?.shipped ?? 0),
        delivered: Number(c?.delivered ?? 0),
        cancelled: Number(c?.cancelled ?? 0),
      },
    });
  } catch (error: any) {
    console.error("GET /api/admin/orders error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil pesanan." },
      { status: 500 }
    );
  }
}