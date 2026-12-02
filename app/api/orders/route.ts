import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import type { PoolConnection } from "mysql2/promise";
import { pool } from "../../lib/db";
import { getSessionUserId } from "../../lib/session";
import { createAdminNotifications } from "../../lib/admin-notifications";
import { CheckoutError, isShippingMethod, quoteCheckout } from "../../lib/checkout";
import { isValidCoordinate } from "../../lib/shipping";

interface CheckoutItem {
  cartId?: string;
  id?: string;
  name?: string;
  price?: number;
  quantity?: number;
  readyForm?: Record<string, string>;
  cardMessage?: string;
  notes?: string;
  addOnPrice?: number;
}

interface DeliveryInfo {
  fullName?: string;
  phone?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  notes?: string;
}

interface QuoteDestinationPayload {
  lat?: number;
  lng?: number;
  query?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  province?: string;
  district?: string;
  subdistrict?: string;
}

const VALID_PAYMENT_METHODS = ["qris", "cod"];

function generateOrderCode(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const suffix = randomUUID().replace(/-/g, "").slice(0, 4).toUpperCase();

  return `LVCC-${year}${month}${day}-${suffix}`;
}

function toNumber(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function toStr(value: unknown): string {
  return value == null ? "" : String(value).trim();
}

function toMysqlDateTime(value: string | null): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const pad = (part: number) => String(part).padStart(2, "0");

  return [
    `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
      date.getUTCDate()
    )}`,
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(
      date.getUTCSeconds()
    )}`,
  ].join(" ");
}

// POST /api/orders
// Membuat pesanan baru dari data checkout. Guest tetap bisa membuat
// pesanan (user_id nullable), tapi pesanan dari user yang login
// akan dihubungkan ke akunnya.
//
// Seluruh harga, ongkir, biaya admin, pajak, dan diskon dihitung
// ulang di server lewat quoteCheckout(). Nominal dari frontend tidak
// dipakai untuk menentukan total pembayaran.
export async function POST(request: Request) {
  let connection: PoolConnection | undefined;

  try {
    const body = await request.json();

    const delivery: DeliveryInfo = body.delivery ?? {};
    const items: CheckoutItem[] = Array.isArray(body.items) ? body.items : [];
    const paymentMethod = toStr(body.paymentMethod).toLowerCase();
    const shippingMethod = toStr(body.shippingMethod).toLowerCase() || "reguler";
    const voucherCode = toStr(body.voucherCode);

    const fullName = toStr(delivery.fullName);
    const phone = toStr(delivery.phone);
    const address = toStr(delivery.address);
    const city = toStr(delivery.city);
    const postalCode = toStr(delivery.postalCode);
    const deliveryNotes = toStr(delivery.notes);

    // RajaOngkir memakai field alamat teks dari checkout, bukan hasil OSRM.
    // Koordinat tetap diteruskan bila valid untuk keperluan arsip/peta.
    const rawDestination =
      body.destination && typeof body.destination === "object"
        ? (body.destination as Record<string, unknown>)
        : {};
    const destinationLat = Number(rawDestination.lat ?? rawDestination.latitude);
    const destinationLng = Number(rawDestination.lng ?? rawDestination.longitude);
    const hasValidCoordinate = isValidCoordinate(destinationLat, destinationLng);
    const destinationAddress = toStr(rawDestination.address) || address;
    const destinationCity = toStr(rawDestination.city) || city;
    const destinationPostalCode =
      toStr(rawDestination.postalCode ?? rawDestination.postal_code) || postalCode;
    const destinationQuery = toStr(rawDestination.query);

    const destination: QuoteDestinationPayload | null =
      hasValidCoordinate ||
      destinationQuery ||
      destinationAddress ||
      destinationCity ||
      destinationPostalCode
        ? {
            ...(hasValidCoordinate
              ? { lat: destinationLat, lng: destinationLng }
              : {}),
            query: destinationQuery,
            address: destinationAddress,
            city: destinationCity,
            postalCode: destinationPostalCode,
            province: toStr(
              rawDestination.province ?? rawDestination.province_name
            ),
            district: toStr(rawDestination.district ?? rawDestination.district_name),
            subdistrict: toStr(
              rawDestination.subdistrict ?? rawDestination.subdistrict_name
            ),
          }
        : null;

    if (!fullName || !phone || !address) {
      return NextResponse.json(
        { message: "Data pengiriman belum lengkap." },
        { status: 400 }
      );
    }

    if (!VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return NextResponse.json(
        { message: "Metode pembayaran tidak valid." },
        { status: 400 }
      );
    }

    if (!isShippingMethod(shippingMethod)) {
      return NextResponse.json(
        { message: "Metode pengiriman tidak valid." },
        { status: 400 }
      );
    }

    if (!destination) {
      return NextResponse.json(
        {
          message:
            "Alamat tujuan belum lengkap agar ongkir dapat dihitung.",
        },
        { status: 400 }
      );
    }

    if (items.length === 0) {
      return NextResponse.json(
        { message: "Tidak ada item untuk dipesan." },
        { status: 400 }
      );
    }

    for (const item of items) {
      if (!toStr(item.id) || toNumber(item.quantity) <= 0) {
        return NextResponse.json(
          { message: "Ada item pesanan yang tidak valid." },
          { status: 400 }
        );
      }
    }

    const sessionUserId = await getSessionUserId();
    const userId: string | null = sessionUserId;

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // ==============================
    // HITUNG ULANG SEMUA HARGA DI SERVER
    // ==============================
    let quote;

    try {
      quote = await quoteCheckout(
        { items, shippingMethod, voucherCode, destination },
        connection
      );
    } catch (error) {
      if (error instanceof CheckoutError) {
        await connection.rollback();
        connection.release();
        connection = undefined;

        return NextResponse.json(
          { message: error.message },
          { status: error.status }
        );
      }

      throw error;
    }

    // Voucher yang diminta tapi tidak valid tidak boleh dipakai.
    if (quote.voucher.requested && !quote.voucher.valid) {
      await connection.rollback();
      connection.release();
      connection = undefined;

      return NextResponse.json(
        { message: quote.voucher.message || "Voucher tidak valid." },
        { status: 400 }
      );
    }

    if (!quote.summary.shippingAvailable) {
      await connection.rollback();
      connection.release();
      connection = undefined;

      return NextResponse.json(
        {
          message:
            quote.summary.shippingMessage ||
            "Ongkir belum dapat dihitung. Pilih lokasi tujuan pada peta.",
        },
        { status: 400 }
      );
    }

    // ==============================
    // VALIDASI STOK
    // (sudah dicek di quoteCheckout, diulang untuk keamanan)
    // ==============================
    const quantityByProduct = new Map<string, number>();
    quote.lines.forEach((line) => {
      quantityByProduct.set(
        line.productId,
        (quantityByProduct.get(line.productId) ?? 0) + line.quantity
      );
    });

    for (const [productId, totalQty] of quantityByProduct.entries()) {
      const [stockRows] = await connection.execute(
        `SELECT name, stock FROM products WHERE id = ? LIMIT 1`,
        [productId]
      );
      const stockRow = (stockRows as any[])[0];

      if (
        !stockRow ||
        toNumber(stockRow.stock) <= 0 ||
        totalQty > toNumber(stockRow.stock)
      ) {
        await connection.rollback();
        connection.release();
        connection = undefined;

        return NextResponse.json(
          {
            message: `Stok "${stockRow?.name ?? productId}" tidak mencukupi${
              stockRow ? ` (sisa ${toNumber(stockRow.stock)} pcs)` : ""
            }. Kurangi jumlah pesanan atau hubungi admin.`,
          },
          { status: 400 }
        );
      }
    }

    let orderCode = generateOrderCode(new Date());

    // Pastikan order_code unik (regenerasi bila tabrakan).
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const [existing] = await connection.execute(
        `SELECT id FROM orders WHERE order_code = ? LIMIT 1`,
        [orderCode]
      );

      if ((existing as unknown[]).length === 0) break;

      orderCode = generateOrderCode(new Date());
    }

    const orderId = randomUUID();
    const now = new Date();
    const summary = quote.summary;

    await connection.execute(
      `INSERT INTO orders (
        id, order_code, user_id, full_name, phone, address, city, postal_code,
        latitude, longitude,
        subtotal, card_total, wrapping_total, shipping_cost, admin_fee, tax,
        shipping_method, shipping_service_label, shipping_distance_meters,
        shipping_duration_seconds, shipping_eta_label, shipping_eta_date,
        shipping_zone_label, shipping_province, shipping_weight_grams,
        discount, discount_id, voucher_code, total,
        notes, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        orderCode,
        userId,
        fullName,
        phone,
        address,
        city,
        postalCode,
        destination.lat ?? null,
        destination.lng ?? null,
        summary.subtotal,
        summary.cardTotal,
        summary.wrappingTotal,
        summary.shippingCost,
        summary.adminFee,
        summary.tax,
        summary.shippingMethod,
        summary.shippingLabel,
        summary.shippingDistanceMeters,
        summary.shippingDurationSeconds,
        summary.shippingEtaLabel,
        toMysqlDateTime(summary.shippingEtaDate),
        summary.shippingZoneLabel,
        summary.shippingProvince,
        summary.shippingWeightGrams,
        summary.discount,
        summary.discountId,
        summary.voucherCode,
        summary.total,
        deliveryNotes || null,
        "pending",
        now,
        now,
      ]
    );

    for (let index = 0; index < quote.lines.length; index += 1) {
      const line = quote.lines[index];
      const item = items[index] ?? {};
      const rawReadyForm =
        item.readyForm && typeof item.readyForm === "object"
          ? (item.readyForm as Record<string, unknown>)
          : {};

      const itemId = randomUUID();

      await connection.execute(
        `INSERT INTO order_items (
          id, order_id, product_id, product_name, quantity, unit_price, subtotal, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          itemId,
          orderId,
          line.productId,
          line.name,
          line.quantity,
          line.unitPrice,
          line.itemSubtotal,
          now,
        ]
      );

      const cardEnabled = line.cardEnabled ? 1 : 0;
      const wrappingText = toStr(rawReadyForm.wrapping).toLowerCase();
      const wrapping = wrappingText.includes("tanpa") ? 0 : 1;

      await connection.execute(
        `INSERT INTO order_item_customizations (
          id, order_item_id, size_name, size_quantity, size_price,
          flower_name, color_name, flower_price,
          card_enabled, card_message, card_price, wrapping, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          randomUUID(),
          itemId,
          line.sizeName,
          rawReadyForm.quantity
            ? Math.floor(toNumber(rawReadyForm.quantity))
            : line.quantity,
          0,
          toStr(rawReadyForm.flower) || null,
          toStr(rawReadyForm.color) || null,
          0,
          cardEnabled,
          toStr(item.cardMessage) || null,
          line.cardPrice,
          wrapping,
          toStr(item.notes) || null,
          now,
        ]
      );

      // Kurangi stok produk yang dipesan.
      await connection.execute(
        `UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?`,
        [line.quantity, line.productId]
      );

      // Kurangi stok per size bila item memuat nama size (mis. Standard/Deluxe/Premium).
      if (line.sizeName) {
        await connection.execute(
          `UPDATE product_sizes
           SET stock = GREATEST(stock - ?, 0), updated_at = NOW()
           WHERE product_id = ? AND name = ?`,
          [line.quantity, line.productId, line.sizeName]
        );
      }
    }

    await connection.execute(
      `INSERT INTO payments (
        id, order_id, payment_method, payment_status, amount, transaction_id, paid_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        randomUUID(),
        orderId,
        paymentMethod,
        "pending",
        summary.total,
        null,
        null,
        now,
        now,
      ]
    );

    await connection.execute(
      `INSERT INTO order_status_history (id, order_id, status, description, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        randomUUID(),
        orderId,
        "pending",
        "Pesanan diterima, menunggu diproses.",
        now,
      ]
    );

    await connection.commit();

    // Notifikasi untuk admin: ada pesanan baru.
    await createAdminNotifications(
      "order",
      "Pesanan Baru Masuk",
      `${fullName} membuat pesanan ${orderCode} (${quote.lines.length} item).`,
      orderId,
      "New Order Received",
      `${fullName} placed order ${orderCode} (${quote.lines.length} item(s)).`
    );

    // Notifikasi untuk pembeli (bila login): pesanan berhasil dibuat.
    if (userId) {
      try {
        await pool.execute(
          `INSERT INTO notifications (id, user_id, type, title, title_en, message, message_en, order_id, is_read, created_at)
           VALUES (?, ?, 'order', ?, ?, ?, ?, ?, 0, ?)`,
          [
            randomUUID(),
            userId,
            "Pesanan Dibuat",
            "Order Created",
            `Pesanan ${orderCode} berhasil dibuat (${quote.lines.length} item). Status: Menunggu diproses.`,
            `Your order ${orderCode} has been placed (${quote.lines.length} item(s)). Status: Awaiting processing.`,
            orderId,
            now,
          ]
        );
      } catch {
        // Notifikasi opsional; jangan menggagalkan pesanan.
      }
    }

    return NextResponse.json(
      {
        message: "Pesanan berhasil dibuat.",
        data: {
          id: orderId,
          order_code: orderCode,
          status: "pending",
          subtotal: summary.subtotal,
          shipping_cost: summary.shippingCost,
          discount: summary.discount,
          total: summary.total,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // abaikan error rollback
      }
    }

    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { message: error?.message || "Gagal membuat pesanan." },
      { status: 500 }
    );
  } finally {
    if (connection) {
      try {
        connection.release();
      } catch {
        // abaikan
      }
    }
  }
}
