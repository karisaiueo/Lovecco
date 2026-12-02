import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";
import {
  DISCOUNT_STATUS_LABELS,
  getDiscountStatus,
  parseDiscountPayload,
} from "../../../lib/discounts";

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

function mapDiscount(row: any) {
  const status = getDiscountStatus(row);

  return {
    id: row.id,
    name: row.name,
    code: row.code,
    type: row.type,
    value: Number(row.value),
    minPurchase: Number(row.min_purchase),
    maxDiscount:
      row.max_discount === null || row.max_discount === undefined
        ? null
        : Number(row.max_discount),
    startAt: row.start_at,
    endAt: row.end_at,
    isActive: Boolean(row.is_active),
    status,
    statusLabel: DISCOUNT_STATUS_LABELS[status],
    usedCount: Number(row.used_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// GET /api/admin/discounts
// Daftar seluruh diskon + statistik ringkas untuk halaman admin.
export async function GET() {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    const [rows] = await pool.query(
      `SELECT d.*,
              (SELECT COUNT(*) FROM orders o WHERE o.discount_id = d.id) AS used_count
       FROM discounts d
       ORDER BY d.created_at DESC`
    );

    const discounts = (rows as any[]).map(mapDiscount);

    const stats = {
      total: discounts.length,
      active: discounts.filter((d) => d.status === "active").length,
      inactive: discounts.filter((d) => d.status === "inactive").length,
      scheduled: discounts.filter((d) => d.status === "scheduled").length,
      expired: discounts.filter((d) => d.status === "expired").length,
    };

    return NextResponse.json({ data: { discounts, stats } });
  } catch (error: any) {
    console.error("GET /api/admin/discounts error:", error);
    return NextResponse.json(
      { message: "Gagal memuat daftar diskon." },
      { status: 500 }
    );
  }
}

// POST /api/admin/discounts
// Tambah diskon/voucher baru.
export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    const body = await request.json();
    const parsed = parseDiscountPayload(body ?? {});

    if ("error" in parsed) {
      return NextResponse.json({ message: parsed.error }, { status: 400 });
    }

    const data = parsed.data;
    const id = randomUUID();

    await pool.execute(
      `INSERT INTO discounts (
        id, name, code, type, value, min_purchase, max_discount,
        start_at, end_at, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        id,
        data.name,
        data.code,
        data.type,
        data.value,
        data.minPurchase,
        data.maxDiscount,
        data.startAt,
        data.endAt,
        data.isActive ? 1 : 0,
      ]
    );

    const [rows] = await pool.query(
      `SELECT d.*, 0 AS used_count FROM discounts d WHERE d.id = ? LIMIT 1`,
      [id]
    );

    return NextResponse.json(
      { message: "Diskon berhasil ditambahkan.", data: mapDiscount((rows as any[])[0]) },
      { status: 201 }
    );
  } catch (error: any) {
    if (error?.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { message: "Kode voucher sudah digunakan oleh diskon lain." },
        { status: 400 }
      );
    }

    console.error("POST /api/admin/discounts error:", error);
    return NextResponse.json(
      { message: "Gagal menambahkan diskon." },
      { status: 500 }
    );
  }
}
