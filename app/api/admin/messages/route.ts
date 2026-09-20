import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

// GET /api/admin/messages
// Daftar pesan dari user (Mail Message). Hanya untuk admin.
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
      `SELECT id, user_id, name, email, message, status,
              admin_reply, created_at, updated_at
       FROM contact_messages
       ORDER BY created_at DESC`
    );

    const messages = (rows as any[]).map((row) => ({
      id: row.id,
      user_id: row.user_id,
      name: row.name,
      email: row.email,
      message: row.message,
      status: row.status,
      admin_reply: row.admin_reply,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    return NextResponse.json({ data: messages });
  } catch (error: any) {
    console.error("GET /api/admin/messages error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal mengambil pesan." },
      { status: 500 }
    );
  }
}