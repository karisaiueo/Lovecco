import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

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

const PRODUCT_SELECT = `
  SELECT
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
`;

function toProductDto(row: any) {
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
  };
}

async function getProduct(id: string) {
  const [rows] = await pool.execute(
    `${PRODUCT_SELECT} WHERE p.id = ? LIMIT 1`,
    [id]
  );
  return (rows as any[])[0] ?? null;
}

// GET /api/stock/[id]
// Detail produk by id (join kategori).
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireAdmin();
    if (!sessionUser) return sessionUser;

    const { id } = await params;

    const row = await getProduct(id);

    if (!row) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: toProductDto(row) });
  } catch (error: any) {
    console.error("GET /api/stock/[id] error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal mengambil produk." },
      { status: 500 }
    );
  }
}

// PATCH /api/stock/[id]
// Update stok &/atau status aktif produk. Body: { stock?, is_active? }
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireAdmin();
    if (!sessionUser) return sessionUser;

    const { id } = await params;
    const body = await request.json();

    if (!(await getProduct(id))) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    const sets: string[] = [];
    const values: any[] = [];

    if (body.stock !== undefined) {
      const stock = Number(body.stock);

      if (!Number.isInteger(stock) || stock < 0) {
        return NextResponse.json({ error: "Stok tidak valid." }, { status: 400 });
      }

      sets.push("stock = ?");
      values.push(stock);
    }

    if (body.is_active !== undefined) {
      sets.push("is_active = ?");
      values.push(body.is_active ? 1 : 0);
    }

    if (sets.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada data yang diperbarui." },
        { status: 400 }
      );
    }

    sets.push("updated_at = NOW()");

    await pool.execute(
      `UPDATE products SET ${sets.join(", ")} WHERE id = ?`,
      [...values, id]
    );

    return NextResponse.json({
      message: "Produk berhasil diperbarui.",
      data: { ok: true },
    });
  } catch (error: any) {
    console.error("PATCH /api/stock/[id] error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memperbarui produk." },
      { status: 500 }
    );
  }
}

// DELETE /api/stock/[id]
// Soft-delete: nonaktifkan produk (is_active = 0). Baris tidak dihapus
// karena masih direferensikan oleh order_items.
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireAdmin();
    if (!sessionUser) return sessionUser;

    const { id } = await params;

    if (!(await getProduct(id))) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    await pool.execute(
      `UPDATE products SET is_active = 0, updated_at = NOW() WHERE id = ?`,
      [id]
    );

    return NextResponse.json({
      message: "Produk berhasil dinonaktifkan.",
      data: { ok: true },
    });
  } catch (error: any) {
    console.error("DELETE /api/stock/[id] error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal menonaktifkan produk." },
      { status: 500 }
    );
  }
}