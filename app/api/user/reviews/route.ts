import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

// GET /api/user/reviews
// Daftar ulasan milik user yang sedang login (paling baru dulu),
// dilengkapi nama produk, gambar produk, dan foto ulasan.
export async function GET() {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "customer") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const [rows] = await pool.execute(
      `SELECT r.id, r.order_id, r.order_item_id,
              COALESCE(oi.product_id, r.product_id) AS product_id,
              r.rating, r.comment, r.status, r.video_url,
              r.created_at, r.updated_at, r.edit_count,
              p.name AS product_name, p.image_url AS product_image
       FROM reviews r
       LEFT JOIN order_items oi ON oi.id = r.order_item_id
       LEFT JOIN products p ON p.id = COALESCE(oi.product_id, r.product_id)
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`,
      [sessionUser.id]
    );

    const reviews = rows as {
      id: string;
      order_id: string | null;
      order_item_id: string | null;
      product_id: string | null;
      rating: number;
      comment: string | null;
      status: string;
      video_url: string | null;
      created_at: string;
      updated_at: string;
      edit_count: number;
      product_name: string | null;
      product_image: string | null;
    }[];

    const reviewIds = reviews.map((r) => r.id);

    let photoRows: { review_id: string; image_url: string }[] = [];
    if (reviewIds.length > 0) {
      const placeholders = reviewIds.map(() => "?").join(",");
      const [photoResult] = await pool.execute(
        `SELECT review_id, image_url FROM review_photos WHERE review_id IN (${placeholders})`,
        reviewIds
      );
      photoRows = photoResult as { review_id: string; image_url: string }[];
    }

    const photosByReview = new Map<string, string>();
    for (const photo of photoRows) {
      if (!photosByReview.has(photo.review_id)) {
        photosByReview.set(photo.review_id, photo.image_url);
      }
    }

    const data = reviews.map((r) => ({
      id: r.id,
      order_id: r.order_id ?? null,
      order_item_id: r.order_item_id ?? null,
      product_id: r.product_id ?? null,
      product_name: r.product_name || "Produk",
      image_url: r.product_image || "",
      rating: r.rating,
      review: r.comment || "",
      date: r.created_at,
      status: r.status,
      photo_url: photosByReview.get(r.id) ?? null,
      video_url: r.video_url ?? null,
      canEdit: Number(r.edit_count) < 1,
      edit_count: Number(r.edit_count),
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error("GET /api/user/reviews error:", error);
    const message =
      error instanceof Error ? error.message : "Gagal mengambil ulasan.";
    return NextResponse.json({ message }, { status: 500 });
  }
}