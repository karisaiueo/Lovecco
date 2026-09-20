import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

// GET /api/admin/analytics
// Data ringkasan performa toko: revenue, jumlah order, user aktif,
// pendapatan mingguan (4 minggu terakhir), dan produk terlaris.
export async function GET() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const now = new Date();

    const [orderRows] = await pool.query(
      `SELECT id, total, status, created_at
       FROM orders`
    );

    const orders = orderRows as any[];

    const [userRow] = await pool.query(
      `SELECT COUNT(*) AS total FROM users WHERE role = 'customer'`
    );

    const totalCustomers = Number((userRow as any[])[0]?.total ?? 0);

    const calculatedOrders = orders.filter((o) => o.status !== "cancelled");

    const totalRevenue = calculatedOrders.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0
    );

    const paidRevenue = orders
      .filter((o) => ["delivered", "shipped", "processing"].includes(o.status))
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    // ---- Perbandingan bulan ini vs bulan lalu ----
    const startThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startLastMonth = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1
    );

    const isInMonth = (o: any, start: Date, end: Date) => {
      const d = new Date(o.created_at);
      return d >= start && d < end;
    };

    const thisMonthOrders = calculatedOrders.filter((o) =>
      isInMonth(o, startThisMonth, now)
    );
    const lastMonthOrders = calculatedOrders.filter((o) =>
      isInMonth(o, startLastMonth, startThisMonth)
    );

    const thisMonthRevenue = thisMonthOrders.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0
    );
    const lastMonthRevenue = lastMonthOrders.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0
    );

    const revenueGrowth =
      lastMonthRevenue > 0
        ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100
        : 0;

    const orderGrowth =
      lastMonthOrders.length > 0
        ? ((thisMonthOrders.length - lastMonthOrders.length) /
            lastMonthOrders.length) *
          100
        : 0;

    const conversionRate =
      orders.length > 0
        ? (calculatedOrders.length / orders.length) * 100
        : 0;

    // ---- Pendapatan 4 minggu terakhir ----
    const weeks: { label: string; amount: number }[] = [];

    for (let i = 3; i >= 0; i -= 1) {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - (7 * i + now.getDay() ? 0 : 0) + 1);
      weekStart.setHours(0, 0, 0, 0);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);

      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const rows = calculatedOrders.filter((o) => {
        const d = new Date(o.created_at);
        return d >= weekStart && d < weekEnd;
      });

      weeks.push({
        label: `Week ${4 - i}`,
        amount: rows.reduce((sum, o) => sum + Number(o.total || 0), 0),
      });
    }

    const maxWeekRevenue = Math.max(
      1,
      ...weeks.map((w) => w.amount)
    );

    // ---- Produk terlaris ----
    const [itemRows] = await pool.query(
      `SELECT oi.product_name, oi.subtotal, oi.quantity, o.created_at
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.status <> 'cancelled'`
    );

    const productMap = new Map<
      string,
      { name: string; units: number; revenue: number; created_at: Date | null }
    >();

    (itemRows as any[]).forEach((r) => {
      const key = r.product_name || "Tanpa Nama";
      const entry = productMap.get(key) || {
        name: key,
        units: 0,
        revenue: 0,
        created_at: null,
      };

      entry.units += Number(r.quantity || 0);
      entry.revenue += Number(r.subtotal || 0);

      if (!entry.created_at || new Date(r.created_at) > new Date(entry.created_at)) {
        entry.created_at = r.created_at ? new Date(r.created_at) : null;
      }

      productMap.set(key, entry);
    });

    const topProducts = [...productMap.values()]
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
      .map((p) => {
        const lastSeen = p.created_at;

        // Pertumbuhan disederhanakan: dari revenue produk terhadap total revenue.
        const growth =
          totalRevenue > 0 ? (p.revenue / totalRevenue) * 100 : 0;

        return {
          name: p.name,
          sales: p.units,
          revenue: p.revenue,
          orders: 0,
          growth: lastSeen ? growth.toFixed(1) : "0.0",
        };
      });

    return NextResponse.json({
      data: {
        summary: {
          total_revenue: totalRevenue,
          paid_revenue: paidRevenue,
          total_orders: orders.length,
          completed_orders: orders.filter((o) => o.status === "delivered").length,
          total_customers: totalCustomers,
          conversion_rate: conversionRate,
          revenue_growth: revenueGrowth,
          order_growth: orderGrowth,
        },
        revenue_weeks: weeks.map((w) => ({
          ...w,
          percent: Math.round((w.amount / maxWeekRevenue) * 100),
        })),
        top_products: topProducts,
      },
    });
  } catch (error: any) {
    console.error("GET /api/admin/analytics error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil data analitik." },
      { status: 500 }
    );
  }
}