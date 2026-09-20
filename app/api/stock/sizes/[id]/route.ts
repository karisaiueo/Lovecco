import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";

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

// PATCH /api/stock/sizes/[id]
// Body: { stock_delta } -> tambah (+) atau kurangi (-) stok sebuah size.
// Stok size tidak akan jatuh di bawah 0.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guardError = await requireAdmin();
    if (guardError) return guardError;

    const { id } = await params;

    const body = await request.json();
    const stockDelta = Number(body?.stock_delta);

    if (!Number.isInteger(stockDelta)) {
      return NextResponse.json(
        { error: "stock_delta wajib berupa bilangan bulat." },
        { status: 400 }
      );
    }

    if (stockDelta === 0) {
      return NextResponse.json({ data: { ok: true } });
    }

    const [sizeRows] = await pool.execute(
      `SELECT id, product_id, name, stock FROM product_sizes WHERE id = ? LIMIT 1`,
      [id]
    );

    const size = (sizeRows as any[])[0];

    if (!size) {
      return NextResponse.json(
        { error: "Size tidak ditemukan." },
        { status: 404 }
      );
    }

    await pool.execute(
      `UPDATE product_sizes
       SET stock = GREATEST(stock + ?, 0), updated_at = NOW()
       WHERE id = ?`,
      [stockDelta, id]
    );

    // Sinkronkan stok agregat produk agar tetap relevan
    // dengan total stok dari semua size.
    await pool.execute(
      `UPDATE products p
       SET p.stock = (SELECT COALESCE(SUM(s.stock), 0)
                       FROM product_sizes s
                       WHERE s.product_id = p.id),
           p.updated_at = NOW()
       WHERE p.id = ?`,
      [size.product_id]
    );

    return NextResponse.json({
      data: { ok: true },
      message: "Stok size berhasil diperbarui.",
    });
  } catch (error: any) {
    console.error("PATCH /api/stock/sizes/[id] error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memperbarui stok size." },
      { status: 500 }
    );
  }
}