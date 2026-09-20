import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { pool } from "../../../lib/db";
import { getSessionUser } from "../../../lib/session";

async function requireAdmin() {
  const sessionUser = await getSessionUser();

  if (!sessionUser) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  if (sessionUser.role !== "admin") {
    return NextResponse.json({ message: "Forbidden." }, { status: 403 });
  }

  return null;
}

// POST /api/products/create-full
// Membuat produk baru beserta size dan setting Card
// dalam satu transaction MySQL.
export async function POST(request: Request) {
  const body = await request.json();

  const guardError = await requireAdmin();
  if (guardError) return guardError;

  const {
    name,
    short_description,
    description,
    image_url,
    stock = 0,
    is_active = true,
    sizes = [],
  } = body;

  // =========================
  // VALIDASI DASAR
  // =========================

  if (!name || !image_url) {
    return NextResponse.json(
      {
        error: "name dan image_url wajib diisi.",
      },
      {
        status: 400,
      }
    );
  }

  // =========================
  // VALIDASI SIZE
  // =========================

  const requiredSizes = [
    "Standard",
    "Deluxe",
    "Premium",
  ];

  if (
    sizes.length !== 3 ||
    requiredSizes.some(
      (required) =>
        !sizes.some(
          (size: any) => size.name === required
        )
    )
  ) {
    return NextResponse.json(
      {
        error:
          "Size harus terdiri dari Standard, Deluxe, dan Premium.",
      },
      {
        status: 400,
      }
    );
  }

  // Pastikan jumlah tangkai dan harga valid
  if (
    sizes.some(
      (size: any) =>
        Number(size.quantity) <= 0 ||
        Number(size.price) <= 0
    )
  ) {
    return NextResponse.json(
      {
        error:
          "Jumlah tangkai dan harga setiap size harus lebih dari 0.",
      },
      {
        status: 400,
      }
    );
  }

  // =========================
  // DATABASE CONNECTION
  // =========================

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // =========================
    // AMBIL HARGA CARD
    // DARI READY FORM
    // =========================

    const [[readyFormSettings]] =
      (await connection.query(
        `
          SELECT card_price
          FROM ready_form_settings
          WHERE id = 1
          LIMIT 1
        `
      )) as any;

    const cardPrice = Number(
      readyFormSettings?.card_price ?? 10000
    );

    // =========================
    // HARGA PRODUK
    // =========================
    // Harga utama produk menggunakan
    // harga size paling rendah.

    const lowestPrice = Math.min(
      ...sizes.map((size: any) =>
        Number(size.price)
      )
    );

    // =========================
    // BUAT PRODUCT ID
    // =========================

    const productId = randomUUID();

    // =========================
    // INSERT PRODUCT
    // =========================

    await connection.query(
      `
        INSERT INTO products (
          id,
          name,
          short_description,
          description,
          price,
          stock,
          image_url,
          is_active,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        productId,
        name.trim(),
        short_description?.trim() || null,
        description?.trim() || null,
        lowestPrice,
        Number.isFinite(Number(stock)) ? Number(stock) : 0,
        image_url.trim(),
        is_active,
      ]
    );

    // =========================
    // INSERT PRODUCT SIZES
    // =========================

    const sizeValues = sizes.map(
      (size: any, index: number) => [
        randomUUID(),
        productId,
        size.name.trim(),
        Number(size.quantity),
        Number(size.price),
        index,
      ]
    );

    await connection.query(
      `
        INSERT INTO product_sizes (
          id,
          product_id,
          name,
          quantity,
          price,
          sort_order
        )
        VALUES ?
      `,
      [sizeValues]
    );

    // =========================
    // INSERT PRODUCT SETTINGS
    // =========================
    // Card mengikuti harga dari
    // Ready Form Management.
    //
    // wrapping_note sengaja NULL karena
    // informasi wrapping ditaruh di
    // description produk.

    await connection.query(
      `
        INSERT INTO product_settings (
          id,
          product_id,
          card_enabled,
          card_price,
          wrapping_note
        )
        VALUES (?, ?, ?, ?, NULL)
      `,
      [
        randomUUID(),
        productId,
        true,
        cardPrice,
      ]
    );

    // =========================
    // COMMIT
    // =========================

    await connection.commit();

    return NextResponse.json(
      {
        data: {
          id: productId,
        },
      },
      {
        status: 201,
      }
    );
  } catch (err: any) {
    // Kalau ada error,
    // semua perubahan dibatalkan.

    await connection.rollback();

    console.error(
      "POST /api/products/create-full error:",
      err
    );

    return NextResponse.json(
      {
        error:
          err?.message ||
          "Gagal membuat produk.",
      },
      {
        status: 500,
      }
    );
  } finally {
    connection.release();
  }
}