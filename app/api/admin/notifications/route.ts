import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

async function requireAdmin() {
  const user = await getSessionUser();

  if (!user) return { error: NextResponse.json({ message: "Unauthorized." }, { status: 401 }) };

  if (user.role !== "admin") return { error: NextResponse.json({ message: "Forbidden." }, { status: 403 }) };

  return { user };
}

// GET /api/admin/notifications
// Daftar notifikasi milik admin yang sedang login + jumlah belum dibaca.
export async function GET() {
  try {
    const { user, error } = await requireAdmin();

    if (error) return error;

    const [rows] = await pool.execute(
      `SELECT id, type, title, title_en, message, message_en, order_id, is_read, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 100`,
      [user!.id]
    );

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0`,
      [user!.id]
    );

    const unreadCount = Number((countRows as { total: number }[])[0]?.total ?? 0);

    return NextResponse.json({
      data: rows,
      unread_count: unreadCount,
    });
  } catch (error: any) {
    console.error("GET /api/admin/notifications error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil notifikasi." },
      { status: 500 }
    );
  }
}