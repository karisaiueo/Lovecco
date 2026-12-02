import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { pool } from "../../lib/db";
import { getSessionUser } from "../../lib/session";

const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const ALLOWED_VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov"];

function getFileExtension(file: File) {
  return path.extname(file.name).toLowerCase();
}

async function saveReviewFile(file: File, fallbackExtension: string, prefix: string) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const extension = getFileExtension(file) || fallbackExtension;
  const fileName = `${prefix}-${randomUUID()}${extension}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads", "reviews");
  const filePath = path.join(uploadDir, fileName);

  await mkdir(uploadDir, { recursive: true });
  await writeFile(filePath, buffer);

  return `/uploads/reviews/${fileName}`;
}

// POST /api/reviews
// Mengirim ulasan dari user (hanya untuk order berstatus delivered/Selesai).
// Body: multipart/form-data — order_code, product_id, rating, comment,
// photo (opsional, maks. 5 MB), video (opsional, maks. 10 MB).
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
    const orderItemId = String(formData.get("order_item_id") || "");
    const rating = Number(formData.get("rating"));
    const comment = String(formData.get("comment") || "").trim();
    const title = String(formData.get("title") || "").trim() || null;
    const photoFile = formData.get("photo");
    const videoFile = formData.get("video");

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

    if (photoFile && !(photoFile instanceof File)) {
      return NextResponse.json(
        { message: "File foto tidak valid." },
        { status: 400 }
      );
    }

    if (
      photoFile instanceof File &&
      !ALLOWED_PHOTO_TYPES.includes(photoFile.type)
    ) {
      return NextResponse.json(
        { message: "Tipe file harus berupa gambar (jpg, png, webp, gif)." },
        { status: 400 }
      );
    }

    if (photoFile instanceof File && photoFile.size > MAX_PHOTO_SIZE) {
      return NextResponse.json(
        { message: "Ukuran foto maksimal 5 MB." },
        { status: 400 }
      );
    }

    if (videoFile && !(videoFile instanceof File)) {
      return NextResponse.json(
        { message: "File video tidak valid." },
        { status: 400 }
      );
    }

    if (
      videoFile instanceof File &&
      !ALLOWED_VIDEO_TYPES.includes(videoFile.type) &&
      !ALLOWED_VIDEO_EXTENSIONS.includes(getFileExtension(videoFile))
    ) {
      return NextResponse.json(
        {
          message:
            "Tipe file video harus MP4, WebM, atau MOV (quicktime).",
        },
        { status: 400 }
      );
    }

    if (videoFile instanceof File && videoFile.size > MAX_VIDEO_SIZE) {
      return NextResponse.json(
        { message: "Ukuran video maksimal 10 MB." },
        { status: 400 }
      );
    }

    const [orderRows] = await pool.execute(
      `SELECT id, status FROM orders WHERE order_code = ? AND user_id = ? LIMIT 1`,
      [orderCode, user.id]
    );

    const order = (orderRows as { id: string; status: string }[])[0];

    if (!order) {
      return NextResponse.json(
        { message: "Pesanan tidak ditemukan." },
        { status: 404 }
      );
    }

    // Review hanya boleh setelah pesanan selesai (dikonfirmasi diterima).
    if (order.status !== "delivered") {
      return NextResponse.json(
        {
          message:
            "Review hanya dapat diberikan setelah pesanan berstatus Selesai.",
        },
        { status: 400 }
      );
    }

    const [itemRows] = orderItemId
      ? await pool.execute(
          `SELECT id, product_id FROM order_items
           WHERE id = ? AND order_id = ? LIMIT 1`,
          [orderItemId, order.id]
        )
      : await pool.execute(
          `SELECT id, product_id FROM order_items
           WHERE order_id = ? AND product_id = ? LIMIT 1`,
          [order.id, productId]
        );

    const orderItem = (itemRows as { id: string; product_id: string | null }[])[0];

    if (!orderItem) {
      return NextResponse.json(
        { message: "Produk tidak ditemukan pada pesanan yang dipilih." },
        { status: 400 }
      );
    }

    if (orderItem.product_id !== productId) {
      return NextResponse.json(
        { message: "Produk tidak cocok dengan item pesanan." },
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

    let videoPath: string | null = null;
    if (videoFile instanceof File) {
      videoPath = await saveReviewFile(videoFile, ".mp4", user.id);
    }

    const reviewId = randomUUID();
    await pool.execute(
      `INSERT INTO reviews (id, user_id, order_id, order_item_id, product_id, rating, title, comment, status, verified_purchase, video_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', 1, ?)`,
      [
        reviewId,
        user.id,
        order.id,
        orderItem.id,
        productId,
        rating,
        title,
        comment,
        videoPath,
      ]
    );

    let photoPath: string | null = null;

    if (photoFile instanceof File) {
      photoPath = await saveReviewFile(photoFile, ".jpg", user.id);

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
      video: videoPath,
    });
  } catch (error) {
    console.error("REVIEW_SUBMIT_ERROR", error);
    return NextResponse.json(
      { message: "Gagal mengirim ulasan." },
      { status: 500 }
    );
  }
}