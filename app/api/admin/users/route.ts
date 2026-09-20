import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

// GET /api/admin/users
// Daftar semua user + statistik. Hanya untuk admin.
export async function GET() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const [rows] = await pool.query(
      `SELECT id, name, username, email, phone, profile_image,
              role, status, created_at
       FROM users
       ORDER BY created_at DESC`
    );

    const users = (rows as any[]).map((row) => ({
      id: row.id,
      name: row.name,
      username: row.username,
      email: row.email,
      phone: row.phone,
      profile_image: row.profile_image,
      role: row.role,
      status: row.status,
      created_at: row.created_at,
    }));

    const total = users.length;
    const active = users.filter((u) => u.status === "active").length;
    const blocked = users.filter((u) => u.status === "blocked").length;
    const admins = users.filter((u) => u.role === "admin").length;

    return NextResponse.json({
      data: users,
      stats: { total, active, blocked, admins },
    });
  } catch (error: any) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil data user." },
      { status: 500 }
    );
  }
}