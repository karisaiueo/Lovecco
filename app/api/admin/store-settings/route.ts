import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";
import { getStoreSettings } from "../../../lib/checkout";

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

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

// GET /api/admin/store-settings
// Pengaturan biaya checkout: biaya admin, pajak, wrapping.
// Ongkir sepenuhnya dihitung RajaOngkir, bukan dari pengaturan ini.
export async function GET() {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    const settings = await getStoreSettings();
    return NextResponse.json({ data: settings });
  } catch (error: any) {
    console.error("GET /api/admin/store-settings error:", error);
    return NextResponse.json(
      { message: "Gagal memuat pengaturan checkout." },
      { status: 500 }
    );
  }
}

// PUT /api/admin/store-settings
// Simpan perubahan pengaturan biaya checkout.
export async function PUT(request: Request) {
  const guard = await requireAdmin();
  if (guard) return guard;

  try {
    const body = await request.json().catch(() => ({}));

    const adminFeeValue = toNumber(body.adminFeeValue, -1);
    const taxPercentage = toNumber(body.taxPercentage, -1);
    const wrappingPrice = toNumber(body.wrappingPrice, -1);

    if (adminFeeValue < 0 || wrappingPrice < 0) {
      return NextResponse.json(
        { message: "Nilai biaya tidak boleh negatif." },
        { status: 400 }
      );
    }

    if (taxPercentage < 0 || taxPercentage > 100) {
      return NextResponse.json(
        { message: "Pajak harus berada di antara 0% dan 100%." },
        { status: 400 }
      );
    }

    const adminFeeType =
      String(body.adminFeeType ?? "fixed").toLowerCase() === "percentage"
        ? "percentage"
        : "fixed";

    if (adminFeeType === "percentage" && adminFeeValue > 100) {
      return NextResponse.json(
        { message: "Biaya admin persentase maksimal 100%." },
        { status: 400 }
      );
    }

    await pool.execute(
      `UPDATE store_settings SET
         admin_fee_type = ?,
         admin_fee_value = ?,
         tax_percentage = ?,
         wrapping_price = ?,
         updated_at = NOW()
       WHERE id = 1`,
      [
        adminFeeType,
        Math.round(adminFeeValue * 100) / 100,
        Math.round(taxPercentage * 100) / 100,
        Math.round(wrappingPrice),
      ]
    );

    const settings = await getStoreSettings();

    return NextResponse.json({
      message: "Pengaturan biaya checkout berhasil disimpan.",
      data: settings,
    });
  } catch (error: any) {
    console.error("PUT /api/admin/store-settings error:", error);
    return NextResponse.json(
      { message: "Gagal menyimpan pengaturan checkout." },
      { status: 500 }
    );
  }
}
