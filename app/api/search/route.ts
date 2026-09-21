import { NextResponse } from "next/server";
import { pool } from "../../lib/db";

// GET /api/search?q=...
// Cari produk aktif berdasarkan nama dan/atau deskripsi. Maksimal 12 hasil.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = String(searchParams.get("q") ?? "").trim();

    if (!q) {
      return NextResponse.json({ data: [] });
    }

    const pattern = `%${q}%`;

    const [rows] = await pool.query(
      `SELECT
         p.id,
         (SELECT COUNT(*)
          FROM products p2
          WHERE p2.created_at < p.created_at
             OR (p2.created_at = p.created_at AND p2.id <= p.id)) AS product_number,
         p.name,
         p.short_description,
         p.description,
         p.price,
         p.image_url,
         p.stock,
         p.is_active,
         p.category_id,
         c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1
         AND (p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ?)
       ORDER BY p.created_at DESC
       LIMIT 12`,
      [pattern, pattern, pattern]
    );

    const data = (rows as any[]).map((row) => {
      const { category_name, ...rest } = row;

      return {
        ...rest,
        is_active: Boolean(row.is_active),
        categories: category_name
          ? { name: category_name }
          : null,
      };
    });

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error("GET /api/search error:", error);

    return NextResponse.json(
      {
        error: error?.message || "Gagal mencari produk",
      },
      { status: 500 }
    );
  }
}