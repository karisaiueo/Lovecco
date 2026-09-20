import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";

async function requireAdmin() {
  const user = await getSessionUser();

  if (!user) return { error: NextResponse.json({ message: "Unauthorized." }, { status: 401 }) };

  if (user.role !== "admin") return { error: NextResponse.json({ message: "Forbidden." }, { status: 403 }) };

  return { user };
}

// PUT /api/admin/notifications/[id]  -> tandai sudah dibaca
// PUT /api/admin/notifications/read-all -> tandai semua sudah dibaca
// DELETE /api/admin/notifications/[id] -> hapus notifikasi
export async function PUT(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, error } = await requireAdmin();

    if (error) return error;

    const { id } = await params;

    if (id === "read-all") {
      await pool.execute(
        `UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`,
        [user!.id]
      );

      return NextResponse.json({ message: "Semua notifikasi ditandai telah dibaca." });
    }

    await pool.execute(
      `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
      [id, user!.id]
    );

    return NextResponse.json({ message: "Notifikasi ditandai telah dibaca." });
  } catch (error: any) {
    console.error("PUT /api/admin/notifications/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal memperbarui notifikasi." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, error } = await requireAdmin();

    if (error) return error;

    const { id } = await params;

    await pool.execute(
      `DELETE FROM notifications WHERE id = ? AND user_id = ?`,
      [id, user!.id]
    );

    return NextResponse.json({ message: "Notifikasi dihapus." });
  } catch (error: any) {
    console.error("DELETE /api/admin/notifications/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal menghapus notifikasi." },
      { status: 500 }
    );
  }
}