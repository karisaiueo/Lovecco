import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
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

  return null;
}

const SORTABLE_COLUMNS: Record<string, string> = {
  created_at: "p.created_at",
  name: "p.name",
  price: "p.price",
  stock: "p.stock",
  rating:
    "(SELECT COALESCE(AVG(r.rating), 0) FROM reviews r WHERE r.product_id = p.id AND r.status = 'published')",
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get("limit") ?? 0);

    const rawSort = String(searchParams.get("sort") ?? "created_at:desc");
    const rawQ = String(searchParams.get("q") ?? "").trim();

    let sortField = "created_at";
    let sortDir = "desc";

    const sortParts = rawSort.split(":");
    if (sortParts.length >= 1 && SORTABLE_COLUMNS[sortParts[0]]) {
      sortField = sortParts[0];
    }
    if (sortParts.length >= 2 && (sortParts[1] === "asc" || sortParts[1] === "desc")) {
      sortDir = sortParts[1];
    }

    let query = `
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
      LEFT JOIN categories c ON c.id = p.category_id
    `;

    const params: Array<string | number> = [];

    if (rawQ.length > 0) {
      query += ` WHERE p.name LIKE ? OR p.short_description LIKE ? OR p.description LIKE ?`;
      params.push(`%${rawQ}%`, `%${rawQ}%`, `%${rawQ}%`);
    }

    query += ` ORDER BY ${SORTABLE_COLUMNS[sortField]} ${sortDir.toUpperCase()}, p.created_at DESC`;

    if (limit > 0) {
      query += " LIMIT ?";
      params.push(limit);
    }

    const [rows] = await pool.query(query, params);

    const data = (rows as any[]).map((row) => {
      const { category_name, ...rest } = row;

      return {
        ...rest,
        product_number: Number(row.product_number ?? 0),
        short_description: row.short_description ?? "",
        rating: Number(row.rating ?? 0),
        rating_count: Number(row.rating_count ?? 0),
        is_active: Boolean(row.is_active),
        categories: category_name
          ? { name: category_name }
          : null,
      };
    });

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error("GET /api/products error:", error);

    return NextResponse.json(
      {
        error: error?.message || "Gagal mengambil products",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const guardError = await requireAdmin();
    if (guardError) return guardError;

    const body = await request.json();

    const {
      name,
      price,
      short_description = null,
      stock = 0,
      image_url = null,
      description = null,
      is_active = true,
    } = body;

    if (
      !name ||
      !short_description ||
      !description ||
      price === undefined
    ) {
      return NextResponse.json(
        {
          error:
            "name, short_description, description, dan price wajib diisi.",
        },
        { status: 400 }
      );
    }

    const id = randomUUID();

    await pool.query(
      `
      INSERT INTO products
      (
        id,
        name,
        short_description,
        description,
        price,
        image_url,
        stock,
        is_active,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        id,
        name,
        short_description,
        description,
        price,
        image_url,
        stock,
        is_active,
      ]
    );

    return NextResponse.json(
      {
        data: { id },
        message: "Produk berhasil dibuat.",
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST /api/products error:", error);

    return NextResponse.json(
      {
        error: error?.message || "Gagal membuat produk",
      },
      { status: 500 }
    );
  }
}