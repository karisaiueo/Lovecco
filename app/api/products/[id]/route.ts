import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

async function requireAdmin() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return { sessionUser, error: NextResponse.json({ message: "Unauthorized." }, { status: 401 }) };
  }

  if (sessionUser.role !== "admin") {
    return { sessionUser, error: NextResponse.json({ message: "Forbidden." }, { status: 403 }) };
  }

  return { sessionUser, error: null };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Product ID tidak ditemukan." },
        { status: 400 }
      );
    }

    const [rows] = await pool.query(
      `
      SELECT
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
        c.name AS category_name,
        (SELECT COALESCE(AVG(r.rating), 0)
         FROM reviews r
         WHERE r.product_id = p.id AND r.status = 'published') AS rating,
        (SELECT COUNT(*)
         FROM reviews r
         WHERE r.product_id = p.id AND r.status = 'published') AS rating_count
      FROM products p
      LEFT JOIN categories c
        ON c.id = p.category_id
      WHERE p.id = ?
      LIMIT 1
      `,
      [id]
    );

    const products = rows as any[];

    if (products.length === 0) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    const product = products[0];

    const [sizeRows] = await pool.query(
      `SELECT id, name, quantity, stock, price, sort_order
       FROM product_sizes
       WHERE product_id = ?
       ORDER BY sort_order ASC`,
      [id]
    );

    return NextResponse.json({
      data: {
        id: String(product.id),
        product_number: Number(product.product_number ?? 0),
        name: product.name,
        short_description: product.short_description ?? "",
        description: product.description ?? null,
        price: Number(product.price ?? 0),
        image_url: product.image_url ?? null,
        stock: Number(product.stock ?? 0),
        is_active: Boolean(product.is_active),
        rating: Number(product.rating ?? 0),
        rating_count: Number(product.rating_count ?? 0),
        category_id: product.category_id
          ? String(product.category_id)
          : null,
        categories: product.category_name
          ? {
              name: product.category_name,
            }
          : null,
        sizes: (sizeRows as any[]).map((size) => ({
          id: size.id,
          name: size.name,
          quantity: Number(size.quantity ?? 0),
          stock: Number(size.stock ?? 0),
          price: Number(size.price ?? 0),
          sort_order: Number(size.sort_order ?? 0),
        })),
      },
    });
  } catch (error: any) {
    console.error("GET /api/products/[id] ERROR:", error);

    return NextResponse.json(
      {
        error:
          error?.message ||
          "Gagal mengambil detail produk.",
      },
      { status: 500 }
    );
  }
}

