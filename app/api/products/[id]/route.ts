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

    console.log("GET PRODUCT DETAIL ID:", id);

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
        p.sku,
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
      LEFT JOIN categories c
        ON c.id = p.category_id
      WHERE p.id = ?
      LIMIT 1
      `,
      [id]
    );

    const products = rows as any[];

    console.log("PRODUCT DETAIL RESULT:", products);

    if (products.length === 0) {
      return NextResponse.json(
        { error: "Produk tidak ditemukan." },
        { status: 404 }
      );
    }

    const product = products[0];

    const [sizeRows] = await pool.query(
      `SELECT id, name, quantity, price, sort_order
       FROM product_sizes
       WHERE product_id = ?
       ORDER BY sort_order ASC`,
      [id]
    );

    return NextResponse.json({
      data: {
        id: String(product.id),
        sku: product.sku ?? null,
        name: product.name,
        short_description: product.short_description ?? "",
        description: product.description ?? null,
        price: Number(product.price ?? 0),
        image_url: product.image_url ?? null,
        stock: Number(product.stock ?? 0),
        is_active: Boolean(product.is_active),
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

    const name =
      body.name !== undefined ? String(body.name).trim() : undefined;
    const shortDescription =
      body.short_description !== undefined
        ? String(body.short_description)
        : undefined;
    const description =
      body.description !== undefined ? String(body.description) : undefined;
    const imageUrl =
      body.image_url !== undefined && body.image_url !== ""
        ? String(body.image_url).trim()
        : undefined;
    const isActive = body.is_active !== undefined ? !!body.is_active : undefined;

    const sets: string[] = [];
    const values: any[] = [];

    if (name !== undefined && name !== "") {
      sets.push("name = ?");
      values.push(name);
    }

    if (shortDescription !== undefined) {
      sets.push("short_description = ?");
      values.push(shortDescription);
    }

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