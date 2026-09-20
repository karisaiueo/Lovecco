import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";

type RouteContext = { params: Promise<{ id: string }> };

// PATCH /api/user/notifications/[id]  -> tandai satu notifikasi sudah dibaca
// DELETE /api/user/notifications/[id] -> hapus satu notifikasi
export async function PATCH(_request: Request, { params }: RouteContext) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "customer") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { id } = await params;

    await pool.execute(
      `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
      [id, sessionUser.id]
    );

    return NextResponse.json({ message: "Notifikasi ditandai telah dibaca." });
  } catch (error: any) {
    console.error("PATCH /api/user/notifications/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal memperbarui notifikasi." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "customer") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { id } = await params;

    await pool.execute(
      `DELETE FROM notifications WHERE id = ? AND user_id = ?`,
      [id, sessionUser.id]
    );

    return NextResponse.json({ message: "Notifikasi dihapus." });
  } catch (error: any) {
    console.error("DELETE /api/user/notifications/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal menghapus notifikasi." },
      { status: 500 }
    );
  }
}