// PUT /api/products/[id]
// Update produk: nama, harga, stok, deskripsi, dll. Hanya admin.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { id } = await params;

    const [existing] = await pool.execute(
      `SELECT id FROM products WHERE id = ? LIMIT 1`,
      [id]
    );

    if ((existing as unknown[]).length === 0) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const shortDescription = body.short_description ?? "";
    const description = body.description ?? null;

    if (name === "" || shortDescription === "") {
      return NextResponse.json(
        {
          error: "Nama produk dan deskripsi singkat wajib diisi.",
        },
        { status: 400 }
      );
    }

    const sizes = Array.isArray(body.sizes) ? body.sizes : null;

    if (
      sizes &&
      (sizes.length === 0 ||
        sizes.some(
          (s: any) =>
            !s.name ||
            Number(s.quantity) <= 0 ||
            !Number.isFinite(Number(s.price)) ||
            Number(s.price) <= 0 ||
            !Number.isInteger(Number(s.stock)) ||
            Number(s.stock) < 0
        ))
    ) {
      return NextResponse.json(
        {
          error:
            "Setiap size wajib memiliki nama, jumlah tangkai valid, harga valid, dan stok berupa bilangan bulat tidak negatif.",
        },
        { status: 400 }
      );
    }

    const price =
      body.price !== undefined && body.price !== "" ? Number(body.price) : null;
    const stock =
      body.stock !== undefined && body.stock !== "" ? Number(body.stock) : null;

    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      return NextResponse.json(
        { error: "Harga produk tidak valid." },
        { status: 400 }
      );
    }

    if (stock !== null && (!Number.isInteger(stock) || stock < 0)) {
      return NextResponse.json(
        { error: "Stok produk tidak valid." },
        { status: 400 }
      );
    }

    const imageUrl =
      body.image_url !== undefined && body.image_url !== ""
        ? String(body.image_url).trim()
        : undefined;
    const isActive = body.is_active !== undefined ? !!body.is_active : undefined;

    const sets: string[] = [];
    const values: any[] = [];

    if (name !== "") {
      sets.push("name = ?");
      values.push(name);
    }

    sets.push("short_description = ?");
    values.push(shortDescription);

    if (price !== null) {
      sets.push("price = ?");
      values.push(price);
    }

    if (stock !== null) {
      sets.push("stock = ?");
      values.push(stock);
    }

    if (description !== undefined) {
      sets.push("description = ?");
      values.push(description);
    }

    if (imageUrl !== undefined) {
      sets.push("image_url = ?");
      values.push(imageUrl);
    }

    if (isActive !== undefined) {
      sets.push("is_active = ?");
      values.push(isActive ? 1 : 0);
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

    // =========================
    // UPDATE PRODUCT SIZES + REKALKULASI HARGA & STOK
    // =========================

    if (sizes) {
      await pool.execute(
        `DELETE FROM product_sizes WHERE product_id = ?`,
        [id]
      );

      const sizeValues = sizes.map((size: any, index: number) => [
        randomUUID(),
        id,
        size.name.trim(),
        Number(size.quantity),
        Number(size.stock),
        Number(size.price),
        index,
      ]);

      await pool.query(
        `
        INSERT INTO product_sizes (
          id,
          product_id,
          name,
          quantity,
          stock,
          price,
          sort_order
        )
        VALUES ?
        `,
        [sizeValues]
      );

      const lowestPrice = Math.min(
        ...sizes.map((size: any) => Number(size.price))
      );
      const totalStock = sizes.reduce(
        (sum: number, size: any) => sum + Number(size.stock),
        0
      );

      await pool.execute(
        `UPDATE products SET price = ?, stock = ?, updated_at = NOW() WHERE id = ?`,
        [lowestPrice, totalStock, id]
      );
    }

    return NextResponse.json({
      message: "Produk berhasil diperbarui.",
      data: { id },
    });
  } catch (error: any) {
    console.error("PUT /api/products/[id] ERROR:", error);

    return NextResponse.json(
      {
        error: error?.message || "Gagal memperbarui produk.",
      },
      { status: 500 }
    );
  }
}

// PATCH /api/products/[id]
// Alias dari PUT untuk update parsial produk.
export const PATCH = PUT;

// DELETE /api/products/[id]
// Hapus produk. Referensi di order_items otomatis jadi NULL (ON DELETE SET NULL).
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { id } = await params;

    const [orderRefs] = await pool.execute(
      `SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?`,
      [id]
    );

    const refCount = Number((orderRefs as any[])[0]?.count ?? 0);

    if (refCount > 0) {
      return NextResponse.json(
        {
          error: `Produk tidak dapat dihapus karena sudah dipakai di ${refCount} pesanan. Nonaktifkan produk (is_active = false) sebagai gantinya.`,
        },
        { status: 400 }
      );
    }

    await pool.execute(`DELETE FROM products WHERE id = ?`, [id]);

    return NextResponse.json({
      message: "Produk berhasil dihapus.",
      data: { id },
    });
  } catch (error: any) {
    console.error("DELETE /api/products/[id] ERROR:", error);

    return NextResponse.json(
      {
        error: error?.message || "Gagal menghapus produk.",
      },
      { status: 500 }
    );
  }
}