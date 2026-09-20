import { NextResponse } from "next/server";
import { pool }  from "../../lib/db";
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

// GET /api/ready-form -> ready_form_settings + flowers + flower_colors
// Pengganti isi getReadyFormConfig() di app/lib/ready-form.ts
export async function GET() {
  try {
    const [settingsRows] = await pool.query(
      `SELECT min_quantity, max_quantity, card_price, wrapping_note
       FROM ready_form_settings WHERE id = 1 LIMIT 1`
    );
    const settings = (settingsRows as any[])[0] ?? null;

    const [flowerRows] = await pool.query(
      `SELECT id, name FROM flowers WHERE is_active = 1 ORDER BY name ASC`
    );
    const flowers = flowerRows as any[];

    const [colorRows] = await pool.query(
      `SELECT id, flower_id, name, stock FROM flower_colors
       WHERE flower_id IN (?)`,
      [flowers.length > 0 ? flowers.map((f) => f.id) : [""]]
    );
    const colors = colorRows as any[];

    const data = {
      minQuantity: Number(settings?.min_quantity ?? 1),
      maxQuantity: Number(settings?.max_quantity ?? 20),
      // card_price disimpan sebagai DECIMAL di MySQL, driver mysql2
      // mengembalikannya sebagai string (misal "20000.00"). Kalau tidak
      // di-Number()-kan, nanti dijumlahkan dengan operator "+" di frontend
      // jadi string concat (120000 + "20000" => "12000020000"), bukan
      // penjumlahan angka. Makanya total harga di cart jadi salah.
      cardPrice: Number(settings?.card_price ?? 10000),
      wrappingNote:
        settings?.wrapping_note ??
        "Sudah include wrapping yang sama persis dengan di foto.",
      flowers: flowers.map((f) => ({
        id: f.id,
        name: f.name,
        colors: colors
          .filter((c) => c.flower_id === f.id)
          .map((c) => ({ id: c.id, name: c.name, stock: c.stock })),
      })),
    };

    return NextResponse.json({ data });
  } catch (err: any) {
    console.error("GET /api/ready-form error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// PUT /api/ready-form -> admin hanya mengubah harga Card.
// Notes bukan data yang diisi admin; Notes diisi customer langsung pada product detail.
export async function PUT(request: Request) {
  const connection = await pool.getConnection();
  try {
    const guardError = await requireAdmin();
    if (guardError) return guardError;

    const body = await request.json();
    const cardPrice = Math.max(0, Number(body.cardPrice) || 0);

    await connection.query(
      `UPDATE ready_form_settings
       SET card_price = ?
       WHERE id = 1`,
      [cardPrice]
    );

    return NextResponse.json({ data: { ok: true, cardPrice } });
  } catch (err: any) {
    console.error("PUT /api/ready-form error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  } finally {
    connection.release();
  }
}
