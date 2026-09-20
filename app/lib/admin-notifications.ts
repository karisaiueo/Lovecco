import { randomUUID } from "crypto";
import { pool } from "./db";

export type AdminNotificationType = "order" | "message";

// Buat notifikasi untuk semua admin aktif.
// Dipanggil setelah event seperti pesanan baru / pesan kontak baru.
// title_en / message_en opsional untuk diterapkan ke bahasa Inggris.
export async function createAdminNotifications(
  type: AdminNotificationType,
  title: string,
  message: string,
  orderId: string | null = null,
  titleEn?: string | null,
  messageEn?: string | null
) {
  try {
    const [adminRows] = await pool.execute(
      `SELECT id FROM users WHERE role = 'admin' AND status = 'active'`
    );

    const admins = adminRows as { id: string }[];

    if (admins.length === 0) return;

    const values = admins.map((admin) => [
      randomUUID(),
      admin.id,
      type,
      title,
      titleEn ?? null,
      message,
      messageEn ?? null,
      orderId,
    ]);

    await pool.query(
      `INSERT INTO notifications (id, user_id, type, title, title_en, message, message_en, order_id)
       VALUES ?`,
      [values]
    );
  } catch (error) {
    // Notifikasi tidak boleh menggagalkan proses utama.
    console.error("createAdminNotifications error:", error);
  }
}