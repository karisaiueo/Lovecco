import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

type RouteContext = { params: Promise<{ id: string }> };

// PATCH /api/reviews/[id]
// Edit ulasan milik user yang sedang login.
// Hanya boleh mengedit 1 (satu) kali — jika edit_count >= 1, ditolak dengan 403.
// Body: JSON — { rating?: number, comment?: string, title?: string | null }
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const { id } = await params;

    const [rows] = await pool.execute(
      `SELECT id, user_id, rating, comment, edit_count FROM reviews WHERE id = ? LIMIT 1`,
      [id]
    );

    const existing = (rows as {
      id: string;
      user_id: string;
      rating: number;
      comment: string;
      edit_count: number;
    }[])[0];

    if (!existing) {
      return NextResponse.json({ message: "Ulasan tidak ditemukan." }, { status: 404 });
    }

    if (existing.user_id !== user.id) {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    if (Number(existing.edit_count) >= 1) {
      return NextResponse.json(
        { message: "Kamu hanya memiliki satu kesempatan untuk mengedit ulasan ini." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json({ message: "Body tidak valid." }, { status: 400 });
    }

    const rating =
      body.rating === undefined ? existing.rating : Number(body.rating);
    const comment =
      body.comment === undefined ? existing.comment : String(body.comment).trim();
    const titleRaw =
      body.title === undefined ? null : String(body.title).trim();
    const title = titleRaw ? titleRaw : null;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { message: "Rating harus antara 1 sampai 5." },
        { status: 400 }
      );
    }

    if (!comment) {
      return NextResponse.json(
        { message: "Komentar ulasan tidak boleh kosong." },
        { status: 400 }
      );
    }

    await pool.execute(
      `UPDATE reviews
       SET rating = ?, comment = ?, title = ?, edit_count = edit_count + 1
       WHERE id = ? AND user_id = ?`,
      [rating, comment, title, id, user.id]
    );

    return NextResponse.json({
      message: "Ulasan berhasil diperbarui.",
      rating,
      comment,
      title,
    });
  } catch (error) {
    console.error("REVIEW_EDIT_ERROR", error);
    return NextResponse.json({ message: "Gagal mengedit ulasan." }, { status: 500 });
  }
}

// DELETE /api/reviews/[id]
// Hapus ulasan milik user yang sedang login beserta foto-fotonya.
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const { id } = await params;

    const [rows] = await pool.execute(
      `SELECT id, user_id FROM reviews WHERE id = ? LIMIT 1`,
      [id]
    );

    const existing = (rows as { id: string; user_id: string }[])[0];

    if (!existing) {
      return NextResponse.json({ message: "Ulasan tidak ditemukan." }, { status: 404 });
    }

    if (existing.user_id !== user.id) {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    await pool.execute(`DELETE FROM review_photos WHERE review_id = ?`, [id]);
    await pool.execute(`DELETE FROM reviews WHERE id = ? AND user_id = ?`, [id, user.id]);

    return NextResponse.json({ message: "Ulasan berhasil dihapus." });
  } catch (error) {
    console.error("REVIEW_DELETE_ERROR", error);
    return NextResponse.json({ message: "Gagal menghapus ulasan." }, { status: 500 });
  }
}