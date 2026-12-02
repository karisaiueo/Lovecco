import { NextResponse } from "next/server";
import { pool } from "../../../../lib/db";

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/products/[id]/reviews
// Ulasan yang sudah dipublikasikan admin untuk sebuah produk.
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;

    const [productRows] = await pool.execute(
      `SELECT name FROM products WHERE id = ? LIMIT 1`,
      [id]
    );

    const product = (productRows as { name: string }[])[0];

    if (!product) {
      return NextResponse.json({ message: "Produk tidak ditemukan." }, { status: 404 });
    }

    const [rows] = await pool.execute(
      `SELECT r.id, r.rating, r.title, r.comment, r.admin_reply, r.admin_reply_at,
              r.created_at, r.order_item_id, r.verified_purchase, r.video_url,
              u.name AS user_name, u.profile_image AS user_image,
              oic.size_name, oic.flower_name, oic.color_name, oic.card_enabled
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       LEFT JOIN order_item_customizations oic ON oic.order_item_id = r.order_item_id
       WHERE r.product_id = ? AND r.status = 'published'
       ORDER BY r.created_at DESC`,
      [id]
    );

    const reviews = rows as {
      id: string;
      rating: number;
      title: string | null;
      comment: string | null;
      admin_reply: string | null;
      admin_reply_at: string | null;
      created_at: string;
      order_item_id: string;
      user_name: string;
      user_image: string | null;
      size_name: string | null;
      flower_name: string | null;
      color_name: string | null;
      card_enabled: number;
      verified_purchase: number;
      video_url: string | null;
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

    const photosByReview = new Map<string, string[]>();
    for (const photo of photoRows) {
      const list = photosByReview.get(photo.review_id) ?? [];
      list.push(photo.image_url);
      photosByReview.set(photo.review_id, list);
    }

    const data = reviews.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      admin_reply: r.admin_reply,
      admin_reply_at: r.admin_reply_at,
      created_at: r.created_at,
      user_name: r.user_name,
      user_image: r.user_image,
      size: r.size_name,
      flower: r.flower_name,
      color: r.color_name,
      card: r.card_enabled ? "Gunakan Card" : "Tanpa Card",
      verified_purchase: Boolean(r.verified_purchase),
      photos: photosByReview.get(r.id) ?? [],
      video_url: r.video_url ?? null,
    }));

    const count = data.length;
    const average = count
      ? (data.reduce((sum, review) => sum + review.rating, 0) / count).toFixed(1)
      : "0.0";

    return NextResponse.json({
      product_name: product.name,
      stats: { count, average },
      data,
    });
  } catch (error) {
    console.error("PRODUCT_REVIEWS_ERROR", error);
    return NextResponse.json({ message: "Gagal memuat ulasan." }, { status: 500 });
  }
}