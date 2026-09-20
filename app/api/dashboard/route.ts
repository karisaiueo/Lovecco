import { NextResponse } from "next/server";
import {pool} from "../../lib/db";
import { getSessionUser } from "../../lib/session";

async function requireAdmin() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  if (sessionUser.role !== "admin") {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  return null;
}

// GET /api/dashboard -> total order + 5 order terbaru
// Pengganti: supabase.from("orders").select(..., {count:"exact", head:true}) + select().limit(5)
export async function GET() {
  try {
    const guardError = await requireAdmin();
    if (guardError) return guardError;

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM orders`
    );
    const totalOrders = (countRows as any[])[0]?.total ?? 0;

    const [recentRows] = await pool.query(
      `SELECT id, order_code, full_name, total, status
       FROM orders
       ORDER BY created_at DESC
       LIMIT 5`
    );

    return NextResponse.json({
      data: {
        totalOrders,
        recentOrders: recentRows,
      },
    });
  } catch (err: any) {
    console.error("GET /api/dashboard error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
