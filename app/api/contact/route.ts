import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { pool } from "../../lib/db";
import { getSessionUser } from "../../lib/session";
import { createAdminNotifications } from "../../lib/admin-notifications";

// POST /api/contact
// User mengirim pesan dari form Mail di Landing Page.
// Data disimpan ke tabel contact_messages tanpa subject.
export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const message = String(body.message ?? "").trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { message: "Nama, email, dan isi pesan wajib diisi." },
        { status: 400 }
      );
    }

    if (name.length > 100 || email.length > 150) {
      return NextResponse.json(
        { message: "Nama atau email terlalu panjang." },
        { status: 400 }
      );
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json(
        { message: "Format email tidak valid." },
        { status: 400 }
      );
    }

    if (message.length > 5000) {
      return NextResponse.json(
        { message: "Isi pesan terlalu panjang (maksimal 5000 karakter)." },
        { status: 400 }
      );
    }

    // Kalau user sedang login, catat user_id-nya.
    const sessionUser = await getSessionUser();

    const id = randomUUID();

    await pool.execute(
      `INSERT INTO contact_messages (id, user_id, name, email, message, status)
       VALUES (?, ?, ?, ?, ?, 'unread')`,
      [id, sessionUser?.id ?? null, name, email, message]
    );

    // Notifikasi untuk admin: ada pesan mail baru.
    const preview =
      message.length > 240 ? `${message.slice(0, 240)}...` : message;

    await createAdminNotifications(
      "message",
      "Mail Baru Masuk",
      `Dari ${name} (${email}): ${preview}`
    );

    return NextResponse.json(
      {
        message: "Pesan berhasil dikirim. Terima kasih!",
        data: { id },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/contact error:", error);
    return NextResponse.json(
      { message: "Gagal mengirim pesan." },
      { status: 500 }
    );
  }
}