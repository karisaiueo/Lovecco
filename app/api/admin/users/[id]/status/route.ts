import { NextResponse } from "next/server";
import { pool } from "../../../../../lib/db";
import { getSessionUser } from "../../../../../lib/session";

// PUT /api/admin/users/[id]/status
// Block / unblock user. Hanya admin. Gunakan UPDATE, tidak membuat user baru.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { id } = await params;

    // Admin tidak boleh memblokir dirinya sendiri.
    if (id === sessionUser.id) {
      return NextResponse.json(
        { message: "Tidak dapat mengubah status akun admin sendiri." },
        { status: 400 }
      );
    }

    const [existing] = await pool.execute(
      `SELECT id, role FROM users WHERE id = ? LIMIT 1`,
      [id]
    );

    const user = (existing as Array<{ id: string; role: string }>)[0];

    if (!user) {
      return NextResponse.json(
        { message: "User tidak ditemukan." },
        { status: 404 }
      );
    }

    // Jangan izinkan admin memblokir admin lain.
    if (user.role === "admin") {
      return NextResponse.json(
        { message: "Tidak dapat memblokir akun admin." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const status = String(body.status ?? "").toLowerCase();

    if (status !== "active" && status !== "blocked") {
      return NextResponse.json(
        { message: "Status harus active atau blocked." },
        { status: 400 }
      );
    }

    await pool.execute(`UPDATE users SET status = ? WHERE id = ?`, [status, id]);

    // Kalau user diblokir, hapus semua session-nya supaya langsung tidak bisa login.
    if (status === "blocked") {
      await pool.execute(`DELETE FROM sessions WHERE user_id = ?`, [id]);
    }

    return NextResponse.json({
      message:
        status === "active"
          ? "User berhasil dibuka blokirnya."
          : "User berhasil diblokir.",
      data: { id, status },
    });
  } catch (error: any) {
    console.error("PUT /api/admin/users/[id]/status error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal memperbarui status user." },
      { status: 500 }
    );
  }
}