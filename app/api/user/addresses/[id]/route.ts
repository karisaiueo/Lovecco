import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";
import { isValidCoordinate } from "../../../../lib/shipping";

interface AddressRow {
  id: string;
  recipient_name: string;
  phone: string;
  address: string;
  city: string | null;
  postal_code: string | null;
  notes: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  is_default: number;
  created_at: string;
  updated_at: string;
}

function toStr(value: unknown): string {
  return value == null ? "" : String(value).trim();
}

function serialize(row: AddressRow) {
  return {
    id: row.id,
    recipient_name: row.recipient_name,
    phone: row.phone,
    address: row.address,
    city: row.city ?? "",
    postal_code: row.postal_code ?? "",
    notes: row.notes ?? "",
    latitude: row.latitude == null ? null : Number(row.latitude),
    longitude: row.longitude == null ? null : Number(row.longitude),
    is_default: Number(row.is_default) === 1,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// PUT /api/user/addresses/[id]
// Perbarui alamat tersimpan milik user yang sedang login.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json(
        { message: "Silakan masuk untuk mengubah alamat." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json().catch(() => null);

    const recipientName = toStr(body?.recipient_name ?? body?.recipientName);
    const phone = toStr(body?.phone);
    const address = toStr(body?.address);
    const city = toStr(body?.city);
    const postalCode = toStr(body?.postal_code ?? body?.postalCode);
    const notes = toStr(body?.notes);
    const latitude = Number(body?.latitude);
    const longitude = Number(body?.longitude);
    const requestedDefault =
      body?.is_default === true || body?.isDefault === true;

    if (!recipientName || !phone || !address) {
      return NextResponse.json(
        { message: "Nama penerima, nomor telepon, dan alamat wajib diisi." },
        { status: 400 }
      );
    }

    if (!isValidCoordinate(latitude, longitude)) {
      return NextResponse.json(
        { message: "Pilih titik lokasi alamat pada peta terlebih dahulu." },
        { status: 400 }
      );
    }

    const [existingRows] = await pool.execute(
      `SELECT id FROM user_addresses WHERE id = ? AND user_id = ? LIMIT 1`,
      [id, sessionUser.id]
    );

    if ((existingRows as unknown[]).length === 0) {
      return NextResponse.json(
        { message: "Alamat tidak ditemukan." },
        { status: 404 }
      );
    }

    if (requestedDefault) {
      await pool.execute(
        `UPDATE user_addresses SET is_default = 0 WHERE user_id = ?`,
        [sessionUser.id]
      );
    }

    await pool.execute(
      `UPDATE user_addresses
       SET recipient_name = ?, phone = ?, address = ?, latitude = ?,
           longitude = ?, city = ?, postal_code = ?, notes = ?,
           is_default = IF(?, 1, is_default), updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [
        recipientName,
        phone,
        address,
        latitude,
        longitude,
        city || null,
        postalCode || null,
        notes || null,
        requestedDefault ? 1 : 0,
        new Date(),
        id,
        sessionUser.id,
      ]
    );

    const [rows] = await pool.execute(
      `SELECT id, recipient_name, phone, address, city, postal_code, notes,
              latitude, longitude, is_default, created_at, updated_at
       FROM user_addresses WHERE id = ? LIMIT 1`,
      [id]
    );

    return NextResponse.json({ data: serialize((rows as AddressRow[])[0]) });
  } catch (error) {
    console.error("PUT /api/user/addresses/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan perubahan alamat." },
      { status: 500 }
    );
  }
}

// DELETE /api/user/addresses/[id]
// Hapus alamat tersimpan milik user.
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const { id } = await params;

    const [result] = await pool.execute(
      `DELETE FROM user_addresses WHERE id = ? AND user_id = ?`,
      [id, sessionUser.id]
    );

    const affected = Number((result as { affectedRows?: number }).affectedRows ?? 0);

    if (affected === 0) {
      return NextResponse.json(
        { message: "Alamat tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: { id } });
  } catch (error) {
    console.error("DELETE /api/user/addresses/[id] error:", error);
    return NextResponse.json(
      { message: "Gagal menghapus alamat." },
      { status: 500 }
    );
  }
}
