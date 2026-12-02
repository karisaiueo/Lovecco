import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";
import { isValidCoordinate } from "../../../lib/shipping";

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

// GET /api/user/addresses
// Daftar alamat tersimpan milik user yang sedang login.
// Guest mendapat daftar kosong (bukan 401) agar checkout bisa
// memakai fallback localStorage tanpa dianggap error.
export async function GET() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ data: [], authenticated: false });
    }

    const [rows] = await pool.execute(
      `SELECT id, recipient_name, phone, address, city, postal_code, notes,
              latitude, longitude, is_default, created_at, updated_at
       FROM user_addresses
       WHERE user_id = ?
       ORDER BY is_default DESC, updated_at DESC`,
      [sessionUser.id]
    );

    return NextResponse.json({
      data: (rows as AddressRow[]).map(serialize),
      authenticated: true,
    });
  } catch (error) {
    console.error("GET /api/user/addresses error:", error);
    return NextResponse.json(
      { message: "Gagal mengambil alamat tersimpan." },
      { status: 500 }
    );
  }
}

// POST /api/user/addresses
// Simpan alamat baru. Koordinat wajib valid karena alamat tanpa
// koordinat tidak bisa dipakai untuk menghitung ongkir.
export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json(
        { message: "Silakan masuk untuk menyimpan alamat." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);

    const recipientName = toStr(body?.recipient_name ?? body?.recipientName);
    const phone = toStr(body?.phone);
    const address = toStr(body?.address);
    const city = toStr(body?.city);
    const postalCode = toStr(body?.postal_code ?? body?.postalCode);
    const notes = toStr(body?.notes);
    const latitude = Number(body?.latitude);
    const longitude = Number(body?.longitude);
    const requestedDefault = body?.is_default === true || body?.isDefault === true;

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

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM user_addresses WHERE user_id = ?`,
      [sessionUser.id]
    );

    const total = Number(
      (countRows as Array<{ total: number }>)[0]?.total ?? 0
    );
    const isDefault = requestedDefault || total === 0;

    if (isDefault) {
      await pool.execute(
        `UPDATE user_addresses SET is_default = 0 WHERE user_id = ?`,
        [sessionUser.id]
      );
    }

    const id = randomUUID();
    const now = new Date();

    await pool.execute(
      `INSERT INTO user_addresses (
        id, user_id, recipient_name, phone, address, latitude, longitude,
        city, postal_code, notes, is_default, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        sessionUser.id,
        recipientName,
        phone,
        address,
        latitude,
        longitude,
        city || null,
        postalCode || null,
        notes || null,
        isDefault ? 1 : 0,
        now,
        now,
      ]
    );

    const [rows] = await pool.execute(
      `SELECT id, recipient_name, phone, address, city, postal_code, notes,
              latitude, longitude, is_default, created_at, updated_at
       FROM user_addresses WHERE id = ? LIMIT 1`,
      [id]
    );

    return NextResponse.json(
      { data: serialize((rows as AddressRow[])[0]), authenticated: true },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/user/addresses error:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan alamat." },
      { status: 500 }
    );
  }
}
