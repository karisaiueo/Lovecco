import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { pool } from "../../lib/db";
import { getSessionUser } from "../../lib/session";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// POST /api/reviews
// Mengirim ulasan dari user (hanya untuk order berstatus delivered/Selesai).
// Body: multipart/form-data — order_code, product_id, rating, comment, photo (opsional).
// Ulasan langsung dipublikasikan (status "published") tanpa workflow persetujuan admin.
export async function POST(request: Request) {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    const formData = await request.formData();
    const orderCode = String(formData.get("order_code") || "");
    const productId = String(formData.get("product_id") || "");
    const rating = Number(formData.get("rating"));
    const comment = String(formData.get("comment") || "").trim();
    const title = String(formData.get("title") || "").trim() || null;
    const file = formData.get("photo");

    if (!orderCode || !productId) {
      return NextResponse.json(
        { message: "Data pesanan atau produk tidak lengkap." },
        { status: 400 }
      );
    }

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

    if (file && !(file instanceof File)) {
      return NextResponse.json(
        { message: "File foto tidak valid." },
        { status: 400 }
      );
    }

    if (file instanceof File && !ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { message: "Tipe file harus berupa gambar (jpg, png, webp, gif)." },
        { status: 400 }
      );
    }

    if (file instanceof File && file.size > MAX_SIZE) {
      return NextResponse.json(
        { message: "Ukuran foto maksimal 5 MB." },
        { status: 400 }
      );
    }

    const [orderRows] = await pool.execute(
      `SELECT id FROM orders WHERE order_code = ? AND user_id = ? LIMIT 1`,
      [orderCode, user.id]
    );

    const order = (orderRows as { id: string }[])[0];

    if (!order) {
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    const [itemRows] = await pool.execute(
      `SELECT id FROM order_items WHERE order_id = ? AND product_id = ? LIMIT 1`,
      [order.id, productId]
    );

    const orderItem = (itemRows as { id: string }[])[0];

    if (!orderItem) {
      return NextResponse.json(
        { message: "Produk tidak ditemukan pada pesanan yang dipilih." },
        { status: 400 }
      );
    }

    const [duplicateRows] = await pool.execute(
      `SELECT id FROM reviews WHERE order_item_id = ? LIMIT 1`,
      [orderItem.id]
    );

    if ((duplicateRows as { id: string }[]).length > 0) {
      return NextResponse.json(
        { message: "Kamu sudah pernah mengirim ulasan untuk produk ini." },
        { status: 400 }
      );
    }

    const reviewId = randomUUID();
    await pool.execute(
      `INSERT INTO reviews (id, user_id, order_id, order_item_id, product_id, rating, title, comment, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published')`,
      [reviewId, user.id, order.id, orderItem.id, productId, rating, title, comment]
    );

    let photoPath: string | null = null;

    if (file instanceof File) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const ext = path.extname(file.name) || ".jpg";
      const fileName = `${user.id}-${randomUUID()}${ext}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", "reviews");
      const filePath = path.join(uploadDir, fileName);

      await mkdir(uploadDir, { recursive: true });
      await writeFile(filePath, buffer);

      photoPath = `/uploads/reviews/${fileName}`;

      const photoId = randomUUID();
      await pool.execute(
        `INSERT INTO review_photos (id, review_id, image_url) VALUES (?, ?, ?)`,
        [photoId, reviewId, photoPath]
      );
    }

    return NextResponse.json({
      message: "Ulasan berhasil dikirim dan langsung tampil di halaman produk.",
      review_id: reviewId,
      photo: photoPath,
    });
  } catch (error) {
    console.error("REVIEW_SUBMIT_ERROR", error);
    return NextResponse.json(
      { message: "Gagal mengirim ulasan." },
      { status: 500 }
    );
  }
}