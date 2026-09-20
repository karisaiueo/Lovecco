import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUserId } from "../../../lib/session";

// GET /api/user/notifications
// Daftar notifikasi untuk user yang sedang login (dipakai di halaman
// "My Notifications" milik pembeli).
export async function GET() {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const [rows] = await pool.query(
      `SELECT
        id,
        type,
        title,
        title_en,
        message,
        message_en,
        order_id,
        is_read,
        created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [userId]
    );

    const [unreadRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0`,
      [userId]
    );

    const unread = Number((unreadRows as any[])[0]?.total ?? 0);

    const data = (rows as any[]).map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      title_en: row.title_en,
      message: row.message,
      message_en: row.message_en,
      order_id: row.order_id ?? null,
      is_read: Boolean(row.is_read),
      created_at: row.created_at,
    }));

    return NextResponse.json({ data, unread });
  } catch (error: any) {
    console.error("GET /api/user/notifications error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal mengambil notifikasi." },
      { status: 500 }
    );
  }
}

// PUT /api/user/notifications
// Tandai notifikasi sebagai dibaca. Body:
//   { ids: ["..."] }   -> tandai beberapa notifikasi
//   { all: true }      -> tandai semua notifikasi sebagai dibaca
export async function PUT(request: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const ids: string[] = Array.isArray(body?.ids) ? body.ids : [];
    const markAll = Boolean(body?.all);

    if (markAll) {
      await pool.execute(
        `UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`,
        [userId]
      );
    } else if (ids.length > 0) {
      const placeholders = ids.map(() => "?").join(", ");
      await pool.execute(
        `UPDATE notifications SET is_read = 1
         WHERE user_id = ? AND id IN (${placeholders})`,
        [userId, ...ids]
      );
    } else {
      return NextResponse.json({ message: "Tidak ada data yang diperbarui." }, { status: 400 });
    }

    return NextResponse.json({ data: { ok: true } });
  } catch (error: any) {
    console.error("PUT /api/user/notifications error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memperbarui notifikasi." },
      { status: 500 }
    );
  }
}

// DELETE /api/user/notifications
// Hapus notifikasi. Body: { ids: ["..."] } atau { all: true }.
export async function DELETE(request: Request) {
  try {
    const userId = await getSessionUserId();

    if (!userId) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const ids: string[] = Array.isArray(body?.ids) ? body.ids : [];
    const deleteAll = Boolean(body?.all);

    if (deleteAll) {
      await pool.execute(`DELETE FROM notifications WHERE user_id = ?`, [userId]);
    } else if (ids.length > 0) {
      const placeholders = ids.map(() => "?").join(", ");
      await pool.execute(
        `DELETE FROM notifications WHERE user_id = ? AND id IN (${placeholders})`,
        [userId, ...ids]
      );
    } else {
      return NextResponse.json({ message: "Tidak ada data yang dihapus." }, { status: 400 });
    }

    return NextResponse.json({ data: { ok: true } });
  } catch (error: any) {
    console.error("DELETE /api/user/notifications error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal menghapus notifikasi." },
      { status: 500 }
    );
  }
}