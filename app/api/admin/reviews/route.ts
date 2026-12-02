import { NextResponse } from "next/server";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

// GET /api/admin/reviews
// Daftar semua ulasan user + statistik, dengan filter status & pencarian.
export async function GET(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    if (!sessionUser) {
      return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
    }

    if (sessionUser.role !== "admin") {
      return NextResponse.json({ message: "Forbidden." }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = (searchParams.get("status") ?? "").toLowerCase();
    const q = (searchParams.get("q") ?? "").trim();

    const where: string[] = [];
    const params: string[] = [];

    if (["pending", "published", "rejected"].includes(status)) {
      where.push("r.status = ?");
      params.push(status);
    }

    if (q) {
      where.push("(u.name LIKE ? OR p.name LIKE ? OR r.title LIKE ?)");
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }

    const whereClause = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await pool.execute(
      `SELECT r.id, r.rating, r.title, r.comment, r.status, r.admin_reply,
              r.admin_reply_at, r.created_at, r.video_url,
              u.name AS user_name, u.profile_image,
              p.name AS product_name, p.image_url AS product_image,
              o.order_code
       FROM reviews r
       JOIN users u ON u.id = r.user_id
       JOIN products p ON p.id = r.product_id
       LEFT JOIN orders o ON o.id = r.order_id
       ${whereClause}
       ORDER BY r.created_at DESC`,
      params
    );

    const reviews = rows as {
      id: string;
      rating: number;
      title: string | null;
      comment: string | null;
      status: string;
      admin_reply: string | null;
      admin_reply_at: string | null;
      created_at: string;
      video_url: string | null;
      user_name: string;
      profile_image: string | null;
      product_name: string;
      product_image: string | null;
      order_code: string | null;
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
      status: r.status,
      admin_reply: r.admin_reply,
      admin_reply_at: r.admin_reply_at,
      created_at: r.created_at,
      user_name: r.user_name,
      profile_image: r.profile_image,
      product_name: r.product_name,
      product_image: r.product_image,
      order_code: r.order_code,
      photos: photosByReview.get(r.id) ?? [],
      video_url: r.video_url ?? null,
    }));

    const [statsRows] = await pool.execute(
      `SELECT COUNT(*) AS total,
              SUM(status = 'pending') AS pending,
              SUM(status = 'published') AS published,
              SUM(status = 'rejected') AS rejected,
              AVG(CASE WHEN status != 'rejected' THEN rating END) AS average
       FROM reviews`
    );

    const stats = (statsRows as {
      total: number;
      pending: number;
      published: number;
      rejected: number;
      average: number | null;
    }[])[0] ?? { total: 0, pending: 0, published: 0, rejected: 0, average: 0 };

    return NextResponse.json({
      data,
      stats: {
        total: Number(stats.total) || 0,
        pending: Number(stats.pending) || 0,
        published: Number(stats.published) || 0,
        rejected: Number(stats.rejected) || 0,
        average: stats.average ? Number(stats.average).toFixed(1) : "0.0",
      },
    });
  } catch (error) {
    console.error("ADMIN_REVIEWS_LIST_ERROR", error);
    return NextResponse.json(
      { message: "Gagal memuat ulasan." },
      { status: 500 }
    );
  }
}