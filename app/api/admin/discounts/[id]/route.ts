import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";
import {
  DISCOUNT_STATUS_LABELS,
  getDiscountStatus,
  parseDiscountPayload,
} from "../../../../lib/discounts";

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

function dateToInput(value: unknown): string {
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return "";

  const pad = (n: number) => String(n).padStart(2, "0");

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds()
  )}`;
}

// PATCH /api/admin/discounts/[id]
// Mengubah data diskon. Bisa dipakai untuk edit penuh maupun
// tombol aktif/nonaktif (cukup kirim { isActive: true/false }).
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    const { id } = await params;

    const [existingRows] = await pool.execute(
      `SELECT * FROM discounts WHERE id = ? LIMIT 1`,
      [id]
    );
    const existing = (existingRows as any[])[0];

    if (!existing) {
      return NextResponse.json(
        { message: "Diskon tidak ditemukan." },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const payload = body ?? {};

    const merged = {
      name: payload.name !== undefined ? payload.name : existing.name,
      code: payload.code !== undefined ? payload.code : existing.code,
      type: payload.type !== undefined ? payload.type : existing.type,
      value: payload.value !== undefined ? payload.value : existing.value,
      minPurchase:
        payload.minPurchase !== undefined
          ? payload.minPurchase
          : existing.min_purchase,
      maxDiscount:
        payload.maxDiscount !== undefined
          ? payload.maxDiscount
          : existing.max_discount,
      startAt:
        payload.startAt !== undefined
          ? payload.startAt
          : dateToInput(existing.start_at),
      endAt:
        payload.endAt !== undefined
          ? payload.endAt
          : dateToInput(existing.end_at),
      isActive:
        payload.isActive !== undefined
          ? payload.isActive
          : Boolean(existing.is_active),
    };

    const parsed = parseDiscountPayload(merged);

    if ("error" in parsed) {
      return NextResponse.json({ message: parsed.error }, { status: 400 });
    }

    const data = parsed.data;

    await pool.execute(
      `UPDATE discounts SET
         name = ?, code = ?, type = ?, value = ?, min_purchase = ?,
         max_discount = ?, start_at = ?, end_at = ?, is_active = ?,
         updated_at = NOW()
       WHERE id = ?`,
      [
        data.name,
        data.code,
        data.type,
        data.value,
        data.minPurchase,
        data.maxDiscount,
        data.startAt,
        data.endAt,
        data.isActive ? 1 : 0,
        id,
      ]
    );

    const [rows] = await pool.execute(
      `SELECT d.*,
              (SELECT COUNT(*) FROM orders o WHERE o.discount_id = d.id) AS used_count
       FROM discounts d WHERE d.id = ? LIMIT 1`,
      [id]
    );

    return NextResponse.json({
      message: "Diskon berhasil diperbarui.",
      data: mapDiscount((rows as any[])[0]),
    });
  } catch (error: any) {
    if (error?.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { message: "Kode voucher sudah digunakan oleh diskon lain." },
        { status: 400 }
      );
    }

    console.error("PATCH /api/admin/discounts/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal memperbarui diskon." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/discounts/[id]
// Menghapus diskon. Pesanan lama tetap aman karena foreign key
// discount_id memakai ON DELETE SET NULL.
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    const { id } = await params;

    const [result] = await pool.execute(
      `DELETE FROM discounts WHERE id = ?`,
      [id]
    );

    if ((result as any).affectedRows === 0) {
      return NextResponse.json(
        { message: "Diskon tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Diskon berhasil dihapus." });
  } catch (error: any) {
    console.error("DELETE /api/admin/discounts/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal menghapus diskon." },
      { status: 500 }
    );
  }
}
