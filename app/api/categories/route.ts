import { NextResponse } from "next/server";
import { pool } from "../../lib/db";

// GET /api/categories -> daftar kategori, urut nama (pengganti supabase.from("categories").select())
export async function GET() {
  try {
    const [rows] = await pool.query(
      "SELECT id, name FROM categories ORDER BY name ASC"
    );
    return NextResponse.json({ data: rows });
  } catch (err: any) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
