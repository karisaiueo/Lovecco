import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";

type RouteContext = { params: Promise<{ id: string }> };

// PUT /api/admin/reviews/[id]
// Setujui / tolak ulasan, edit rating/title/comment, & kirim balasan admin.
// Body: {
//   status?: "published" | "rejected" | "pending",
//   admin_reply?: string | null,
//   rating?: number,
//   title?: string | null,
//   comment?: string | null
// }
export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { id } = await params;

    const body = await request.json().catch(() => null);

    const nextStatus = body?.status ?? undefined;
    const reply = body?.admin_reply === undefined ? undefined : String(body.admin_reply).trim() || null;
    const rating = body?.rating === undefined ? undefined : Number(body.rating);
    const title = body?.title === undefined ? undefined : String(body.title).trim() || null;
    const comment = body?.comment === undefined ? undefined : String(body.comment).trim() || null;

    if (nextStatus !== undefined && !["pending", "published", "rejected"].includes(nextStatus)) {
      return NextResponse.json({ message: "Status ulasan tidak valid." }, { status: 400 });
    }

    if (rating !== undefined && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
      return NextResponse.json({ message: "Rating harus antara 1 dan 5." }, { status: 400 });
    }

    const [rows] = await pool.execute(
      `SELECT status, rating, title, comment, admin_reply, admin_reply_at FROM reviews WHERE id = ? LIMIT 1`,
      [id]
    );

    const existing = (rows as {
      status: string;
      rating: number;
      title: string | null;
      comment: string | null;
      admin_reply: string | null;
      admin_reply_at: string | null;
    }[])[0];

    if (!existing) {
      return NextResponse.json({ message: "Ulasan tidak ditemukan." }, { status: 404 });
    }

    const finalStatus = nextStatus ?? existing.status;
    const hasReply = reply !== undefined && reply !== "";
    const finalReply = reply !== undefined ? reply : existing.admin_reply;
    const finalRating = rating ?? existing.rating;
    const finalTitle = title !== undefined ? title : existing.title;
    const finalComment = comment !== undefined ? comment : existing.comment;

    await pool.execute(
      `UPDATE reviews
       SET status = ?,
           rating = ?,
           title = ?,
           comment = ?,
           admin_reply = ?,
           admin_reply_at = ?
       WHERE id = ?`,
      [finalStatus, finalRating, finalTitle, finalComment, finalReply, hasReply ? new Date().toISOString().slice(0, 19).replace("T", " ") : existing.admin_reply_at, id]
    );

    return NextResponse.json({
      message: "Ulasan berhasil diperbarui.",
      status: finalStatus,
      rating: finalRating,
      title: finalTitle,
      comment: finalComment,
      admin_reply: finalReply,
    });
  } catch (error) {
    console.error("ADMIN_REVIEW_UPDATE_ERROR", error);
    return NextResponse.json(
      { message: "Gagal memperbarui ulasan." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/reviews/[id]
// Hapus ulasan beserta foto-fotonya.
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { id } = await params;

    const [rows] = await pool.execute(
      `SELECT id FROM reviews WHERE id = ? LIMIT 1`,
      [id]
    );

    if ((rows as { id: string }[]).length === 0) {
      return NextResponse.json({ message: "Ulasan tidak ditemukan." }, { status: 404 });
    }

    await pool.execute(`DELETE FROM reviews WHERE id = ?`, [id]);

    return NextResponse.json({ message: "Ulasan berhasil dihapus." });
  } catch (error) {
    console.error("ADMIN_REVIEW_DELETE_ERROR", error);
    return NextResponse.json(
      { message: "Gagal menghapus ulasan." },
      { status: 500 }
    );
  }
}