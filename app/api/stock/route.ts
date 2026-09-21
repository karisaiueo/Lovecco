import { NextResponse } from "next/server";
import { pool } from "../../lib/db";
import { getSessionUser } from "../../lib/session";

async function requireAdmin() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  if (sessionUser.role !== "admin") {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  return sessionUser;
}

// GET /api/stock
// Daftar semua produk (aktif & nonaktif) beserta stok per size untuk
// halaman Stock Management admin. Urut mulai dari produk terbaru.
export async function GET() {
  try {
    const [rows] = await pool.query(
      `SELECT
         p.id,
         (SELECT COUNT(*)
          FROM products p2
          WHERE p2.created_at < p.created_at
             OR (p2.created_at = p.created_at AND p2.id <= p.id)) AS product_number,
         p.name, p.description, p.price, p.image_url,
         p.stock, p.is_active, p.category_id, p.created_at,
         c.name AS category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.created_at DESC`
    );

    const products = rows as any[];

    const data = await Promise.all(
      products.map(async (row) => {
        const [sizeRows] = await pool.query(
          `SELECT id, name, quantity, stock, price, sort_order
           FROM product_sizes
           WHERE product_id = ?
           ORDER BY sort_order ASC`,
          [row.id]
        );

        return {
          id: row.id,
          product_number: Number(row.product_number ?? 0),
          name: row.name,
          description: row.description,
          price: Number(row.price),
          image_url: row.image_url,
          stock: Number(row.stock),
          is_active: Boolean(row.is_active),
          category_id: row.category_id,
          category_name: row.category_name,
          created_at: row.created_at,
          sizes: (sizeRows as any[]).map((size) => ({
            id: size.id,
            name: size.name,
            quantity: Number(size.quantity ?? 0),
            stock: Number(size.stock ?? 0),
            price: Number(size.price ?? 0),
            sort_order: Number(size.sort_order ?? 0),
          })),
        };
      })
    );

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error("GET /api/stock error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal mengambil data stok." },
      { status: 500 }
    );
  }
}

// POST /api/stock
// Body: { product_id, stock_delta } -> tambah stok produk.
export async function POST(request: Request) {
  try {
    const sessionUser = await requireAdmin();
    if (!sessionUser) return sessionUser;

    const body = await request.json();

    const productId = String(body?.product_id ?? "").trim();
    const stockDelta = Number(body?.stock_delta);

    if (!productId) {
      return NextResponse.json(
        { error: "Product ID wajib diisi." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(stockDelta) || stockDelta <= 0) {
      return NextResponse.json(
        { error: "Jumlah stok yang ditambahkan tidak valid." },
        { status: 400 }
      );
    }

    const [productRows] = await pool.execute(
      `SELECT id FROM products WHERE id = ? LIMIT 1`,
      [productId]
    );

    if ((productRows as any[]).length === 0) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    await pool.execute(
      `UPDATE products
       SET stock = GREATEST(stock + ?, 0), updated_at = NOW()
       WHERE id = ?`,
      [stockDelta, productId]
    );

    return NextResponse.json({
      data: { ok: true },
      message: "Stok produk berhasil ditambahkan.",
    });
  } catch (error: any) {
    console.error("POST /api/stock error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal menyimpan data stok." },
      { status: 500 }
    );
  }
}