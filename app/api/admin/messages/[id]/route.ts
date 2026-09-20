import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";

async function requireAdmin() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return { sessionUser, error: NextResponse.json({ message: "Unauthorized." }, { status: 401 }) };
  }

  if (sessionUser.role !== "admin") {
    return { sessionUser, error: NextResponse.json({ message: "Forbidden." }, { status: 403 }) };
  }

  return { sessionUser, error: null };
}

// PUT /api/admin/messages/[id]
// Update status pesan (unread/read/replied/archived) dan/atau balasan admin.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { id } = await params;

    const [existing] = await pool.execute(
      `SELECT id FROM contact_messages WHERE id = ? LIMIT 1`,
      [id]
    );

    if ((existing as unknown[]).length === 0) {
      return NextResponse.json({ message: "Pesan tidak ditemukan." }, { status: 404 });
    }

    const body = await request.json();
    const allowedStatus = ["unread", "read", "replied", "archived"];

    let status = String(body.status ?? "").toLowerCase();
    if (!allowedStatus.includes(status)) {
      status = "read";
    }

    const adminReply = body.adminReply != null ? String(body.adminReply).trim() : null;

    if (status === "replied" && !adminReply) {
      return NextResponse.json(
        { message: "Balasan wajib diisi untuk menandai pesan sebagai replied." },
        { status: 400 }
      );
    }

    const repliedAt = status === "replied" ? new Date() : null;

    await pool.execute(
      `UPDATE contact_messages
       SET status = ?, admin_reply = ?, replied_at = ?
       WHERE id = ?`,
      [status, adminReply, repliedAt, id]
    );

    return NextResponse.json({ message: "Pesan berhasil diperbarui.", data: { id } });
  } catch (error: any) {
    console.error("PUT /api/admin/messages/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal memperbarui pesan." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/messages/[id]
// Hapus pesan dari database.
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { id } = await params;

    await pool.execute(`DELETE FROM contact_messages WHERE id = ?`, [id]);

    return NextResponse.json({ message: "Pesan berhasil dihapus.", data: { id } });
  } catch (error: any) {
    console.error("DELETE /api/admin/messages/[id] error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal menghapus pesan." },
      { status: 500 }
    );
  }
}